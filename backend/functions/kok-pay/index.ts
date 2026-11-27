// 콕 한 방 결제 함수 'kok-pay' (Supabase 프로젝트 kok-prompt) — 더오를패스 pay 함수와 같은 방식
// 하는 일: 주문 만들기(order) · 결제 승인(confirm) · 승인 응답을 놓친 주문 다시 맞추기(sync) · 산 지시문 받기(get)
//        · 다른 기기에서 불러오기(lookup) · 구매 상태 다시 확인(check) · 상태(status)
//        + 토스 웹훅(PAYMENT_STATUS_CHANGED, DEPOSIT_CALLBACK): 항상 토스에 다시 물어본 결과로만 처리
//          DONE → paid, CANCELED → canceled, 가상계좌 입금 대기(WAITING_FOR_DEPOSIT) → waiting
// 로그인 없음: 결제 때 받은 이메일 + 주문별 비밀 토큰(buy_token, 이 기기에 저장)으로 구매자를 확인해요.
//   다른 브라우저로 돌아온 결제(인스타 인앱 → 카드앱 → 기본 브라우저)는 결제 성공 주소의 일회용 복구값(rc, 60분)으로 한 번만 승인·토큰 전달
// 환경변수 (Supabase > Edge Functions > Secrets):
//   TOSS_SECRET_KEY  토스 결제위젯 시크릿 키 (test_gsk_… / live_gsk_…). 비면 아래 문서 시험키
//   KOK_SALES_ON     'true'일 때만 실제(live) 결제 주문을 받음 (판매 스위치). 시험 모드는 상관없이 허용
//   KOK_HASH_SECRET  호출 제한 기록용 HMAC 비밀값 (없으면 로그에 경고, 고정값으로 대신)
//   SUPABASE_URL·SUPABASE_SERVICE_ROLE_KEY (자동 제공)
// 주문 상태: ready(주문만) → paid / failed(승인 실패) / waiting(입금 대기) / canceled(환불) / expired(24시간 지난 ready)
//   ★ canceled는 어떤 경로로도 다시 paid가 되지 않음. paid로 바꾸는 update는 항상 status가 ready·failed·expired·waiting인 줄에만.
//   결제 안 된 주문(ready·failed·expired, 7일 지난 waiting은 expired로)은 30일 뒤 이메일을 지움(개인정보처리방침과 같음)
//   실제(live) 모드에서는 prompts_paid의 test_ok=true(시험 샘플) 줄을 팔지도 주지도 않음
// 표 권한: orders·prompts_paid·pay_hits는 anon·authenticated 권한 없음(REVOKE). 이 함수(service_role)만 읽고 씀.
// 이 파일은 Supabase에 올라가 있는 'kok-pay' 함수의 원본이에요. 고치면 다시 배포해야 반영돼요.
import { createClient } from 'npm:@supabase/supabase-js@2';

