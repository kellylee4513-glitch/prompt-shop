// 콕한방 웹앱 — 화면: 홈 · 찾기 · 상세 · 열림(빈칸) · 복사 완료 · 막혔어요 · 보관함 · 내 정보 · 안내 · 약관
// v10 (밝은 쇼핑형): 흰 바탕 · 검은 배너 · 분류별 색 그라데이션 표지 + 흰 아이콘 · 옆으로 넘기는 줄 · 파랑 시간/무료 · 노랑 포인트
// 콕콕이는 홈 배너(윙크) · 복사 완료(웃음) · 막혔어요(어지러움) + 빈 화면에만. 기능·흐름은 v8 그대로
(function () {
  const C = window.KOK_CFG, ITEMS = window.KOK_ITEMS;
  const $app = document.getElementById('app');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const won = n => n.toLocaleString('ko-KR') + '원';
  const byId = id => ITEMS.find(x => x.id === id);

  // ---- 저장 (이 기기에만, 로그인 붙이면 서버와 맞춤) ----
  const store = {
    get() { try { return JSON.parse(localStorage.getItem('kok') || '{}'); } catch (e) { return {}; } },
    set(v) { try { localStorage.setItem('kok', JSON.stringify(v)); } catch (e) { } },
  };
  const S = Object.assign({ opened: {}, fills: {}, feedback: {}, buys: {}, paid: {} }, store.get());
  const save = () => store.set(S);
  // 산 지시문: buys[지시문] = { orderId, token, email } (구매 토큰), paid[지시문] = 서버에서 받은 본문. 받은 본문은 목록에 끼워 넣음
  const owned = id => { const it = byId(id); return !!it && (it.free || !!S.buys[id]); };
  // 결제만 하고 안 연 것 = '구매함', 연 것 = '열림' (서버가 연 시각을 기록)
  const isOpen = id => !!S.paid[id] || !!(S.buys[id] && S.buys[id].opened);
  const badge = id => isOpen(id) ? '열림' : '구매함';
  const REFUND_TXT = '결제 후 7일 안, 지시문을 열기 전이면 전액 환불. 연 뒤에는 환불되지 않아요.';  // 동의 칸·열기 확인 두 곳에만 씀
  const PAY_READY = !!C.payOn && !!String(C.legalDate || '').trim();  // payOn=true여도 시행일(legalDate)이 비면 결제 준비 중
  let SELLABLE = null;  // 서버 status의 판매 가능한 지시문 목록 (본문 없는 것·실제 모드의 시험 샘플은 빠짐). 받기 전엔 null
  const sellable = id => !SELLABLE || SELLABLE.includes(id);
  let afterNav = null;  // 화면 이동(hashchange)이 그려진 뒤 한 번 할 일 (결제 완료 시트)
  Object.keys(S.paid).forEach(id => { const it = byId(id); if (it && S.buys[id]) Object.assign(it, { body: S.paid[id].body, tips: S.paid[id].tips || it.tips }); });

  // ---- 마스코트 콕콕이 (js/kok.js, v14-A 평면 2톤) ----
  // spark가 노랑이면 검은 배경용(반짝 선·별을 노랑으로)
  const kok = (h, face = 'base', spark) => window.kok(h, face, { dark: spark === '#FFD21F' });

  // ---- 선 아이콘 ----
  const IC = {
    search: 'M11 4a7 7 0 105 12l4 4M11 4a7 7 0 010 14', check: 'M5 12.5l4.5 4.5L19 7.5', lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3',
    back: 'M15 5l-7 7 7 7', close: 'M6 6l12 12M18 6L6 18', copy: 'M9 9h10v11H9zM5 15V4h10', arrow: 'M9 5l7 7-7 7', right: 'M5 12h14M13 6l6 6-6 6',
    alert: 'M12 3l10 18H2z M12 10v5 M12 18v.5', down: 'M6 9l6 6 6-6', up: 'M6 15l6-6 6 6', user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-4 4-6 8-6s7 2 8 6', bell: 'M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4',
  };
  const ic = (n, s = 18, w = 2.1) => `<svg class="ic" viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true"><path d="${IC[n]}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  // ---- 표지 타일: 분류별 색 그라데이션 + 흰 아이콘 (결과물 사진이 아니라 종류 표시) ----
  const TL = {
    blog: ['#1B64DA', '#4D8DF7', 'M7 4h7l4 4v12H7z M10 11h6 M10 14h6 M10 17h4'],
    cards: ['#F2A100', '#FFD21F', 'M5 6h11v12H5z M8 9h6 M8 12h6 M8 15h3 M18 8v12H8'],
    reel: ['#0E1B3D', '#2C4A8F', 'M6 4h12v16H6z M10 9l5 3-5 3z'],
    pdf: ['#0A7A5A', '#2FB386', 'M6 3h9l4 4v14H6z M9 12h7 M9 15h7 M9 9h4'],
    quiz: ['#C2410C', '#F27A3A', 'M5 5h14v14H5z M8 9h1 M11 9h5 M8 13h1 M11 13h5 M8 17h1 M11 17h3'],
    doc: ['#334155', '#64748B', 'M5 19l2-6 9-9 4 4-9 9z M14 6l4 4'],
    app: ['#0E7490', '#22A6C4', 'M7 4h10v16H7z M10 17h4 M3 8h2 M3 12h2 M19 8h2 M19 12h2'],
    pay: ['#155E75', '#2B8FA8', 'M3 7h18v11H3z M3 11h18 M6 15h4'],
    dm: ['#1E3A8A', '#3B63C9', 'M4 5h16v11H9l-5 4z M8 10h8'],
    sound: ['#7C2D12', '#B4532A', 'M4 10v4h4l5 4V6L8 10z M16 9a4 4 0 010 6 M18.5 6.5a8 8 0 010 11'],
  };
  const tile = (it, isz = 40) => { const t = TL[it.cover || it.kind] || TL.doc; return `<div class="tl" style="background:linear-gradient(135deg,${t[0]},${t[1]})"><i>${esc(it.cat)}</i><svg viewBox="0 0 24 24" width="${isz}" height="${isz}" aria-hidden="true"><path d="${t[2]}" fill="none" stroke="#fff" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg></div>`; };
  const tm = it => `<span class="tm">${esc(it.before)} → <em>${esc(it.after)}</em></span>`;
  const priceTag = it => it.free ? '<b class="pr f">무료</b>' : owned(it.id) ? `<b class="pr ok">${badge(it.id)}</b>` : `<b class="pr">${won(C.prices.single)}</b>`;

  // ---- 공통 ----
  const TABS = [['home', '홈', 'M4 11l8-7 8 7v9h-5v-6H9v6H4z'], ['find', '찾기', 'M11 4a7 7 0 105 12l4 4M11 4a7 7 0 010 14'], ['box', '보관함', 'M4 7l8-4 8 4v10l-8 4-8-4z M4 7l8 4 8-4 M12 11v10'], ['my', '내 정보', 'M12 12a4 4 0 100-8 4 4 0 000 8z M4 21c1-4 4-6 8-6s7 2 8 6']];
  const tabs = cur => `<nav class="tabs">${TABS.map(([k, t, d]) => { const on = cur === k; return `<a href="#/${k}" class="${on ? 'on' : ''}"${on ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="${on ? 2.6 : 1.9}" stroke-linecap="round" stroke-linejoin="round"/></svg>${t}</a>`; }).join('')}</nav>`;
  // 뒤로 가기 머리줄 (제목 가운데)
  const top = (title, back = true) => `<header class="hd">${back ? `<button class="back" onclick="KOK.back()" aria-label="뒤로">${ic('back', 22)}</button>` : '<span class="sp"></span>'}<h1>${title}</h1><span class="sp"></span></header>`;
  // 탭 화면 큰 제목
  const head = title => `<header class="fh"><h1>${title}</h1></header>`;
  const card = it => `<a class="it" href="#/item/${it.id}">${tile(it)}<h3>${esc(it.title)}</h3><div class="row">${tm(it)}${priceTag(it)}</div></a>`;
  // mark=true: 화면용 HTML (본문 글자는 esc 처리 후 빈칸 자리만 표시) / false: 복사용 글자 그대로
  const fill = (it, vals, mark) => String(it.body || '').split(/\{\{(.+?)\}\}/).map((part, i) => {
    if (i % 2 === 0) return mark ? esc(part) : part;
    const v = (vals[part] || '').trim();
    return mark ? (v ? `<mark>${esc(v)}</mark>` : `<span class="blank">${esc(part)}</span>`) : (v || `(${part})`);
  }).join('');
  // 빈 화면: 콕콕이 표정 + 무슨 일인지 + 다음 행동
  const empty = (face, title, text, actions) => `<div class="empty">${kok(76, face)}<b class="et">${title}</b><p>${text}</p>${actions ? `<div class="ea">${actions}</div>` : ''}</div>`;
  const left = n => n ? `빈칸 ${n}개만 더 채우면 복사할 수 있어요` : '지시문 복사하기';
  const PV_LINES = 6;

  const REP_KIND = ['결과가 엉뚱해요', '빈칸이 헷갈려요', 'AI가 거절해요', '너무 짧거나 길어요', '복사가 안 돼요', '기타'];
  // ---- 화면들 ----
  const V = {
    home() {
      const free = ITEMS.filter(x => x.free), paid = ITEMS.filter(x => !x.free);
      return `<header class="h1top"><b>${esc(C.name)}<em>.</em></b></header>
      <a class="h1sr" href="#/find">${ic('search', 18)}<span>블로그, 릴스, 요약노트…</span></a>
      <section class="bn"><small>오늘 할 일, AI한테 콕 맡겨요</small><h1>열 번 말해도 안 되던 걸<br><b>빈칸 3개</b>로 끝내요</h1><p>직접 돌려 보고 고친 지시문만 모았어요.<br>빈칸만 채우면 바로 써요.</p>
        <div class="bk2">${kok(84, 'wink')}</div></section>
      <h2 class="sh main">무료로 써 보기<small>${free.length}개</small></h2><div class="rl">${free.map(card).join('')}</div>
      <h2 class="sh">한 건 ${won(C.prices.single)}<a href="#/find">전체 ›</a></h2><div class="rl p">${paid.map(card).join('')}</div>
      <a class="more-all" href="#/find">전체 ${ITEMS.length}개 보기${ic('arrow', 15)}</a>
      <footer class="foot-biz"><a href="#/legal/terms">이용약관</a> · <a href="#/legal/privacy"><b>개인정보처리방침</b></a> · <a href="#/legal/refund">환불 규정</a>${window.KOK_LEGAL ? KOK_LEGAL.biz() : ''}</footer>${tabs('home')}`;
    },
    find(q = '') {
      const cats = ['전체', ...new Set(ITEMS.map(x => x.cat))], cat = V._cat || '전체';
      const list = ITEMS.filter(x => (cat === '전체' || x.cat === cat) && (!q || (x.title + x.cat).includes(q)));
      return `${head('찾기')}<div class="sbox">${ic('search', 18)}<input id="q" value="${esc(q)}" placeholder="어떤 일을 줄이고 싶나요?" oninput="KOK.search(this.value)" aria-label="검색" enterkeyhint="search" autocomplete="off">${q ? `<button class="clr" onclick="KOK.clear()" aria-label="검색어 지우기">${ic('close', 16)}</button>` : ''}</div>
      <div class="chips">${cats.map(c => `<button class="chip${c === cat ? ' on' : ''}" data-a="cat" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <p class="cnt">${q ? `‘${esc(q)}’ 찾은 결과 ` : cat !== '전체' ? esc(cat) + ' ' : '전체 '}<b>${list.length}개</b></p>
      <div class="fg">${list.map(card).join('') || empty('dizzy', q ? `‘${esc(q)}’에 맞는 지시문이 아직 없어요` : '이 분류는 아직 비어 있어요', '다른 낱말로 찾아보거나, 필요한 작업을 알려 주세요.<br>요청이 많은 것부터 만들어요.', `<button class="btn sm wh" onclick="KOK.clear()">처음부터 다시 찾기</button><a class="btn sm" href="${C.insta}" target="_blank" rel="noopener">인스타 DM으로 요청</a>`)}</div>${tabs('find')}`;
    },
    item(id) {
      const it = byId(id); if (!it) return V.home();
      const open = owned(id);
      const exs = it.fields.map(f => [f.key, (f.ph || '').replace(/^예:\s*/, '') || (f.chips && f.chips[0]) || '']);
      return `${top('')}<div class="dt">
      <div class="cv">${tile(it, 48)}<span class="fr${it.free ? '' : ' p'}">${it.free ? '무료' : open ? badge(id) : won(C.prices.single)}</span></div>
      <h1>${esc(it.title)}</h1>
      <div class="mk"><b>쓰는 곳</b><small>· ${it.needs.map(esc).join(' · ')}</small>${it.checked ? `<span class="ck">${ic('check', 14)}${esc(it.checked)} 직접 점검 · ${it.ver}판</span>` : ''}</div>
      <div class="tb"><div><small>혼자 쓰면</small><s>${esc(it.before)}</s></div><span>${ic('right', 20)}</span><div><small>빈칸 채우면</small><b class="numup">${esc(it.after)}</b></div></div>
      ${exs.every(e => e[1]) ? `<h4>예시로 넣은 빈칸</h4><div class="ex">${exs.map(e => `<p><small>${esc(e[0])}</small>${esc(e[1])}</p>`).join('')}</div>`
        : `<h4>채울 빈칸 ${it.fields.length}개</h4><div class="ex"><div class="ks">${it.fields.map(f => `<span>${esc(f.key)}</span>`).join('')}</div></div>`}
      <h4>이렇게 나와요</h4>${it.outs ? `<div class="out">${it.outs.map((o, i) => `<p><em>${i + 1}</em>${esc(o)}</p>`).join('')}</div>` : `<p class="res">${esc(it.result)}</p>`}
      ${it.shotAfter ? `<div class="ph"><b>예시 결과</b><img src="${esc(it.shotAfter)}" alt="이 지시문으로 나온 결과"></div>` : ''}
      ${it.log && it.log.length ? `<h4>고친 기록</h4><div class="log">${it.log.map(l => `<p><b>${esc(l[0])}</b>${esc(l[1])}</p>`).join('')}</div>` : ''}
      <h4>${it.free ? '받는 것' : won(C.prices.single) + '에 받는 것'}</h4><div class="gt">${(it.gets || ['빈칸 ' + it.fields.length + '개만 채우면 되는 완성 지시문', '막힐 때 덧붙일 한 줄', '고친 판이 나오면 다시 받기']).map(g => `<p>${ic('check', 16)}${esc(g)}</p>`).join('')}</div>
      <h4>지시문 미리보기</h4>${it.body ? `<div class="pvs"><pre>${fill({ body: it.body.split('\n').slice(0, 3).join('\n') }, {}, true)}</pre>${open ? '' : `<div class="lk">${ic('lock', 16)}열면 전체가 보여요</div>`}</div>`
        : `<div class="pvs">${it.preview ? `<p class="pvi">${esc(it.preview)}</p>` : ''}<div class="ks">${it.fields.map(f => `<span>${esc(f.key)}</span>`).join('')}</div><div class="lk">${ic('lock', 16)}${open ? '지시문 열기를 누르면 전체가 보여요' : `빈칸 ${it.fields.length}개를 채우는 지시문 · 결제하고 열면 전체가 보여요`}</div></div>`}
      <p class="fine">AI·요금제에 따라 결과가 다를 수 있어요${it.free ? '' : ` · <a href="#/legal/refund">환불 기준 보기</a>`}</p></div>
      <div class="bar">${open ? (it.free || isOpen(id) ? `<div class="pz">${it.free ? `<b>무료</b><small>유료는 한 건 ${won(C.prices.single)}</small>` : `<b class="k">열림</b><small>보관함에 있어요</small>`}</div><a class="btn" href="#/open/${id}">빈칸 채우고 쓰기</a>`
        : `<div class="pz"><b class="k">구매함</b><small>열기 전이면 환불 가능</small></div><button class="btn y" data-a="openAsk" data-id="${esc(id)}">지시문 열기</button>`)
        : `<div class="pz"><b class="k">${won(C.prices.single)}</b>${(C.ready || {}).bundle5 ? `<small>5개 묶음이면 한 건 ${won(C.prices.bundle5 / 5)}</small>` : '<small>한 건 결제</small>'}</div>${C.payOn && !PAY_READY ? '<button class="btn off" disabled>결제 준비 중</button>' : C.payOn && !sellable(id) ? '<button class="btn off" disabled>준비 중</button>' : `<button class="btn y" data-a="buy" data-id="${esc(id)}">${C.payOn ? won(C.prices.single) + ' 결제' : '지시문 열기'}</button>`}`}</div>`;
    },
    open(id) {
      const it = byId(id); if (!it || !owned(id)) return V.item(id);
      if (!it.body) { if (isOpen(id)) { setTimeout(() => KOK.getBody(id), 0); return `${top('빈칸 채우기')}${empty('wink', '산 지시문을 불러오고 있어요', '잠시만 기다려 주세요.')}`; } setTimeout(() => KOK.openAsk(id), 0); return V.item(id); }
      const vals = S.fills[id] || {}, done = it.fields.filter(f => (vals[f.key] || '').trim()).length, all = done === it.fields.length;
      const more = it.body.split('\n').length - PV_LINES;
      return `${top('빈칸 채우기')}<div class="fl"><div class="pg" id="prog"><span id="pgt">빈칸 <b>${done}</b> / ${it.fields.length}</span><i>${it.fields.map((f, i) => `<u class="${i < done ? 'on' : ''}"></u>`).join('')}</i></div>
      ${it.fields.map((f, i) => {
        const ok = (vals[f.key] || '').trim(), hasChips = !!(f.chips && f.chips.length), picked = hasChips && f.chips.includes(vals[f.key]), typed = picked ? '' : vals[f.key] || '';
        // 예시가 없고 고르는 칸만 있으면(예: 말투) 고르기를 먼저, 직접 쓰기 칸은 아래에
        const chipFirst = hasChips && !f.ph;
        const inp = `<input class="${typed.trim() ? 'has' : ''}" value="${esc(typed)}" placeholder="${esc(picked ? '다른 말로 쓰려면 여기에 직접 써요' : f.ph || (hasChips ? '고르거나 직접 써도 돼요' : ''))}" data-id="${esc(id)}" data-fk="${esc(f.key)}" enterkeyhint="next">`;
        const pick = hasChips ? `<div class="pick${chipFirst ? '' : ' below'}">${f.chips.map(c => `<button type="button" class="${vals[f.key] === c ? 'on' : ''}" data-a="pick" data-id="${esc(id)}" data-k="${esc(f.key)}" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : '';
        return `<label class="fld${ok ? ' ok' : ''}" id="fld${i}"><span class="fh2"><em class="fn">${i + 1}</em>${esc(f.label || f.key)}</span>${chipFirst ? pick + inp : inp + pick}</label>`;
      }).join('')}
      <div class="pv"><div class="pt"><b>완성된 지시문</b><small>빈칸이 들어간 자리는 노란색</small></div><pre id="pv" class="${V._pvOpen ? '' : 'cl'}">${fill(it, vals, true)}</pre>${more > 0 ? `<button class="more" onclick="KOK.more(this, ${more})">${V._pvOpen ? `접기${ic('up', 15)}` : `아래 ${more}줄 더 · 펼쳐 보기${ic('down', 15)}`}</button>` : ''}</div>
      <a class="stuck" href="#/stuck/${id}">결과가 이상하면 <b>막힐 때 한 줄</b>${ic('arrow', 14)}</a></div>
      <div class="bar"><button id="cp" class="btn${all ? ' y' : ' off'}" ${all ? '' : 'disabled'} data-a="copy" data-id="${esc(id)}">${all ? ic('copy', 19) : ic('lock', 18)}<span>${left(it.fields.length - done)}</span></button></div>`;
    },
    done(id) {
      const it = byId(id); if (!it) return V.home();
      const fb = S.feedback[id];
      return `${top('복사 완료')}<div class="dn"><div class="kw">${kok(112, 'happy')}<span class="ok">${ic('check', 18, 2.8)}</span></div><h2>복사했어요</h2><p>AI 새 대화에 붙여 넣기만 하면 돼요</p></div>
      <ol class="st"><li><em>1</em><p><b>AI 새 대화 열기</b><small>${it.needs.map(esc).join(' · ')}</small></p></li><li><em>2</em><p><b>입력칸을 길게 눌러 붙여넣기</b><small>PC는 Ctrl + V</small></p></li><li><em>3</em><p><b>보내기</b><small>마음에 안 들면 ‘막힐 때 한 줄’을 덧붙여요</small></p></li></ol>
      <div class="go"><a href="https://chatgpt.com/" target="_blank" rel="noopener">ChatGPT 열기 ›</a><a href="https://claude.ai/new" target="_blank" rel="noopener">Claude 열기 ›</a></div>
      <div class="fb"><h4>결과 어땠어요?</h4><div>${[['good', '잘 됐어요'], ['fix', '조금 고쳤어요'], ['bad', '막혔어요']].map(([k, t]) => `<button class="${fb === k ? 'on' : ''}" data-a="fb" data-id="${esc(id)}" data-v="${k}"${fb === k ? ' aria-pressed="true"' : ''}>${t}</button>`).join('')}</div></div>
      <details class="mine"><summary>복사한 지시문 다시 보기${ic('arrow', 16)}</summary><pre>${esc(fill(it, S.fills[id] || {}, false))}</pre></details>
      <div class="bar"><button class="btn wh" data-a="copy" data-id="${esc(id)}" data-again="1">다시 복사</button><a class="btn wh" href="#/home">다른 지시문 보기</a></div>`;
    },
    stuck(id) {
      const it = byId(id); if (!it) return V.home();
      return `${top('막혔어요')}<div class="sk">${kok(62, 'dizzy')}<p><b>어디서 막혔나요?</b><small>맞는 한 줄을 복사해 이어서 보내 보세요</small></p></div>
      <div class="tp">${(it.tips || []).map(t => `<div class="tip"><p><b>${esc(t.when)}</b><span>${esc(t.add)}</span></p><button aria-label="이 한 줄 복사" data-a="tip" data-v="${esc(t.add)}">${ic('copy', 15)}<span>복사</span></button></div>`).join('')}</div>
      <section class="rep" id="rep"><h4>그래도 안 되면 알려 주세요</h4><small class="rep-p">모아서 지시문을 고쳐요. 이름·연락처는 받지 않아요.</small>
        <b class="rq">어떤 일이 있었나요?</b><div class="chips rc">${REP_KIND.map(k => `<button class="chip" onclick="KOK.rpick(this,'kind')">${k}</button>`).join('')}</div>
        <b class="rq">어느 AI에서 썼나요?</b><div class="chips rc">${['ChatGPT', 'Claude', 'Gemini', '기타'].map(k => `<button class="chip" onclick="KOK.rpick(this,'ai')">${k}</button>`).join('')}</div>
        <b class="rq">자세히 <small>(선택)</small></b><textarea id="rtxt" rows="2" maxlength="1000" placeholder="예: 제목이 3개가 아니라 1개만 나와요"></textarea>
        <b class="rq">AI가 준 결과 붙여넣기 <small>(선택)</small></b><textarea id="rout" rows="2" maxlength="3000" placeholder="이상하게 나온 부분만 붙여 넣어도 돼요"></textarea>
        <p class="rep-dm">급하면 <a href="${C.insta}" target="_blank" rel="noopener">인스타 DM</a>으로도 물어볼 수 있어요.</p>
      </section>
      <div class="bar"><button class="btn wh" data-a="rsend" data-id="${esc(id)}">고쳐 달라고 보내기</button></div>`;
    },
    box() {
      const mine = ITEMS.filter(x => S.opened[x.id] || S.fills[x.id] || S.buys[x.id]);
      return `${head('보관함')}${mine.length ? `<p class="cnt">쓴 지시문 <b>${mine.length}개</b></p>` : ''}
      <div class="fg">${mine.map(card).join('') || empty('wink', '보관함이 아직 비어 있어요', '빈칸을 채우거나 복사한 지시문이 여기 모여요.<br>다음에 와서 바로 다시 쓸 수 있어요.', `<a class="btn sm" href="#/home">먼저 써 볼 지시문 보기</a>${C.payOn ? '<button class="btn sm wh" data-a="lookup">다른 기기에서 산 것 불러오기</button>' : ''}`)}</div>
      <div class="note">${ic('lock', 15)}<span>${C.payOn ? '산 지시문은 주문번호로 다른 기기에서도 불러올 수 있어요. 쓰던 빈칸은 이 기기에만 저장돼요.' : '지금은 이 기기에만 저장돼요. 로그인이 생기면 휴대폰·PC에서 같이 보여요.'}</span></div>${tabs('box')}`;
    },
    my() {
      return `${head('내 정보')}<div class="menu"><div class="acct"><span class="av">${ic('user', 24)}</span><div><b>로그인은 곧 열려요</b><small>카카오·Google로 시작할 수 있게 준비 중이에요</small></div></div>
      <a href="${C.insta}" target="_blank" rel="noopener">인스타 @kok_prompt ${ic('arrow', 16)}</a>
      ${C.payOn ? `<a role="button" data-a="lookup">다른 기기에서 산 지시문 불러오기 ${ic('arrow', 16)}</a>` : ''}
      <a href="#/info">이용 안내 · 환불 기준 ${ic('arrow', 16)}</a></div>
      ${C.payOn && Object.keys(S.buys).length ? `<div class="note">${ic('lock', 15)}<span>산 지시문 ${Object.keys(S.buys).length}개 · 주문번호 ${Object.values(S.buys).map(b => esc(b.orderId)).join(', ')}</span></div>` : ''}${tabs('my')}`;
    },
    info() {
      return `${top('안내')}<div class="infos"><div class="sum"><h4>환불 기준 요약${C.payOn ? '' : ' (초안)'}</h4><p>· 무료 지시문은 결제가 없어요</p><p>· 결제 후 7일 안, 지시문을 열기 전이면 전액 환불</p><p>· 자세한 기준은 아래 환불 규정</p><p>· 결과는 AI와 요금제에 따라 달라질 수 있어요</p></div>
      <a href="#/legal/terms">이용약관 ${ic('arrow', 16)}</a><a href="#/legal/privacy">개인정보처리방침 ${ic('arrow', 16)}</a><a href="#/legal/refund">환불 규정 ${ic('arrow', 16)}</a>
      <div class="sum"><h4>사업자 정보</h4>${KOK_LEGAL.biz()}</div></div>`;
    },
    legal(kind) {
      const p = KOK_LEGAL.pages[kind] || KOK_LEGAL.pages.terms;
      return `${top(p[0])}<div class="legal"><div class="lg-eff">${KOK_LEGAL.top()}</div>${p[1]()}<div class="sum">${KOK_LEGAL.biz()}</div></div>`;
    },
  };

  // ---- 동작 ----
  let timer;
  const paint = (html, anim) => { $app.innerHTML = html; if (anim) { $app.classList.remove('enter'); void $app.offsetWidth; $app.classList.add('enter'); } };
  window.KOK = {
    back() { if (history.length > 1) history.back(); else location.hash = '#/home'; },
    search(q) { clearTimeout(timer); timer = setTimeout(() => { paint(V.find(q)); const el = document.getElementById('q'); el.focus(); el.setSelectionRange(q.length, q.length); }, 150); },
    clear() { V._cat = '전체'; paint(V.find('')); document.getElementById('q').focus(); },
    more(b, n) { V._pvOpen = !V._pvOpen; document.getElementById('pv').classList.toggle('cl', !V._pvOpen); b.innerHTML = V._pvOpen ? `접기${ic('up', 15)}` : `아래 ${n}줄 더 · 펼쳐 보기${ic('down', 15)}`; },
    rpick(b, k) { b.parentNode.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b)); (V._rep = V._rep || {})[k] = b.textContent; },
    async rsend(id, btn) {
      const r = V._rep || {}; if (!r.kind) { toast('어떤 일이 있었는지 하나 골라 주세요'); return; }
      const v = x => (document.getElementById(x) || {}).value || '';
      const body = { item_id: id, kind: r.kind, ai: r.ai || null, detail: v('rtxt').trim().slice(0, 1000) || null, output: v('rout').trim().slice(0, 3000) || null };
      btn.disabled = true; btn.textContent = '보내는 중…';
      try {
        const res = await fetch(C.reportUrl, { method: 'POST', headers: { apikey: C.reportKey, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(body) });
        if (!res.ok) throw new Error(res.status);
        V._rep = {}; S.reported = S.reported || {}; S.reported[id] = Date.now(); save();
        document.getElementById('rep').innerHTML = `<div class="rep-ok"><span class="okc">${ic('check', 28, 2.6)}</span><h3>받았어요, 고마워요!</h3><p>모아서 지시문을 고칠게요.<br>고치면 상세 화면 ‘고친 기록’에 남겨요.</p></div>`;
        btn.textContent = '다른 지시문 보기'; btn.disabled = false; btn.onclick = () => { location.hash = '#/home'; };
      } catch (e) {
        btn.disabled = false; btn.textContent = '고쳐 달라고 보내기';
        toast('보내지 못했어요. 잠시 뒤 다시 눌러 주세요');
      }
    },
    cat(c) { V._cat = c; paint(V.find((document.getElementById('q') || {}).value || '')); },
    set(id, k, v, typing) {
      S.fills[id] = S.fills[id] || {}; S.fills[id][k] = v; save();
      if (!typing) { const y = scrollY; render(false); scrollTo(0, y); return; }
      const it = byId(id), vals = S.fills[id], n = it.fields.filter(f => (vals[f.key] || '').trim()).length, all = n === it.fields.length;
      document.getElementById('pv').innerHTML = fill(it, vals, true);
      document.getElementById('pgt').innerHTML = `빈칸 <b>${n}</b> / ${it.fields.length}`;
      document.querySelectorAll('#prog i u').forEach((b, i) => b.classList.toggle('on', i < n));
      it.fields.forEach((f, i) => {
        const el = document.getElementById('fld' + i), ok = !!(vals[f.key] || '').trim();
        el.classList.toggle('ok', ok);
        if (f.key === k) { const inp = el.querySelector('input'); inp.classList.toggle('has', !!v.trim()); el.querySelectorAll('.pick button').forEach(b => b.classList.toggle('on', b.textContent === v)); }
      });
      const b = document.getElementById('cp'), wasOff = b.disabled; b.disabled = !all; b.classList.toggle('off', !all); b.classList.toggle('y', all);
      b.innerHTML = (all ? ic('copy', 19) : ic('lock', 18)) + `<span>${left(it.fields.length - n)}</span>`;
      if (wasOff && all) { b.classList.remove('ready'); void b.offsetWidth; b.classList.add('ready'); }
    },
    copy(id, again) { const it = byId(id); KOK.copyText(fill(it, S.fills[id] || {}, false), () => { S.opened[id] = S.opened[id] || Date.now(); save(); if (!again) location.hash = '#/done/' + id; }, null, again ? '다시 복사했어요' : '지시문을 복사했어요'); },
    copyText(t, then, btn, msg) {
      const ok = () => {
        toast(msg || '복사했어요');
        if (btn) { const sp = btn.querySelector('span'), o = sp.dataset.o || sp.textContent; sp.dataset.o = o; btn.classList.add('copied'); sp.textContent = '복사됨'; setTimeout(() => { btn.classList.remove('copied'); sp.textContent = o; }, 1600); }
        then && then();
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(ok, () => fallback(t, ok)); else fallback(t, ok);
    },
    fb(id, k) { S.feedback[id] = k; save(); if (k === 'bad') location.hash = '#/stuck/' + id; else { toast('알려 주셔서 고마워요'); const y = scrollY; render(false); scrollTo(0, y); } },
    buy(id) {
      if (C.payOn) return PAY_READY && sellable(id) ? payAsk(id) : toast(PAY_READY ? '이 지시문은 준비 중이에요' : '결제 준비 중이에요');
      sheet(`<span class="sk-ic">${ic('bell', 28, 2)}</span><h3>유료 지시문은 곧 열려요</h3><p>지금은 무료 지시문 2개를 먼저 열어 두었어요.<br>열리면 인스타로 가장 먼저 알려 드릴게요.</p>
      <div class="one"><small>열리면 한 건</small><b>${won(C.prices.single)}</b><em>한 번만 결제 · 자동 결제 없음</em></div>
      <p class="pnote">가격은 열 때 다시 알려 드려요. 지금 결제되는 건 없어요.</p>
      <a class="btn" href="${C.insta}" target="_blank" rel="noopener">인스타 팔로우하고 소식 받기</a><button class="btn wh" onclick="KOK.close()">닫기</button>`);
    },
    pay: id => payGo(id), getBody: (id, btn) => getBody(id, btn), openAsk: id => openAsk(id), lookup: x => lookupSheet(x), lookupGo: () => lookupGo(), payRetry: () => payRetry(), hideErr: id => hideErr(id),
    // force=true: 결제 완료 화면처럼 바깥을 눌러도 안 닫히는 시트도 닫음 (버튼으로만)
    close(force) {
      const s = document.querySelector('.sheet-bg'); if (!s || s.classList.contains('out')) return;
      if (s.dataset.sticky && force !== true) return;
      document.body.classList.remove('lock'); s.classList.add('out'); setTimeout(() => s.remove(), 200);
    },
  };
  // ===== 결제 (토스페이먼츠 결제위젯 · 서버 kok-pay) — 더오를패스 pay.js와 같은 방식, 로그인 없이 이메일 + 구매 토큰 =====
  const PAY_TEST = !/^live_/.test(C.tossClientKey || '');
  const TEST_NOTE = '지금 결제창은 <b>시험용</b>이라 실제로 청구되지 않아요.';
  const EMAIL_OK = e => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/.test(e);
  const PEND = 'kok_pay_pending', RETRY = 'kok_pay_retry';
  let busy = false, lastEmail = '', draft = null, lastOrder = null;
  // 결제 대기(PEND): 주문번호별로 저장 { [orderId]: { orderId, token, email, item, at, paymentKey? } } — 승인 응답을 놓쳐도 다음에 열 때 서버에 다시 확인
  const pendAll = () => { let p = {}; try { p = JSON.parse(localStorage.getItem(PEND) || '{}') || {}; } catch (e) { } if (p && p.orderId) p = { [p.orderId]: p }; return p; };
  const pendSet = p => { try { Object.keys(p).length ? localStorage.setItem(PEND, JSON.stringify(p)) : localStorage.removeItem(PEND); } catch (e) { } };
  const pendDel = id => { const p = pendAll(); delete p[id]; pendSet(p); };
  const errBox = (id, msg) => `<p class="err" id="${id}" role="alert"${msg ? '' : ' hidden'}>${ic('alert', 16, 2.4)}<span>${msg || ''}</span></p>`;
  const bizLine = () => `<p class="bizl">${esc(KOK_BIZ.name)} · 고객센터 ${esc(KOK_BIZ.tel)}</p>`;
  const lookupLink = (useLast) => `<p class="pnote"><a role="button" data-a="lookup"${useLast ? ' data-v="1"' : ''}>다른 기기에서 산 것 불러오기</a></p>`;
  // 칸 아래 빨간 오류 (여러 개면 한꺼번에) + 첫 오류 칸이 보이게 스크롤
  function showErrs(list) {
    let first = null;
    list.forEach(([id, msg, inputId]) => {
      const e = document.getElementById(id); if (!e) { toast(msg); return; }
      e.hidden = false; e.className = 'err'; e.querySelector('span').textContent = msg;
      const inp = inputId && document.getElementById(inputId); if (inp) inp.classList.add('bad');
      first = first || inp || e;
    });
    if (first) { first.scrollIntoView({ block: 'center', behavior: 'smooth' }); if (first.focus && first.tagName === 'INPUT') first.focus({ preventScroll: true }); }
  }
  const showErr = (id, msg, inputId) => showErrs([[id, msg, inputId]]);
  const hideErr = (...ids) => ids.forEach(i => { const e = document.getElementById(i); if (e) e.hidden = true; });
  async function payFn(body) {
    const r = await fetch(C.payUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-region': 'ap-northeast-2' }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(d.error || 'fn'); e.info = d; throw e; }
    return d;
  }
  function loadSdk() {
    if (window.TossPayments) return Promise.resolve();
    return new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://js.tosspayments.com/v2/standard'; s.onload = ok; s.onerror = () => no(new Error('sdk')); document.head.appendChild(s); });
  }
  const inApp = () => /Instagram|FBAN|FBAV|KAKAOTALK|NAVER|Line\//i.test(navigator.userAgent || '');
  // 1) 결제 안내 (1/2): 한 건 990원 + 이메일 + 동의 2개 (설명은 '전문 보기'로 접힘). 결제 버튼은 시트 아래 고정
  function payAsk(id) {
    const it = byId(id); if (!it) return;
    const d = draft && draft.item === id ? draft : {};
    sheet(`<div class="stephd"><span class="stp">1 / 2</span></div><h3>${esc(it.title)}</h3>
      <div class="one"><small>이 지시문 한 건</small><b>${won(C.prices.single)}</b><em>한 번만 결제 · 자동 결제 없음</em></div>
      <div class="payf"><label class="lb" for="pEmail">이메일</label>
      <input id="pEmail" type="email" inputmode="email" autocomplete="email" placeholder="예: name@naver.com" aria-describedby="pEmailHint" value="${esc(d.email || '')}" data-clr="eEmail">
      <p class="hint" id="pEmailHint">주문 확인·다른 기기 불러오기·환불 문의 때 써요. 메일은 보내지 않아요.</p>${errBox('eEmail')}
      <div class="agree"><label><input id="pAg1" type="checkbox" data-clr="eAg1"${d.ag1 ? ' checked' : ''}><span><b>[필수] 개인정보 수집·이용 동의</b></span></label><button type="button" class="agm" data-a="tgl" data-v="ag1d" aria-expanded="false">전문 보기</button></div>
      <div class="agd" id="ag1d" hidden><p>· 받는 것: 이메일, 주문 기록(주문번호·상품·금액·결제 상태·연 시각)</p><p>· 쓰는 곳: 주문 확인, 다른 기기 불러오기, 환불 처리</p><p>· 보관: 결제 기록은 5년(전자상거래법) 보관 후 지워요. 결제가 안 된 주문의 이메일은 30일 뒤 지워요.</p><p>· 동의하지 않을 수 있지만, 그러면 결제할 수 없어요.</p></div>${errBox('eAg1')}
      <div class="agree"><label><input id="pAg2" type="checkbox" data-clr="eAg2"${d.ag2 ? ' checked' : ''}><span><b>[필수] 환불 기준 확인</b><br>${REFUND_TXT}</span></label><button type="button" class="agm" data-a="tgl" data-v="ag2d" aria-expanded="false">전문 보기</button></div>
      <div class="agd" id="ag2d" hidden><p>· ‘열기’는 결제 후 <b>지시문 열기</b>를 눌러 전체를 처음 본 때예요.</p><p>· 지시문이 열리지 않거나 소개와 다르면 연 뒤에도 바꿔 드리거나 환불해요.</p><p>· 환불은 주문번호와 이메일을 고객센터(${esc(KOK_BIZ.tel)}) 또는 인스타 DM으로 알려 주세요.</p></div>${errBox('eAg2')}</div>
      ${inApp() ? '<p class="pnote">인스타·카톡 안에서 결제가 잘 안 되면 오른쪽 위 ⋯ 메뉴에서 <b>브라우저로 열기</b>를 눌러 주세요.</p>' : '<p class="pnote">인스타 안에서 결제가 잘 안 되면 브라우저로 열어 주세요.</p>'}
      ${PAY_TEST ? `<p class="pnote">${TEST_NOTE}</p>` : ''}
      <div class="sfoot"><button class="btn y" id="payBtn" data-a="pay" data-id="${esc(id)}">결제수단 고르기 ›</button>${errBox('ePay')}</div>
      ${lookupLink()}${bizLine()}`);
  }
  // 2) 주문 만들기 → 토스 결제위젯(2/2: 결제수단·약관) → 결제창
  async function payGo(id) {
    const em = document.getElementById('pEmail'), email = ((em || {}).value || '').trim().toLowerCase();
    const a1 = !!(document.getElementById('pAg1') || {}).checked, a2 = !!(document.getElementById('pAg2') || {}).checked;
    hideErr('eEmail', 'eAg1', 'eAg2', 'ePay');
    const errs = [];
    if (!email) errs.push(['eEmail', '이메일을 적어 주세요', 'pEmail']);
    else if (!EMAIL_OK(email)) errs.push(['eEmail', '이메일을 정확히 적어 주세요 (예: name@naver.com)', 'pEmail']);
    if (!a1) errs.push(['eAg1', '개인정보 수집·이용에 동의해야 결제할 수 있어요']);
    if (!a2) errs.push(['eAg2', '환불 기준을 확인하고 체크해 주세요']);
    if (errs.length) return showErrs(errs);
    draft = { item: id, email, ag1: a1, ag2: a2 };
    if (busy) return; busy = true;
    const pb = document.getElementById('payBtn'); if (pb) { pb.disabled = true; pb.classList.add('ld'); pb.textContent = '결제수단을 여는 중…'; }
    try {
      // '이메일 고치기'로 돌아왔다가 같은 이메일로 다시 오면 아직 결제를 시도하지 않은 주문을 그대로 씀
      let o = lastOrder && lastOrder.item === id && lastOrder.email === email && !lastOrder.tried && Date.now() - lastOrder.at < 50 * 6e4 ? lastOrder.o : null;
      if (!o) {
        o = await payFn({ action: 'order', product: 'single', item: id, email, agreePrivacy: true, agreeRefund: true, live: !PAY_TEST });
        lastOrder = { item: id, email, o, at: Date.now(), tried: false };
        const p = pendAll(); p[o.orderId] = { orderId: o.orderId, token: o.token, email, item: id, at: Date.now() }; pendSet(p);
      }
      await loadSdk();
      const w = window.TossPayments(C.tossClientKey).widgets({ customerKey: window.TossPayments.ANONYMOUS });
      sheet(`<div class="stephd"><button type="button" class="bk" data-a="payBack" data-id="${esc(id)}">${ic('back', 18)}이메일 고치기</button><span class="stp">2 / 2</span></div>
        <h3>결제수단을 골라 주세요</h3><p>${esc(o.orderName)} · <b>${won(o.amount)}</b></p><div id="pw-m" class="pw"></div><div id="pw-a" class="pw"></div>
        <p class="pnote">결제수단 옆 할인 안내(1,000원 이상 등)는 ${won(o.amount)} 결제에는 적용되지 않아요.</p>${PAY_TEST ? `<p class="pnote">${TEST_NOTE}</p>` : ''}
        <div class="sfoot"><button class="btn y" id="pw-go" disabled>${won(o.amount)} 결제하기</button>${errBox('ePw')}</div>${bizLine()}`);
      await w.setAmount({ currency: 'KRW', value: o.amount });
      await Promise.all([w.renderPaymentMethods({ selector: '#pw-m', variantKey: 'DEFAULT' }), w.renderAgreement({ selector: '#pw-a', variantKey: 'AGREEMENT' })]);
      const b = document.getElementById('pw-go'); if (!b) return; b.disabled = false;
      const base = location.origin + location.pathname; // 결제를 시작한 그 주소로 돌아옴
      b.onclick = async () => {
        if (b.dataset.busy) return; b.dataset.busy = '1'; hideErr('ePw'); lastOrder.tried = true;
        // 다른 브라우저로 돌아와도 승인할 수 있게 일회용 복구값(rc, 60분)을 성공 주소에 붙임
        try { await w.requestPayment({ orderId: o.orderId, orderName: o.orderName, customerEmail: email, successUrl: base + '?pay=ok&rc=' + encodeURIComponent(o.rc || ''), failUrl: base + '?pay=fail' }); }
        catch (e) { delete b.dataset.busy; showErr('ePw', e && (e.code === 'USER_CANCEL' || /취소/.test(e.message || '')) ? '결제를 취소했어요. 청구되지 않았어요' : (e && e.message) || '결제를 진행하지 못했어요'); }
      };
    } catch (e) {
      const m = e && e.message;
      if (pb) { pb.disabled = false; pb.classList.remove('ld'); pb.textContent = '결제수단 고르기 ›'; }
      if (m === 'already') {
        lastEmail = email; const box = document.getElementById('ePay');
        if (box) { box.hidden = false; box.className = 'err info'; box.innerHTML = `${ic('alert', 16, 2.4)}<span>이 이메일로 <b>이미 산 지시문이에요.</b> 결제 완료 화면의 주문번호로 불러오면 다시 결제하지 않아도 돼요. <a role="button" data-a="lookup" data-v="1">불러오기</a></span>`; box.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
        return;
      }
      showErr('ePay', m === 'item_not_ready' ? '이 지시문은 아직 준비 중이에요' : m === 'slow' ? '여러 번 눌렀어요. 1분 뒤 다시 해 주세요' : m === 'server_key' || m === 'sales_off' ? '결제 준비 중이에요. 잠시 뒤 다시 해 주세요. 청구된 건 없어요' : m === 'email' ? '이메일을 확인해 주세요' : '결제창을 열지 못했어요. 잠시 뒤 다시 해 주세요');
    } finally { busy = false; }
  }
  // 결제 완료 화면 (바깥을 눌러도 안 닫힘 · 주문번호 복사). '지시문 열기'도 열면 환불 불가 확인을 거침
  function paidSheet(item, orderId, email, test) {
    sheet(`<span class="sk-ic ok">${ic('check', 28, 2.6)}</span><h3>결제가 끝났어요</h3><p>${test ? '시험 결제예요(실제 청구 없음).<br>' : ''}다른 기기에서 불러올 때 주문번호와 이메일이 필요해요.<br><b>이 화면을 캡처해 두세요.</b></p>
      <div class="ordr"><p><small>주문번호</small><b>${esc(orderId)}</b><button class="cpy" aria-label="주문번호 복사" data-a="copyOrder" data-v="${esc(orderId)}">${ic('copy', 15)}<span>복사</span></button></p><p><small>이메일</small><b>${esc(email)}</b></p></div>
      <button class="btn y" data-a="openAsk" data-id="${esc(item)}">지시문 열기</button><button class="btn wh" data-a="closeF">나중에 열기</button>
      <p class="pnote"><a href="#/legal/refund">환불 기준 보기</a></p>${lookupLink()}`, { sticky: true });
  }
  function waitSheet(orderId, va) {
    sheet(`<span class="sk-ic">${ic('bell', 28, 2)}</span><h3>입금을 기다리고 있어요</h3><p>입금이 확인되면 지시문을 열 수 있어요.<br>이 기기에서 앱을 다시 열면 자동으로 확인해요.</p>
      ${va && va.account ? `<div class="ordr"><p><small>계좌</small><b>${esc(va.bank || '')} ${esc(va.account)}</b></p>${va.due ? `<p><small>입금 기한</small><b>${esc(String(va.due).replace('T', ' ').slice(0, 16))}</b></p>` : ''}</div>` : ''}
      <div class="ordr"><p><small>주문번호</small><b>${esc(orderId)}</b><button class="cpy" data-a="copyOrder" data-v="${esc(orderId)}">${ic('copy', 15)}<span>복사</span></button></p></div>
      <button class="btn" data-a="closeF">확인</button>`, { sticky: true });
  }
  const savePaid = (pend, r) => { S.buys[pend.item] = { orderId: pend.orderId, token: pend.token, email: pend.email, test: !!r.order.test, opened: !!r.order.opened_at, at: Date.now() }; save(); pendDel(pend.orderId); };
  // 3) 결제 후 돌아옴: 서버가 토스 승인 + 재조회 확인 → 이 기기에 구매 저장
  async function payReturn(again) {
    let paymentKey, orderId, amount, rc;
    if (again) ({ paymentKey, orderId, amount, rc } = again);
    else {
      const q = new URLSearchParams(location.search), st = q.get('pay'); if (!st) return;
      try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { }
      if (st === 'fail') { const oid = q.get('orderId'); if (oid) pendDel(oid); toast(q.get('code') === 'PAY_PROCESS_CANCELED' ? '결제를 취소했어요. 청구되지 않았어요' : '결제가 끝나지 않았어요. 청구되지 않았어요'); return; }
      paymentKey = q.get('paymentKey'); orderId = q.get('orderId'); amount = q.get('amount'); rc = q.get('rc') || '';
    }
    if (!paymentKey || !orderId) return;
    const pend = pendAll()[orderId];
    // 결제를 시작한 브라우저가 아니면(토큰 없음) 일회용 복구값(rc)으로 승인
    if (!pend && !rc) { sheet(`<h3>결제가 끝나지 않았어요</h3><p>청구되지 않았어요.<br>결제를 시작한 기기·브라우저에서 다시 해 주세요.<br>이미 결제 완료 화면을 봤다면 ‘다른 기기에서 산 것 불러오기’에 주문번호와 이메일을 넣어 주세요.</p><button class="btn" data-a="closeF">확인</button>${C.payOn ? lookupLink() : ''}`); return; }
    try { sessionStorage.setItem(RETRY, JSON.stringify({ paymentKey, orderId, amount, rc })); } catch (e) { }
    if (pend) { const all = pendAll(); all[orderId].paymentKey = paymentKey; pendSet(all); } // 승인 응답을 놓쳐도 다음에 이 키로 다시 확인
    sheet('<h3>결제를 확인하고 있어요</h3><p>잠시만 기다려 주세요. 창을 닫지 마세요.</p>', { sticky: true });
    try {
      const r = await payFn(pend ? { action: 'confirm', paymentKey, orderId, amount: Number(amount), token: pend.token } : { action: 'confirm', paymentKey, orderId, amount: Number(amount), rc });
      const p2 = pend || { orderId, token: r.token, email: r.email, item: r.item, at: Date.now() };
      try { sessionStorage.removeItem(RETRY); } catch (e) { }
      if (r.waiting) { if (!pend && r.token) { const all = pendAll(); all[orderId] = { ...p2, waiting: true }; pendSet(all); } else if (pend) { const all = pendAll(); all[orderId].waiting = true; pendSet(all); } waitSheet(orderId, r.va); return; }
      if (!p2.token || !p2.item) throw new Error('order');
      savePaid(p2, r);
      const show = () => paidSheet(p2.item, orderId, p2.email, r.order.test);
      if (location.hash !== '#/item/' + p2.item) { afterNav = show; location.hash = '#/item/' + p2.item; } else { render(false); show(); }  // 이동 화면이 그려진 뒤 한 번만 띄움
    } catch (e) {
      const m = e && e.message;
      if (['toss', 'canceled', 'state', 'already', 'order'].includes(m)) { try { sessionStorage.removeItem(RETRY); } catch (x) { } pendDel(orderId); }
      sheet(m === 'toss' ? `<h3>결제가 끝나지 않았어요</h3><p>${esc((e.info && e.info.message) || '결제사에서 승인하지 않았어요.')}<br>청구되지 않았어요. 다른 결제수단으로 다시 해 주세요.</p><button class="btn" data-a="closeF">확인</button>`
        : m === 'already' ? `<h3>이미 산 지시문이에요</h3><p>같은 이메일로 산 지시문이라 이번 결제는 승인하지 않았어요.<br><b>청구되지 않아요.</b> 산 것은 주문번호로 불러올 수 있어요.</p><button class="btn" data-a="closeF">확인</button>${lookupLink()}`
        : m === 'canceled' || m === 'state' ? `<h3>이 주문은 다시 승인할 수 없어요</h3><p>환불됐거나 이미 처리된 주문이에요.<br>궁금하면 주문번호 ${esc(orderId)}로 문의해 주세요.</p><button class="btn" data-a="closeF">확인</button>`
        : m === 'order' ? `<h3>이 결제 확인 주소는 이미 쓰였어요</h3><p>결제가 끝났다면 주문번호와 이메일로 불러올 수 있어요.<br>결제를 마치지 않았다면 청구되지 않아요.</p><button class="btn" data-a="closeF">확인</button>${lookupLink()}`
        : `<h3>결제를 확인하지 못했어요</h3><p>인터넷이 불안정했을 수 있어요. 한 번 더 확인해 주세요.<br>같은 결제가 두 번 청구되지는 않아요. 주문번호 ${esc(orderId)}</p><button class="btn" data-a="payRetry">다시 확인하기</button><a class="btn wh" href="${C.insta}" target="_blank" rel="noopener">인스타 DM으로 문의</a>`);
    }
  }
  function payRetry() { let p = null; try { p = JSON.parse(sessionStorage.getItem(RETRY) || 'null'); } catch (e) { } KOK.close(true); if (p) payReturn(p); else syncPending(true); }
  // 앱을 열 때: 남은 결제 대기 주문을 서버에 다시 확인 (승인 응답을 놓친 결제·입금 대기 살리기). 오래된 건 지움
  async function syncPending(loud) {
    const p = pendAll(), ids = Object.keys(p).slice(0, 5); if (!ids.length || !C.payUrl) { loud && toast('확인할 결제가 없어요'); return; }
    let got = null;
    for (const id of ids) {
      const x = p[id];
      try {
        const r = await payFn({ action: 'sync', orderId: id, token: x.token, paymentKey: x.paymentKey || undefined });
        if (r.ok && r.order) { savePaid(x, r); got = got || { x, r }; }
        else if (r.status === 'waiting') { if (Date.now() - (x.at || 0) > 10 * 864e5) pendDel(id); }
        else if (['canceled', 'not_found', 'paid'].includes(r.status) || Date.now() - (x.at || 0) > 864e5) pendDel(id);
      } catch (e) { }
    }
    if (got) { render(false); paidSheet(got.x.item, got.x.orderId, got.x.email, got.r.order.test); }
    else if (loud) toast('아직 결제가 끝나지 않았어요. 청구되지 않았어요');
  }
  // 4) 산 지시문 본문 받기 (처음 받는 순간이 '열기' — 서버에 기록, 이때부터 환불 안 됨)
  function openAsk(id) {
    const b = S.buys[id]; if (!b) return;
    if (b.opened) return getBody(id);
    sheet(`<span class="sk-ic">${ic('lock', 26, 2.2)}</span><h3>지시문을 열까요?</h3><p>열면 전체가 보이고, <b>이때부터 환불되지 않아요.</b><br>열기 전에는 결제 후 7일 안 전액 환불돼요.</p>
      <button class="btn y" data-a="getBody" data-id="${esc(id)}">지시문 열기</button><button class="btn wh" data-a="closeF">나중에 열기</button>`);
  }
  async function getBody(id, btn) {
    const b = S.buys[id]; if (!b) { location.hash = '#/item/' + id; return; }
    if (btn) { btn.disabled = true; btn.classList.add('ld'); btn.textContent = '여는 중…'; }
    try {
      const r = await payFn({ action: 'get', orderId: b.orderId, token: b.token });
      S.paid[id] = { body: r.body, tips: r.tips, ver: r.ver }; b.opened = true; save();
      const it = byId(id); Object.assign(it, { body: r.body, tips: (r.tips && r.tips.length) ? r.tips : it.tips });
      KOK.close(true);
      if (location.hash === '#/open/' + id) render(false); else location.hash = '#/open/' + id;
    } catch (e) {
      const m = e && e.message;
      if (btn) { btn.disabled = false; btn.classList.remove('ld'); btn.textContent = '지시문 열기'; }
      if (m === 'canceled') { delete S.buys[id]; delete S.paid[id]; save(); KOK.close(true); render(false); }
      toast(m === 'test_locked' ? '시험 결제로는 실제 지시문이 열리지 않아요' : m === 'canceled' ? '환불된 주문이라 열 수 없어요' : m === 'not_paid' ? '구매 내역을 찾지 못했어요' : m === 'retry' ? '결제 상태를 확인하지 못했어요. 잠시 뒤 다시 해 주세요' : '지시문을 불러오지 못했어요. 잠시 뒤 다시 해 주세요');
      if (location.hash === '#/open/' + id) location.hash = '#/item/' + id;
    }
  }
  // 5) 다른 기기에서 불러오기: 주문번호 + 이메일 (실패는 늘 같은 문구, 서버에서 횟수 제한)
  function lookupSheet(useLast) {
    const email = useLast === 1 ? lastEmail : '';
    sheet(`<h3>산 지시문 불러오기</h3><p>결제 완료 화면의 주문번호와<br>결제할 때 넣은 이메일을 적어 주세요.</p>
      <div class="payf"><label class="lb" for="lkId">주문번호</label><input id="lkId" placeholder="예: kokmx3f9k2ab12cd34ef" autocapitalize="off" autocomplete="off" spellcheck="false" data-clr="eLk">
      <p class="hint">kok로 시작하는 번호예요. 결제 완료 화면 캡처에 있어요.</p>
      <label class="lb" for="lkEmail">이메일</label><input id="lkEmail" type="email" inputmode="email" autocomplete="email" placeholder="예: name@naver.com" value="${esc(email || '')}" data-clr="eLk"></div>
      <div class="sfoot"><button class="btn y" id="lkBtn" data-a="lookupGo">불러오기</button>${errBox('eLk')}</div>
      <p class="pnote">주문번호를 잃어버렸다면 고객센터(${esc(KOK_BIZ.tel)}) 또는 인스타 DM으로 결제한 이메일을 알려 주세요.</p>`);
  }
  async function lookupGo() {
    const idEl = document.getElementById('lkId'), emEl = document.getElementById('lkEmail');
    const orderId = ((idEl || {}).value || '').trim().toLowerCase(), email = ((emEl || {}).value || '').trim().toLowerCase();
    if (idEl) idEl.value = orderId; // 대문자 KOK… 로 적어도 소문자로
    hideErr('eLk'); [idEl, emEl].forEach(x => x && x.classList.remove('bad'));
    if (!orderId) return showErr('eLk', '주문번호를 적어 주세요', 'lkId');
    if (!/^kok[a-z0-9]{8,40}$/.test(orderId)) return showErr('eLk', '주문번호를 확인해 주세요 (kok로 시작해요)', 'lkId');
    if (!email) return showErr('eLk', '이메일을 적어 주세요', 'lkEmail');
    if (!EMAIL_OK(email)) return showErr('eLk', '이메일을 정확히 적어 주세요', 'lkEmail');
    const b = document.getElementById('lkBtn'); if (b.disabled) return; b.disabled = true; b.classList.add('ld'); b.textContent = '불러오는 중…';
    try {
      const r = await payFn({ action: 'lookup', orderId, email });
      if (!r.order.item_id || !byId(r.order.item_id)) throw new Error('not_found');
      S.buys[r.order.item_id] = { orderId, token: r.token, email, test: !!r.order.test, opened: !!r.order.opened_at, at: Date.now() }; save();
      KOK.close(true); toast('불러왔어요'); const h = '#/item/' + r.order.item_id; if (location.hash === h) render(false); else location.hash = h;
    } catch (e) {
      b.disabled = false; b.classList.remove('ld'); b.textContent = '불러오기';
      [idEl, emEl].forEach(x => x && x.classList.add('bad'));
      showErr('eLk', e && e.message === 'slow' ? '여러 번 시도했어요. 10분 뒤 다시 해 주세요' : '주문을 찾지 못했어요. 주문번호와 이메일을 확인해 주세요');
    }
  }
  // 이 기기의 구매를 서버에 다시 확인: 환불된 주문은 닫기 (인터넷 문제면 그대로 둠)
  async function recheck() {
    const ids = Object.keys(S.buys); if (!ids.length || !C.payUrl) return;
    try {
      const r = await payFn({ action: 'check', orders: ids.map(i => ({ orderId: S.buys[i].orderId, token: S.buys[i].token })) });
      let ch = false;
      ids.forEach(i => {
        const oid = S.buys[i].orderId, st = r.status[oid];
        if (st && st !== 'paid') { delete S.buys[i]; delete S.paid[i]; const it = byId(i); if (it && !it.free) delete it.body; ch = true; }
        else if (st === 'paid' && r.opened && r.opened[oid] && !S.buys[i].opened) { S.buys[i].opened = true; ch = true; }
      });
      if (ch) { save(); render(false); }
    } catch (e) { }
  }
  // 화면의 버튼 동작: onclick 문자열에 값을 넣지 않고 data 속성으로 (값이 따옴표 등으로 깨지지 않게)
  const ACT = {
    cat: el => KOK.cat(el.dataset.v),
    buy: el => KOK.buy(el.dataset.id),
    openAsk: el => openAsk(el.dataset.id),
    getBody: el => getBody(el.dataset.id, el),
    pick: el => KOK.set(el.dataset.id, el.dataset.k, el.dataset.v),
    copy: el => KOK.copy(el.dataset.id, el.dataset.again === '1'),
    fb: el => KOK.fb(el.dataset.id, el.dataset.v),
    tip: el => KOK.copyText(el.dataset.v, null, el),
    rsend: el => KOK.rsend(el.dataset.id, el),
    pay: el => payGo(el.dataset.id),
    payBack: el => payAsk(el.dataset.id),
    copyOrder: el => KOK.copyText(el.dataset.v, null, el, '주문번호를 복사했어요'),
    lookup: el => lookupSheet(el.dataset.v === '1' ? 1 : 0),
    lookupGo: () => lookupGo(),
    payRetry: () => payRetry(),
    closeF: () => KOK.close(true),
    tgl: el => { const d = document.getElementById(el.dataset.v); if (!d) return; d.hidden = !d.hidden; el.setAttribute('aria-expanded', String(!d.hidden)); el.textContent = d.hidden ? '전문 보기' : '접기'; },
  };
  document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (el && ACT[el.dataset.a] && !el.disabled) ACT[el.dataset.a](el); });
  document.addEventListener('input', e => {
    const el = e.target;
    if (el.dataset && el.dataset.fk) KOK.set(el.dataset.id, el.dataset.fk, el.value, true);
    if (el.dataset && el.dataset.clr) { el.classList.remove('bad'); hideErr(el.dataset.clr); }
  });
  document.addEventListener('change', e => { const el = e.target; if (el.dataset && el.dataset.clr && el.checked) hideErr(el.dataset.clr); });

  function fallback(t, ok) { const a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); ok(); } catch (e) { toast('길게 눌러 직접 복사해 주세요'); } a.remove(); }
  function toast(t) {
    document.querySelectorAll('.toast').forEach(x => x.remove());
    const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.innerHTML = `${ic('check', 16)}<span>${esc(t)}</span>`;
    if (document.querySelector('.bar,.tabs')) d.classList.add('up');
    document.body.appendChild(d); setTimeout(() => d.classList.add('out'), 1700); setTimeout(() => d.remove(), 1950);
  }
  function sheet(html, opt) {
    document.querySelectorAll('.sheet-bg').forEach(x => x.remove());
    const d = document.createElement('div'); d.className = 'sheet-bg';
    if (opt && opt.sticky) d.dataset.sticky = '1';
    d.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><span class="grab" aria-hidden="true"></span><button class="sx" onclick="KOK.close(true)" aria-label="닫기">${ic('close', 20)}</button>${html}</div>`;
    d.onclick = e => { if (e.target === d) KOK.close(); };
    document.body.appendChild(d); document.body.classList.add('lock');
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') KOK.close(); });
  // 위 머리줄: 내리면 얇은 선이 생김
  const onScroll = () => { const t = document.querySelector('.hd'); t && t.classList.toggle('sc', scrollY > 4); };
  window.addEventListener('scroll', onScroll, { passive: true });

  function render(anim = true) {
    const [, r, id] = (location.hash || '#/home').split('/');
    const f = V[r] || V.home;
    if (anim) V._pvOpen = false;
    paint(r === 'find' ? V.find('') : f(id), anim);
    document.title = (r === 'item' && byId(id) ? byId(id).title + ' · ' : '') + C.name;
    onScroll();
    if (anim) countUp();
  }
  // 숫자가 0에서 올라가는 강조
  function countUp() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.querySelectorAll('.numup').forEach(el => {
      const t = el.textContent, m = t.match(/^(\d+)(.*)$/); if (!m) return;
      const n = +m[1], rest = m[2], t0 = performance.now(), d = 700;
      const step = now => { const k = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(n * e) + rest; if (k < 1) requestAnimationFrame(step); };
      el.textContent = '0' + rest; requestAnimationFrame(step);
    });
  }
  window.addEventListener('hashchange', () => { const s = document.querySelector('.sheet-bg'); s && s.remove(); document.body.classList.remove('lock'); document.querySelectorAll('.toast').forEach(x => { if (!/^#\/done\//.test(location.hash)) x.remove(); }); render(); window.scrollTo(0, 0); if (afterNav) { const f = afterNav; afterNav = null; f(); } });
  render();
  // 결제를 열었으면 판매 가능한 지시문 목록을 받아 '준비 중' 표시
  if (C.payOn && C.payUrl) payFn({ action: 'status' }).then(r => { if (Array.isArray(r.sellable)) { SELLABLE = r.sellable; if (!document.querySelector('.sheet-bg')) render(false); } }).catch(() => { });
  if (C.payUrl) Promise.resolve(payReturn()).catch(() => { }).finally(() => { if (!/[?&]pay=/.test(location.search)) syncPending().finally(recheck); });
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
})();
