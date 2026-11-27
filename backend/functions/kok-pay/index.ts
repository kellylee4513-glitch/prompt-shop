// 콕한방 결제 함수 'kok-pay' (Supabase 프로젝트 kok-prompt) — 더오를패스 pay 함수와 같은 방식
// 하는 일: 주문 만들기(order) · 결제 승인(confirm) · 산 지시문 받기(get) · 다른 기기에서 불러오기(lookup) · 구매 상태 다시 확인(check) · 상태(status)
//        + 토스 웹훅(PAYMENT_STATUS_CHANGED): 토스 관리자에서 환불하면 주문을 'canceled'로 바꿔 지시문이 닫히게 함
// 로그인 없음: 결제 때 받은 이메일 + 주문별 비밀 토큰(buy_token, 이 기기에 저장)으로 구매자를 확인해요.
// 비밀값은 환경변수로만: TOSS_SECRET_KEY (토스 결제위젯 시크릿 키 gsk), SUPABASE_URL·SUPABASE_SERVICE_ROLE_KEY(자동 제공)
// 이 파일은 Supabase에 올라가 있는 'kok-pay' 함수의 원본이에요. 고치면 다시 배포해야 반영돼요.
import { createClient } from 'npm:@supabase/supabase-js@2';

// ★ 운영 전 실제 키로 교체: Supabase 대시보드 > Edge Functions > Secrets 에 TOSS_SECRET_KEY = live_gsk_... 를 넣으면 아래 문서 시험키 대신 그걸 씀
// 아래는 토스페이먼츠 공식 문서에 공개된 '시험용' 결제위젯 시크릿 키 (실제 청구 없음)
const DOCS_TEST_SK = 'test_gsk_docs_OaPz8L5KdmQXkzRz3y47BMw6';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-region',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
// 서버 기준 가격표 (손님 화면이 보낸 금액은 믿지 않음). ready:false = 화면에서도 '준비 중', 주문 안 받음
const PRODUCTS: Record<string, { amount: number; name: string; ready: boolean }> = {
  single: { amount: 990, name: '콕한방 지시문 한 건', ready: true },
  bundle5: { amount: 3900, name: '콕한방 지시문 5개 묶음', ready: false },
  month: { amount: 4900, name: '콕한방 한 달 이용권', ready: false },
};
const ITEM_RE = /^[a-z0-9-]{1,60}$/;
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });
const randTok = () => crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
const pub = (o: any) => o && ({ id: o.id, product: o.product, item_id: o.item_id, order_name: o.order_name, amount: o.amount, status: o.status, approved_at: o.approved_at, opened_at: o.opened_at, canceled_at: o.canceled_at, created_at: o.created_at, test: o.test });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  let body: any = {};
  try { body = await req.json(); } catch { return json({ error: 'body' }, 400); }
  const sk = (Deno.env.get('TOSS_SECRET_KEY') || '').trim() || DOCS_TEST_SK;
  const isTest = sk.startsWith('test_');
  const auth = 'Basic ' + btoa(sk + ':');
  const act = body.action;

  // 토스 웹훅: 보낸 내용은 믿지 않고 토스에 직접 다시 물어본 결과로만 처리
  if (body.eventType === 'PAYMENT_STATUS_CHANGED') {
    const pk = String(body.data?.paymentKey || '');
    if (!pk) return json({ ok: true });
    const r = await fetch('https://api.tosspayments.com/v1/payments/' + encodeURIComponent(pk), { headers: { Authorization: auth } });
    const t = await r.json().catch(() => ({}));
    if (r.ok && t.orderId && (t.status === 'CANCELED' || t.status === 'PARTIAL_CANCELED')) {
      const last = Array.isArray(t.cancels) && t.cancels.length ? t.cancels[t.cancels.length - 1].canceledAt : null;
      await db.from('orders').update({ status: 'canceled', canceled_at: last || new Date().toISOString() }).eq('id', t.orderId).eq('payment_key', pk);
    }
    return json({ ok: true });
  }

  if (act === 'status') return json({ live: !isTest, products: Object.fromEntries(Object.entries(PRODUCTS).map(([k, v]) => [k, { amount: v.amount, ready: v.ready }])) });

  // 주문 만들기: 이메일 + 동의 필수. 한 건 상품은 어떤 지시문인지(item) 필요
  if (act === 'order') {
    const p = PRODUCTS[body.product];
    if (!p) return json({ error: 'product' }, 400);
    if (!p.ready) return json({ error: 'not_ready' }, 400);
    const item = String(body.item || '');
    if (body.product === 'single') {
      if (!ITEM_RE.test(item)) return json({ error: 'item' }, 400);
      const { data: row } = await db.from('prompts_paid').select('item_id').eq('item_id', item).maybeSingle();
      if (!row) return json({ error: 'item_not_ready' }, 400); // 본문이 아직 없는 지시문은 팔지 않음
    }
    const email = String(body.email || '').trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return json({ error: 'email' }, 400);
    if (body.agree !== true) return json({ error: 'agree' }, 400);
    const id = 'kok' + Date.now().toString(36) + crypto.randomUUID().replace(/-/g, '').slice(0, 10);
    const tok = randTok();
    const { error } = await db.from('orders').insert({ id, product: body.product, item_id: item || null, order_name: p.name, amount: p.amount, email, buy_token: tok, test: isTest, agreed_at: new Date().toISOString() });
    if (error) return json({ error: 'db' }, 500);
    return json({ orderId: id, amount: p.amount, orderName: p.name, email, token: tok, test: isTest });
  }

  // 주문 찾기: 주문번호 + 비밀 토큰이 맞아야 함
  const findOrder = async (orderId: string, tok: string) => {
    if (!orderId || !tok) return null;
    const { data: o } = await db.from('orders').select('*').eq('id', orderId).maybeSingle();
    return o && o.buy_token === tok ? o : null;
  };

  if (act === 'confirm') {
    const { paymentKey, orderId } = body; const amount = Number(body.amount);
    if (!paymentKey || !orderId || !amount) return json({ error: 'param' }, 400);
    const o = await findOrder(String(orderId), String(body.token || ''));
    if (!o) return json({ error: 'order' }, 404);
    if (o.status === 'paid') return json({ ok: true, order: pub(o) });
    if (o.amount !== amount) return json({ error: 'amount' }, 400);
    if (o.test !== isTest) return json({ error: 'mode' }, 400); // 시험 주문을 실제 키로(또는 반대로) 승인하지 않음
    const r = await fetch('https://api.tosspayments.com/v1/payments/confirm', {
      method: 'POST', headers: { Authorization: auth, 'Content-Type': 'application/json', 'Idempotency-Key': o.id },
      body: JSON.stringify({ paymentKey, orderId: o.id, amount }),
    });
    const t = await r.json().catch(() => ({}));
    if (!r.ok || t.status !== 'DONE') {
      console.log('confirm_fail', o.id, r.status, t.code || '');
      await db.from('orders').update({ status: 'failed', payment_key: paymentKey }).eq('id', o.id).eq('status', 'ready');
      return json({ error: 'toss', code: t.code || null, message: t.message || null }, 400);
    }
    const { data: done } = await db.from('orders').update({ status: 'paid', payment_key: paymentKey, method: t.method || null, approved_at: t.approvedAt || new Date().toISOString() }).eq('id', o.id).select('*').single();
    return json({ ok: true, order: pub(done) });
  }

  // 산 지시문 본문 받기: 결제 완료 주문만. 처음 받는 순간을 '열람'으로 기록(이후 환불 제한)
  if (act === 'get') {
    const o = await findOrder(String(body.orderId || ''), String(body.token || ''));
    if (!o || o.status !== 'paid' || o.product !== 'single' || !o.item_id) return json({ error: 'not_paid' }, 403);
    if (o.test !== isTest) return json({ error: 'mode' }, 403); // 운영(실제 키)으로 바뀌면 시험 주문은 열리지 않음
    const { data: p } = await db.from('prompts_paid').select('item_id,body,tips,ver,test_ok').eq('item_id', o.item_id).maybeSingle();
    if (!p) return json({ error: 'item_not_ready' }, 404);
    if (o.test && !p.test_ok) return json({ error: 'test_locked' }, 403); // 시험 결제로는 실제 본문을 못 엶 (샘플만)
    if (!o.opened_at) await db.from('orders').update({ opened_at: new Date().toISOString() }).eq('id', o.id).is('opened_at', null);
    return json({ ok: true, item: o.item_id, body: p.body, tips: p.tips, ver: p.ver });
  }

  // 다른 기기에서 불러오기: 주문번호 + 결제 때 넣은 이메일 → 토큰 돌려줌
  if (act === 'lookup') {
    const orderId = String(body.orderId || '').trim(); const email = String(body.email || '').trim().toLowerCase();
    if (!orderId || !EMAIL_RE.test(email)) return json({ error: 'param' }, 400);
    const { data: o } = await db.from('orders').select('*').eq('id', orderId).maybeSingle();
    if (!o || o.email !== email || o.status !== 'paid') return json({ error: 'not_found' }, 404);
    return json({ ok: true, order: pub(o), token: o.buy_token, email: o.email });
  }

  // 이 기기에 저장된 구매들 상태 다시 확인 (환불된 주문은 닫기)
  if (act === 'check') {
    const list = Array.isArray(body.orders) ? body.orders.slice(0, 50) : [];
    const out: Record<string, string> = {};
    for (const x of list) { const o = await findOrder(String(x?.orderId || ''), String(x?.token || '')); out[String(x?.orderId || '')] = o ? (o.test !== isTest ? 'mode' : o.status) : 'not_found'; }
    return json({ ok: true, status: out });
  }

  return json({ error: 'action' }, 400);
});