// 토스페이먼츠 공식 문서에 공개된 '시험용' 결제위젯 시크릿 키 (실제 청구 없음)
const DOCS_TEST_SK = 'test_gsk_docs_OaPz8L5KdmQXkzRz3y47BMw6';
const TOSS = 'https://api.tosspayments.com/v1/payments';
const BRAND = '콕 한 방';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-region',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
// 서버 기준 가격표 (손님 화면이 보낸 금액은 믿지 않음). ready:false = 화면에서도 숨김, 주문 안 받음
const PRODUCTS: Record<string, { amount: number; name: string; ready: boolean }> = {
  single: { amount: 990, name: BRAND + ' 지시문 한 건', ready: true },
  bundle5: { amount: 3900, name: BRAND + ' 지시문 5개 묶음', ready: false },
  month: { amount: 4900, name: BRAND + ' 한 달 이용권', ready: false },
};
// 호출 제한 (창 초 / 최대 횟수) — IP·이메일 각각. 기록은 HMAC 값만(pay_hits), 1시간 지나면 지움
const LIMIT: Record<string, { win: number; ip: number; email?: number }> = {
  order: { win: 60, ip: 10, email: 5 },
  confirm: { win: 60, ip: 15 },
  sync: { win: 60, ip: 20 },
  lookup: { win: 600, ip: 10, email: 5 },
  check: { win: 60, ip: 20 },
  get: { win: 60, ip: 30 },
  hook: { win: 60, ip: 120 },
};
const ITEM_RE = /^[a-z0-9-]{1,60}$/;
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;
const ORDER_RE = /^kok[a-z0-9]{8,40}$/;
const RC_RE = /^[a-z0-9]{20}$/;
const PAYABLE = ['ready', 'failed', 'expired', 'waiting']; // paid로 바꿀 수 있는 상태 (canceled·paid 제외)
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });
const randHex = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n))).map(b => b.toString(16).padStart(2, '0')).join('');
const randTok = () => randHex(32);
const randRc = () => Array.from(crypto.getRandomValues(new Uint8Array(20))).map(b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
const pub = (o: any) => o && ({ id: o.id, product: o.product, item_id: o.item_id, order_name: o.order_name, amount: o.amount, status: o.status, approved_at: o.approved_at, opened_at: o.opened_at, canceled_at: o.canceled_at, created_at: o.created_at, test: o.test });
const eqTok = (a: string, b: string) => { if (!a || !b || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const HASH_SECRET = (Deno.env.get('KOK_HASH_SECRET') || '').trim();
if (!HASH_SECRET) console.warn('KOK_HASH_SECRET 비어 있음: 호출 제한 기록에 고정값을 씀. Secrets에 넣어 주세요');
let hmacKey: CryptoKey | null = null;
let lastTidy = 0; // 정리는 함수 인스턴스마다 10분에 한 번만 (가볍게)
const hmac = async (s: string) => {
  if (!hmacKey) hmacKey = await crypto.subtle.importKey('raw', new TextEncoder().encode(HASH_SECRET || 'kok-pay-fallback'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', hmacKey, new TextEncoder().encode(s)));
  return Array.from(sig).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  let body: any = {};
  try { body = await req.json(); } catch { return json({ error: 'body' }, 400); }
  const envSk = (Deno.env.get('TOSS_SECRET_KEY') || '').trim();
  const skBad = !!envSk && !/^(test|live)_gsk_/.test(envSk); // 결제위젯 시크릿 키(…_gsk_)가 아니면 설정 오류
  if (skBad) console.error('TOSS_SECRET_KEY 형식 오류: test_gsk_ 또는 live_gsk_ 로 시작해야 해요 (API 개별 연동 키 sk 등은 안 됨)');
  const sk = envSk || DOCS_TEST_SK;
  const isTest = sk.startsWith('test_');
  const salesOn = (Deno.env.get('KOK_SALES_ON') || '').trim() === 'true';
  const auth = 'Basic ' + btoa(sk + ':');
  const act = body.action;
  // IP: Cloudflare가 넣는 값 우선, 없으면 X-Forwarded-For의 마지막 값(바로 앞 프록시가 본 주소)
  const xff = (req.headers.get('x-forwarded-for') || '').split(',').map(s => s.trim()).filter(Boolean);
  const ip = (req.headers.get('cf-connecting-ip') || '').trim() || xff[xff.length - 1] || 'na';

  const toss = async (path: string) => {
    try {
      const r = await fetch(TOSS + path, { headers: { Authorization: auth } });
      const t = await r.json().catch(() => ({}));
      return { ok: r.ok, status: r.status, t };
    } catch { return { ok: false, status: 0, t: {} as any }; }
  };
  // 토스 결제 정보가 이 주문과 맞는지 (주문번호·금액) / 완료(DONE)까지
  const same = (t: any, o: any) => !!t && t.orderId === o.id && Number(t.totalAmount) === o.amount;
  const matches = (t: any, o: any) => same(t, o) && t.status === 'DONE';
  const vaInfo = (t: any) => t && t.virtualAccount ? { bank: t.virtualAccount.bankCode || t.virtualAccount.bank || null, account: t.virtualAccount.accountNumber || null, due: t.virtualAccount.dueDate || null } : null;
  // ready·failed·expired·waiting → paid (canceled·paid 줄은 건드리지 않음)
  const markPaid = async (o: any, t: any) => {
    const { data } = await db.from('orders').update({ status: 'paid', payment_key: t.paymentKey, method: t.method || null, approved_at: t.approvedAt || new Date().toISOString(), recover_code: null, recover_exp: null })
      .eq('id', o.id).in('status', PAYABLE).select('*').maybeSingle();
    if (data) return data;
    const { data: now } = await db.from('orders').select('*').eq('id', o.id).maybeSingle();
    return now && now.status === 'paid' && now.payment_key === t.paymentKey ? now : null;
  };
  const markCanceled = async (o: any, t: any) => {
    const last = Array.isArray(t.cancels) && t.cancels.length ? t.cancels[t.cancels.length - 1].canceledAt : null;
    await db.from('orders').update({ status: 'canceled', canceled_at: last || new Date().toISOString(), payment_key: t.paymentKey }).eq('id', o.id);
  };
  const markWaiting = async (o: any, t: any) => {
    await db.from('orders').update({ status: 'waiting', payment_key: t.paymentKey, method: t.method || null }).eq('id', o.id).in('status', ['ready', 'failed', 'expired']);
  };
  const limited = async (k: string, email?: string) => {
    const L = LIMIT[k]; if (!L) return false;
    const a = await db.rpc('kok_hit', { p_keys: [await hmac(k + ':ip:' + ip)], p_win_sec: L.win, p_max: L.ip });
    let b: any = { data: true };
    if (email && L.email) b = await db.rpc('kok_hit', { p_keys: [await hmac(k + ':em:' + email)], p_win_sec: L.win, p_max: L.email });
    if (a.error || b.error) { console.log('limit_err', a.error?.message || b.error?.message); return false; } // 기록이 안 되면 막지는 않음
    return a.data === false || b.data === false;
  };
  // 정리: 24시간 지난 ready → expired, 7일 지난 입금 대기(waiting) → expired, 결제 안 된 주문 30일 지나면 이메일 지움
  //   (expired도 늦게 토스에서 DONE이 확인되면 웹훅·sync가 paid로 바꿈)
  const tidy = async () => {
    const now = Date.now(); if (now - lastTidy < 10 * 6e4) return; lastTidy = now;
    try {
      await db.from('orders').update({ status: 'expired', recover_code: null, recover_exp: null }).eq('status', 'ready').lt('created_at', new Date(now - 864e5).toISOString());
      await db.from('orders').update({ status: 'expired', recover_code: null, recover_exp: null }).eq('status', 'waiting').lt('created_at', new Date(now - 7 * 864e5).toISOString());
      await db.from('orders').update({ email: '', recover_code: null }).in('status', ['ready', 'failed', 'expired']).neq('email', '').lt('created_at', new Date(now - 30 * 864e5).toISOString());
    } catch (e) { console.log('tidy_err', String(e)); }
  };
  // 판매 가능한 지시문: 본문이 있고, 실제(live) 모드에서는 시험 샘플(test_ok=true) 줄 제외
  const sellableIds = async () => {
    const { data } = await db.from('prompts_paid').select('item_id,test_ok');
    return (data || []).filter((r: any) => isTest || !r.test_ok).map((r: any) => r.item_id);
  };
  // 같은 이메일로 같은 지시문을 이미 샀는지
  const alreadyPaid = async (email: string, item: string, exceptId?: string) => {
    let q = db.from('orders').select('id').eq('email', email).eq('item_id', item).eq('status', 'paid').eq('test', isTest);
    if (exceptId) q = q.neq('id', exceptId);
    const { data } = await q.limit(1);
    return !!(data && data.length);
  };

  // 토스 웹훅: 보낸 내용은 믿지 않고 토스에 직접 다시 물어본 결과로만 처리
  if (body.eventType === 'PAYMENT_STATUS_CHANGED' || body.eventType === 'DEPOSIT_CALLBACK' || (!act && body.orderId && body.status)) {
    if (await limited('hook')) return json({ error: 'slow' }, 429);
    let pk = String(body.data?.paymentKey || body.paymentKey || '');
    const hookOid = String(body.orderId || body.data?.orderId || '');
    if (!pk && ORDER_RE.test(hookOid)) {
      const { data: o0 } = await db.from('orders').select('payment_key').eq('id', hookOid).maybeSingle();
      pk = String(o0?.payment_key || '');
    }
    if (!pk || pk.length > 200) return json({ ok: true });
    const { ok, t } = await toss('/' + encodeURIComponent(pk));
    if (!ok || !t.orderId || !t.paymentKey) return json({ ok: true });
    const { data: o } = await db.from('orders').select('*').eq('id', String(t.orderId)).maybeSingle();
    if (!o || (o.payment_key && o.payment_key !== t.paymentKey) || !same(t, o) || o.test !== isTest) return json({ ok: true });
    if (t.status === 'CANCELED' || t.status === 'PARTIAL_CANCELED') await markCanceled(o, t);
    else if (t.status === 'DONE') await markPaid(o, t);
    else if (t.status === 'WAITING_FOR_DEPOSIT') await markWaiting(o, t);
    return json({ ok: true });
  }

  // 상태: 시험/실제와 판매 스위치만 (비밀키 설정 여부는 함수 로그로 확인)
  if (act === 'status') { await tidy(); return json({ live: !isTest, salesOn: isTest ? true : salesOn, sellable: await sellableIds(), products: Object.fromEntries(Object.entries(PRODUCTS).map(([k, v]) => [k, { amount: v.amount, ready: v.ready }])) }); }

  // 주문번호 + 비밀 토큰이 맞아야 함
  const findOrder = async (orderId: string, tok: string) => {
    if (!ORDER_RE.test(orderId) || !tok) return null;
    const { data: o } = await db.from('orders').select('*').eq('id', orderId).maybeSingle();
    return o && eqTok(String(o.buy_token || ''), tok) ? o : null;
  };

  // 주문 만들기: 이메일 + 동의 2개 필수. 한 건 상품은 어떤 지시문인지(item) 필요
  if (act === 'order') {
    // 키 설정 오류 / 앱은 live 키인데 서버는 시험키(또는 반대) → 조용히 시험 결제가 되지 않게 막음
    if (skBad || (body.live === true && isTest) || (body.live === false && !isTest)) { console.error('server_key_mismatch', JSON.stringify({ clientLive: body.live, serverTest: isTest, skBad })); return json({ error: 'server_key' }, 500); }
    if (!isTest && !salesOn) return json({ error: 'sales_off' }, 503); // 판매 스위치 꺼짐 (실제 결제만)
    const email = String(body.email || '').trim().toLowerCase();
    if (await limited('order', EMAIL_RE.test(email) ? email : undefined)) return json({ error: 'slow' }, 429);
    const p = PRODUCTS[body.product];
    if (!p) return json({ error: 'product' }, 400);
    if (!p.ready) return json({ error: 'not_ready' }, 400);
    const item = String(body.item || '');
    let orderName = p.name;
    if (body.product === 'single') {
      if (!ITEM_RE.test(item)) return json({ error: 'item' }, 400);
      const { data: row } = await db.from('prompts_paid').select('item_id,title,test_ok').eq('item_id', item).maybeSingle();
      if (!row) return json({ error: 'item_not_ready' }, 400); // 본문이 아직 없는 지시문은 팔지 않음
      if (!isTest && row.test_ok) { console.error('live_sample_blocked', item); return json({ error: 'item_not_ready' }, 400); } // 실제 모드에서 시험 샘플 줄은 팔지 않음
      if (row.title) orderName = (BRAND + ' · ' + row.title).slice(0, 100);
    }
    if (!EMAIL_RE.test(email)) return json({ error: 'email' }, 400);
    if (body.agreePrivacy !== true || body.agreeRefund !== true) return json({ error: 'agree' }, 400);
    // 같은 이메일로 이미 산 지시문이면 두 번 결제하지 않게 (주문번호는 알려 주지 않음 — 손님이 가진 주문번호로 불러오기)
    if (body.product === 'single' && await alreadyPaid(email, item)) return json({ error: 'already' }, 409);
    await tidy();
    const now = Date.now();
    const id = 'kok' + now.toString(36) + randHex(5);
    const tok = randTok(), rc = randRc();
    const { error } = await db.from('orders').insert({ id, product: body.product, item_id: item || null, order_name: orderName, amount: p.amount, email, buy_token: tok, test: isTest, agreed_at: new Date().toISOString(), recover_code: rc, recover_exp: new Date(now + 60 * 6e4).toISOString() });
    if (error) { console.error('order_insert', error.message); return json({ error: 'db' }, 500); }
    return json({ orderId: id, amount: p.amount, orderName, email, token: tok, rc, test: isTest });
  }

  if (act === 'confirm') {
    if (await limited('confirm')) return json({ error: 'slow' }, 429);
    const paymentKey = String(body.paymentKey || ''), orderId = String(body.orderId || ''); const amount = Number(body.amount);
    if (!paymentKey || paymentKey.length > 200 || !ORDER_RE.test(orderId) || !amount) return json({ error: 'param' }, 400);
    let o = await findOrder(orderId, String(body.token || ''));
    let viaRc = false;
    // 토큰이 없는 다른 브라우저: 일회용 복구값(rc)이 맞고 만료 전이면 한 번만 허용
    if (!o && RC_RE.test(String(body.rc || ''))) {
      const { data: x } = await db.from('orders').select('*').eq('id', orderId).maybeSingle();
      if (x && x.recover_code && eqTok(x.recover_code, String(body.rc)) && x.recover_exp && new Date(x.recover_exp).getTime() > Date.now()) { o = x; viaRc = true; }
    }
    if (!o) return json({ error: 'order' }, 404);
    const withTok = (r: any) => viaRc ? { ...r, token: o.buy_token, email: o.email, item: o.item_id } : r;
    if (o.status === 'paid') return o.payment_key === paymentKey ? json(withTok({ ok: true, order: pub(o) })) : json({ error: 'state' }, 409);
    if (o.status === 'canceled') return json({ error: 'canceled' }, 409);
    // 승인은 ready, 또는 같은 결제 키로 실패했던 주문만 (expired·다른 키 실패는 거부)
    if (!(o.status === 'ready' || (o.status === 'failed' && o.payment_key === paymentKey))) return json({ error: 'state' }, 409);
    if (o.amount !== amount) return json({ error: 'amount' }, 400);
    if (o.test !== isTest) return json({ error: 'mode' }, 400); // 시험 주문을 실제 키로(또는 반대로) 승인하지 않음
    // 승인 전에: 같은 이메일로 같은 지시문을 이미 샀으면 승인하지 않음 (승인 안 된 결제는 청구되지 않음)
    if (o.product === 'single' && o.email && await alreadyPaid(o.email, o.item_id, o.id)) {
      await db.from('orders').update({ status: 'failed', note: 'already_paid_same_item' }).eq('id', o.id).eq('status', 'ready');
      return json({ error: 'already' }, 409);
    }
    const r = await fetch(TOSS + '/confirm', {
      method: 'POST', headers: { Authorization: auth, 'Content-Type': 'application/json', 'Idempotency-Key': o.id },
      body: JSON.stringify({ paymentKey, orderId: o.id, amount: o.amount }),
    }).catch(() => null);
    const c: any = r ? await r.json().catch(() => ({})) : {};
    // 승인 응답과 상관없이 토스에 다시 물어봐 상태·금액·주문번호를 확인 (이미 승인된 결제·응답 유실 대비)
    const v = await toss('/' + encodeURIComponent(paymentKey));
    if (!v.ok && v.status !== 404) { console.log('confirm_verify_unreachable', o.id, v.status); return json({ error: 'retry' }, 502); } // 토스에 못 물어봄: 상태 그대로 두고 다시 확인하게
    if (!v.ok && v.status === 404) { console.log('confirm_key_not_found', o.id, r?.status, c.code || ''); return json({ error: 'toss', code: c.code || 'NOT_FOUND_PAYMENT', message: c.message || null }, 400); } // 토스에 없는 결제 키: 주문 상태는 그대로
    if (v.ok && v.t.orderId !== o.id) { console.log('confirm_key_mismatch', o.id); return json({ error: 'toss', code: 'MISMATCH', message: null }, 400); } // 다른 주문의 결제 키: 저장하지 않음
    if (v.ok && same(v.t, o) && v.t.status === 'WAITING_FOR_DEPOSIT') {
      await markWaiting(o, v.t);
      if (viaRc) await db.from('orders').update({ recover_code: null, recover_exp: null }).eq('id', o.id);
      return json(withTok({ ok: false, waiting: true, order: pub({ ...o, status: 'waiting' }), va: vaInfo(v.t) }));
    }
    if (!v.ok || !matches(v.t, o)) {
      console.log('confirm_fail', o.id, r?.status, c.code || '', v.t?.status || v.status);
      // 결제 키는 토스 조회 결과의 주문번호가 이 주문과 같을 때만 저장 (여기까지 왔으면 v.ok·같은 주문)
      await db.from('orders').update({ status: 'failed', payment_key: paymentKey }).eq('id', o.id).eq('status', 'ready');
      return json({ error: 'toss', code: c.code || null, message: c.message || null }, 400);
    }
    const done = await markPaid(o, v.t);
    if (!done) return json({ error: 'state' }, 409);
    return json(withTok({ ok: true, order: pub(done) }));
  }

  // 승인 응답을 못 받은 주문: 토스에 주문번호(안 되면 결제 키)로 물어서 DONE이면 결제 완료로
  if (act === 'sync') {
    if (await limited('sync')) return json({ error: 'slow' }, 429);
    const o = await findOrder(String(body.orderId || ''), String(body.token || ''));
    if (!o) return json({ ok: false, status: 'not_found' });
    if (o.status === 'paid') return json({ ok: true, order: pub(o) });
    if (!PAYABLE.includes(o.status) || o.test !== isTest) return json({ ok: false, status: o.status });
    let v = await toss('/orders/' + encodeURIComponent(o.id));
    // 주문번호 조회가 안 되면(문서 시험키는 주문번호 조회 미지원) 결제 키로 다시 조회 — orderId·금액이 맞아야만 인정
    if (!(v.ok && same(v.t, o))) {
      const pk = String(body.paymentKey || o.payment_key || '');
      if (pk && pk.length <= 200) v = await toss('/' + encodeURIComponent(pk));
    }
    if (v.ok && matches(v.t, o)) { const done = await markPaid(o, v.t); if (done) return json({ ok: true, order: pub(done) }); }
    if (v.ok && same(v.t, o) && (v.t.status === 'CANCELED' || v.t.status === 'PARTIAL_CANCELED')) { await markCanceled(o, v.t); return json({ ok: false, status: 'canceled' }); }
    if (v.ok && same(v.t, o) && v.t.status === 'WAITING_FOR_DEPOSIT') { await markWaiting(o, v.t); return json({ ok: false, status: 'waiting', va: vaInfo(v.t) }); }
    return json({ ok: false, status: o.status, created_at: o.created_at });
  }

  // 산 지시문 본문 받기: 결제 완료 주문만. 처음 받는 순간을 '열람(열기)'으로 기록(이후 환불 안 됨)
  if (act === 'get') {
    if (await limited('get')) return json({ error: 'slow' }, 429);
    const o = await findOrder(String(body.orderId || ''), String(body.token || ''));
    if (!o || o.status !== 'paid' || o.product !== 'single' || !o.item_id) return json({ error: o && o.status === 'canceled' ? 'canceled' : 'not_paid' }, 403);
    if (o.test !== isTest) return json({ error: 'mode' }, 403); // 운영(실제 키)으로 바뀌면 시험 주문은 열리지 않음
    const { data: p } = await db.from('prompts_paid').select('item_id,body,tips,ver,test_ok').eq('item_id', o.item_id).maybeSingle();
    if (!p) return json({ error: 'item_not_ready' }, 404);
    if (!isTest && p.test_ok) { console.error('live_sample_blocked', o.item_id); return json({ error: 'item_not_ready' }, 404); } // 실제 모드에서 시험 샘플은 주지 않음
    if (o.test && !p.test_ok) return json({ error: 'test_locked' }, 403); // 시험 결제로는 실제 본문을 못 엶 (샘플만)
    if (!o.opened_at) {
      // 처음 열기 전: 웹훅을 놓쳤어도 환불된 결제는 열리지 않게 토스에 다시 확인
      if (!o.payment_key) return json({ error: 'retry' }, 502);
      const v = await toss('/' + encodeURIComponent(o.payment_key));
      if (!v.ok) { console.log('get_verify_unreachable', o.id, v.status); return json({ error: 'retry' }, 502); }
      if (v.t.status === 'CANCELED' || v.t.status === 'PARTIAL_CANCELED') { if (v.t.orderId === o.id) await markCanceled(o, v.t); return json({ error: 'canceled' }, 403); }
      if (!matches(v.t, o)) return json({ error: 'not_paid' }, 403);
      await db.from('orders').update({ opened_at: new Date().toISOString() }).eq('id', o.id).eq('status', 'paid').is('opened_at', null);
    }
    return json({ ok: true, item: o.item_id, body: p.body, tips: p.tips, ver: p.ver });
  }

  // 다른 기기에서 불러오기: 주문번호 + 결제 때 넣은 이메일 → 토큰 돌려줌. 실패는 까닭과 상관없이 모두 같은 답
  if (act === 'lookup') {
    const orderId = String(body.orderId || '').trim().toLowerCase(); const email = String(body.email || '').trim().toLowerCase();
    if (await limited('lookup', EMAIL_RE.test(email) ? email : undefined)) return json({ error: 'slow' }, 429);
    if (!ORDER_RE.test(orderId) || !EMAIL_RE.test(email)) return json({ error: 'not_found' }, 404);
    const { data: o } = await db.from('orders').select('*').eq('id', orderId).maybeSingle();
    if (!o || o.email !== email || o.status !== 'paid' || o.test !== isTest) return json({ error: 'not_found' }, 404);
    return json({ ok: true, order: pub(o), token: o.buy_token, email: o.email });
  }

  // 이 기기에 저장된 구매들 상태 다시 확인 (환불된 주문은 닫기) — .in() 한 번으로 조회
  if (act === 'check') {
    if (await limited('check')) return json({ error: 'slow' }, 429);
    await tidy();
    const list = (Array.isArray(body.orders) ? body.orders.slice(0, 50) : []).map((x: any) => ({ id: String(x?.orderId || ''), tok: String(x?.token || '') })).filter((x: any) => ORDER_RE.test(x.id));
    const out: Record<string, string> = {}, opened: Record<string, boolean> = {};
    if (list.length) {
      const { data: rows, error } = await db.from('orders').select('id,buy_token,status,test,opened_at').in('id', list.map((x: any) => x.id));
      if (error) return json({ error: 'db' }, 500);
      const by = new Map((rows || []).map((r: any) => [r.id, r]));
      for (const x of list) {
        const o: any = by.get(x.id);
        out[x.id] = o && eqTok(String(o.buy_token || ''), x.tok) ? (o.test !== isTest ? 'mode' : o.status) : 'not_found';
        if (out[x.id] === 'paid') opened[x.id] = !!o.opened_at;
      }
    }
    return json({ ok: true, status: out, opened });
  }

  return json({ error: 'action' }, 400);
});
