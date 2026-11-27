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
  const S = Object.assign({ opened: {}, fills: {}, feedback: {} }, store.get());
  const save = () => store.set(S);

  // ---- 마스코트 콕콕이 (3D) ----
  const K = '#1d1d1f';
  const FACE = {
    base: `<ellipse cx="-11" cy="0" rx="5.5" ry="7.5" fill="${K}"/><circle cx="-9" cy="-3" r="1.8" fill="#fff"/><ellipse cx="11" cy="0" rx="5.5" ry="7.5" fill="${K}"/><circle cx="13" cy="-3" r="1.8" fill="#fff"/>`,
    happy: `<path d="M-18 2 q7 -10 14 0 M4 2 q7 -10 14 0" stroke="${K}" stroke-width="3.8" fill="none" stroke-linecap="round"/><path d="M-9 13 q9 9 18 0" stroke="${K}" stroke-width="3.2" fill="none" stroke-linecap="round"/><ellipse cx="-22" cy="12" rx="5.5" ry="3.2" fill="#ff8a1c" opacity=".4"/><ellipse cx="22" cy="12" rx="5.5" ry="3.2" fill="#ff8a1c" opacity=".4"/>`,
    wink: `<ellipse cx="-11" cy="0" rx="5.5" ry="7.5" fill="${K}"/><circle cx="-9" cy="-3" r="1.8" fill="#fff"/><path d="M5 1 q6 -7 12 0" stroke="${K}" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M-7 14 q7 5 14 0" stroke="${K}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    focus: `<ellipse cx="-11" cy="0" rx="5.5" ry="7.5" fill="${K}"/><ellipse cx="11" cy="0" rx="5.5" ry="7.5" fill="${K}"/><path d="M-18 -10 l13 4 M18 -10 l-13 4" stroke="${K}" stroke-width="3" stroke-linecap="round"/><rect x="-7" y="12" width="14" height="3.5" rx="1.7" fill="${K}"/>`,
    dizzy: `<path d="M-11 0 m-6 0 a6 6 0 1 1 6 6 a3.5 3.5 0 1 1 -3 -4 M11 0 m-6 0 a6 6 0 1 1 6 6 a3.5 3.5 0 1 1 -3 -4" stroke="${K}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M-8 16 q4 -3 8 0 q4 3 8 0" stroke="${K}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
    wow: `<circle cx="-11" cy="-2" r="7.5" fill="#fff" stroke="${K}" stroke-width="2.5"/><circle cx="-11" cy="-1" r="3.5" fill="${K}"/><circle cx="11" cy="-2" r="7.5" fill="#fff" stroke="${K}" stroke-width="2.5"/><circle cx="11" cy="-1" r="3.5" fill="${K}"/><ellipse cx="0" cy="15" rx="4" ry="5" fill="${K}"/>`,
  };
  // spark: 머리 옆 반짝이 선 색 (검은 배너 위에서는 노랑)
  const kok = (h, face = 'base', spark = K) => `<svg class="kok" width="${Math.round(h * 140 / 110)}" height="${h}" viewBox="0 0 140 110" aria-hidden="true"><path d="M128 28 l5 -6 M132 40 l8 -1 M126 52 l6 4" stroke="${spark}" stroke-width="3" stroke-linecap="round"/><g filter="url(#ds)"><path d="M92 58 Q108 52 118 44" stroke="url(#ga)" stroke-width="11" stroke-linecap="round" fill="none"/><circle cx="120" cy="42" r="7.5" fill="url(#g3)"/><circle cx="55" cy="56" r="42" fill="url(#g3)"/></g><ellipse cx="39" cy="31" rx="12" ry="6.5" fill="#fff" opacity=".75" transform="rotate(-25 39 31)"/><g transform="translate(56 58)">${FACE[face]}</g></svg>`;

  // ---- 선 아이콘 ----
  const IC = {
    search: 'M11 4a7 7 0 105 12l4 4M11 4a7 7 0 010 14', check: 'M5 12.5l4.5 4.5L19 7.5', lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3',
    back: 'M15 5l-7 7 7 7', close: 'M6 6l12 12M18 6L6 18', copy: 'M9 9h10v11H9zM5 15V4h10', arrow: 'M9 5l7 7-7 7', right: 'M5 12h14M13 6l6 6-6 6',
    down: 'M6 9l6 6 6-6', up: 'M6 15l6-6 6 6', user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-4 4-6 8-6s7 2 8 6', bell: 'M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4',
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
  const priceTag = it => it.free ? '<b class="pr f">무료</b>' : S.opened[it.id] ? '<b class="pr ok">열림</b>' : `<b class="pr">${won(C.prices.single)}</b>`;

  // ---- 공통 ----
  const TABS = [['home', '홈', 'M4 11l8-7 8 7v9h-5v-6H9v6H4z'], ['find', '찾기', 'M11 4a7 7 0 105 12l4 4M11 4a7 7 0 010 14'], ['box', '보관함', 'M4 7l8-4 8 4v10l-8 4-8-4z M4 7l8 4 8-4 M12 11v10'], ['my', '내 정보', 'M12 12a4 4 0 100-8 4 4 0 000 8z M4 21c1-4 4-6 8-6s7 2 8 6']];
  const tabs = cur => `<nav class="tabs">${TABS.map(([k, t, d]) => { const on = cur === k; return `<a href="#/${k}" class="${on ? 'on' : ''}"${on ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="${on ? 2.6 : 1.9}" stroke-linecap="round" stroke-linejoin="round"/></svg>${t}</a>`; }).join('')}</nav>`;
  // 뒤로 가기 머리줄 (제목 가운데)
  const top = (title, back = true) => `<header class="hd">${back ? `<button class="back" onclick="KOK.back()" aria-label="뒤로">${ic('back', 22)}</button>` : '<span class="sp"></span>'}<h1>${title}</h1><span class="sp"></span></header>`;
  // 탭 화면 큰 제목
  const head = title => `<header class="fh"><h1>${title}</h1></header>`;
  const card = it => `<a class="it" href="#/item/${it.id}">${tile(it)}<h3>${esc(it.title)}</h3><div class="row">${tm(it)}${priceTag(it)}</div></a>`;
  const fill = (it, vals, mark) => it.body.replace(/\{\{(.+?)\}\}/g, (m, k) => { const v = (vals[k] || '').trim(); return mark ? (v ? `<mark>${esc(v)}</mark>` : `<span class="blank">${esc(k)}</span>`) : (v || `(${k})`); });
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
      <section class="bn"><small>한 사람이 만들어 파는 지시문 가게</small><h1>열 번 말해도 안 되던 걸<br><b>빈칸 3개</b>로 끝내요</h1><p>직접 돌려 보고 고친 지시문만 모았어요.<br>빈칸만 채우면 바로 써요.</p>
        <div class="who"><span>더</span>더오를 대표 · 더오를패스 만든 사람</div><div class="bk2">${kok(84, 'wink', '#FFD21F')}</div></section>
      <h2 class="sh main">무료로 써 보기<small>${free.length}개</small></h2><div class="rl">${free.map(card).join('')}</div>
      <h2 class="sh">한 건 ${won(C.prices.single)}<a href="#/find">전체 ›</a></h2><div class="rl p">${paid.map(card).join('')}</div>
      <a class="more-all" href="#/find">전체 ${ITEMS.length}개 보기${ic('arrow', 15)}</a>
      <footer class="foot-biz"><a href="#/legal/terms">이용약관</a> · <a href="#/legal/privacy"><b>개인정보처리방침</b></a> · <a href="#/legal/refund">환불 규정</a>${window.KOK_LEGAL ? KOK_LEGAL.biz() : ''}</footer>${tabs('home')}`;
    },
    find(q = '') {
      const cats = ['전체', ...new Set(ITEMS.map(x => x.cat))], cat = V._cat || '전체';
      const list = ITEMS.filter(x => (cat === '전체' || x.cat === cat) && (!q || (x.title + x.cat).includes(q)));
      return `${head('찾기')}<div class="sbox">${ic('search', 18)}<input id="q" value="${esc(q)}" placeholder="어떤 일을 줄이고 싶나요?" oninput="KOK.search(this.value)" aria-label="검색" enterkeyhint="search" autocomplete="off">${q ? `<button class="clr" onclick="KOK.clear()" aria-label="검색어 지우기">${ic('close', 16)}</button>` : ''}</div>
      <div class="chips">${cats.map(c => `<button class="chip${c === cat ? ' on' : ''}" onclick="KOK.cat('${c}')">${c}</button>`).join('')}</div>
      <p class="cnt">${q ? `‘${esc(q)}’ 찾은 결과 ` : cat !== '전체' ? esc(cat) + ' ' : '전체 '}<b>${list.length}개</b></p>
      <div class="fg">${list.map(card).join('') || empty('dizzy', q ? `‘${esc(q)}’에 맞는 지시문이 아직 없어요` : '이 분류는 아직 비어 있어요', '다른 낱말로 찾아보거나, 필요한 작업을 알려 주세요.<br>요청이 많은 것부터 만들어요.', `<button class="btn sm wh" onclick="KOK.clear()">처음부터 다시 찾기</button><a class="btn sm" href="${C.insta}" target="_blank" rel="noopener">인스타 DM으로 요청</a>`)}</div>${tabs('find')}`;
    },
    item(id) {
      const it = byId(id); if (!it) return V.home();
      const open = it.free || S.opened[id];
      const exs = it.fields.map(f => [f.key, (f.ph || '').replace(/^예:\s*/, '') || (f.chips && f.chips[0]) || '']);
      return `${top('')}<div class="dt">
      <div class="cv">${tile(it, 48)}<span class="fr${it.free ? '' : ' p'}">${it.free ? '무료' : open ? '열림' : won(C.prices.single)}</span></div>
      <h1>${esc(it.title)}</h1>
      <div class="mk"><b>더오를 대표</b><small>· ${it.needs.map(esc).join(' · ')}</small>${it.checked ? `<span class="ck">${ic('check', 14)}${esc(it.checked)} 직접 점검 · ${it.ver}판</span>` : ''}</div>
      <div class="tb"><div><small>혼자 쓰면</small><s>${esc(it.before)}</s></div><span>${ic('right', 20)}</span><div><small>빈칸 채우면</small><b class="numup">${esc(it.after)}</b></div></div>
      ${exs.every(e => e[1]) ? `<h4>예시로 넣은 빈칸</h4><div class="ex">${exs.map(e => `<p><small>${esc(e[0])}</small>${esc(e[1])}</p>`).join('')}</div>`
        : `<h4>채울 빈칸 ${it.fields.length}개</h4><div class="ex"><div class="ks">${it.fields.map(f => `<span>${esc(f.key)}</span>`).join('')}</div></div>`}
      <h4>이렇게 나와요</h4>${it.outs ? `<div class="out">${it.outs.map((o, i) => `<p><em>${i + 1}</em>${esc(o)}</p>`).join('')}</div>` : `<p class="res">${esc(it.result)}</p>`}
      <div class="ph"><b>예시 결과</b>${it.shotAfter ? `<img src="${esc(it.shotAfter)}" alt="이 지시문으로 나온 결과">` : '대표가 직접 돌린 결과가 곧 들어가요'}</div>
      ${it.log && it.log.length ? `<h4>고친 기록</h4><div class="log">${it.log.map(l => `<p><b>${esc(l[0])}</b>${esc(l[1])}</p>`).join('')}</div>` : ''}
      <h4>${it.free ? '받는 것' : won(C.prices.single) + '에 받는 것'}</h4><div class="gt">${(it.gets || ['빈칸 ' + it.fields.length + '개만 채우면 되는 완성 지시문', '막힐 때 덧붙일 한 줄', '고친 판이 나오면 다시 받기']).map(g => `<p>${ic('check', 16)}${esc(g)}</p>`).join('')}</div>
      <h4>지시문 미리보기</h4>${it.body ? `<div class="pvs"><pre>${fill({ body: it.body.split('\n').slice(0, 3).join('\n') }, {}, true)}</pre>${open ? '' : `<div class="lk">${ic('lock', 16)}열면 전체가 보여요</div>`}</div>` : `<div class="lk">${ic('lock', 16)}빈칸 ${it.fields.length}개(${it.fields.map(f => esc(f.key)).join('·')})를 채우는 지시문이에요</div>`}
      <p class="fine">AI·요금제에 따라 결과가 다를 수 있어요${it.free ? '' : ' · 열람 후에는 환불이 제한돼요'}</p></div>
      <div class="bar">${open ? `<div class="pz">${it.free ? `<b>무료</b><small>유료는 한 건 ${won(C.prices.single)}</small>` : `<b class="k">열림</b><small>보관함에 있어요</small>`}</div><a class="btn" href="#/open/${id}">빈칸 채우고 쓰기</a>` : `<div class="pz"><b class="k">${won(C.prices.single)}</b><small>5개 묶음이면 한 건 ${won(C.prices.bundle5 / 5)}</small></div><button class="btn" onclick="KOK.buy('${id}')">지시문 열기</button>`}</div>`;
    },
    open(id) {
      const it = byId(id); if (!it || !(it.free || S.opened[id])) return V.item(id);
      const vals = S.fills[id] || {}, done = it.fields.filter(f => (vals[f.key] || '').trim()).length, all = done === it.fields.length;
      const more = it.body.split('\n').length - PV_LINES;
      return `${top('빈칸 채우기')}<div class="fl"><div class="pg" id="prog"><span id="pgt">빈칸 <b>${done}</b> / ${it.fields.length}</span><i>${it.fields.map((f, i) => `<u class="${i < done ? 'on' : ''}"></u>`).join('')}</i></div>
      ${it.fields.map((f, i) => {
        const ok = (vals[f.key] || '').trim(), hasChips = !!(f.chips && f.chips.length), picked = hasChips && f.chips.includes(vals[f.key]), typed = picked ? '' : vals[f.key] || '';
        // 예시가 없고 고르는 칸만 있으면(예: 말투) 고르기를 먼저, 직접 쓰기 칸은 아래에
        const chipFirst = hasChips && !f.ph;
        const inp = `<input class="${typed.trim() ? 'has' : ''}" value="${esc(typed)}" placeholder="${esc(picked ? '다른 말로 쓰려면 여기에 직접 써요' : f.ph || (hasChips ? '고르거나 직접 써도 돼요' : ''))}" oninput="KOK.set('${id}','${f.key}',this.value,true)" enterkeyhint="next">`;
        const pick = hasChips ? `<div class="pick${chipFirst ? '' : ' below'}">${f.chips.map(c => `<button type="button" class="${vals[f.key] === c ? 'on' : ''}" onclick="KOK.set('${id}','${f.key}',this.textContent)">${esc(c)}</button>`).join('')}</div>` : '';
        return `<label class="fld${ok ? ' ok' : ''}" id="fld${i}"><span class="fh2"><em class="fn">${i + 1}</em>${esc(f.label || f.key)}</span>${chipFirst ? pick + inp : inp + pick}</label>`;
      }).join('')}
      <div class="pv"><div class="pt"><b>완성된 지시문</b><small>빈칸이 들어간 자리는 노란색</small></div><pre id="pv" class="${V._pvOpen ? '' : 'cl'}">${fill(it, vals, true)}</pre>${more > 0 ? `<button class="more" onclick="KOK.more(this, ${more})">${V._pvOpen ? `접기${ic('up', 15)}` : `아래 ${more}줄 더 · 펼쳐 보기${ic('down', 15)}`}</button>` : ''}</div>
      <a class="stuck" href="#/stuck/${id}">결과가 이상하면 <b>막힐 때 한 줄</b>${ic('arrow', 14)}</a></div>
      <div class="bar"><button id="cp" class="btn${all ? ' y' : ' off'}" ${all ? '' : 'disabled'} onclick="KOK.copy('${id}')">${all ? ic('copy', 19) : ic('lock', 18)}<span>${left(it.fields.length - done)}</span></button></div>`;
    },
    done(id) {
      const it = byId(id); if (!it) return V.home();
      const fb = S.feedback[id];
      return `${top('복사 완료')}<div class="dn"><div class="kw">${kok(112, 'happy')}<span class="ok">${ic('check', 18, 2.8)}</span></div><h2>복사했어요</h2><p>AI 새 대화에 붙여 넣기만 하면 돼요</p></div>
      <ol class="st"><li><em>1</em><p><b>AI 새 대화 열기</b><small>${it.needs.map(esc).join(' · ')}</small></p></li><li><em>2</em><p><b>입력칸을 길게 눌러 붙여넣기</b><small>PC는 Ctrl + V</small></p></li><li><em>3</em><p><b>보내기</b><small>마음에 안 들면 ‘막힐 때 한 줄’을 덧붙여요</small></p></li></ol>
      <div class="go"><a href="https://chatgpt.com/" target="_blank" rel="noopener">ChatGPT 열기 ›</a><a href="https://claude.ai/new" target="_blank" rel="noopener">Claude 열기 ›</a></div>
      <div class="fb"><h4>결과 어땠어요?</h4><div>${[['good', '잘 됐어요'], ['fix', '조금 고쳤어요'], ['bad', '막혔어요']].map(([k, t]) => `<button class="${fb === k ? 'on' : ''}" onclick="KOK.fb('${id}','${k}')"${fb === k ? ' aria-pressed="true"' : ''}>${t}</button>`).join('')}</div></div>
      <details class="mine"><summary>복사한 지시문 다시 보기${ic('arrow', 16)}</summary><pre>${esc(fill(it, S.fills[id] || {}, false))}</pre></details>
      <div class="bar"><button class="btn wh" onclick="KOK.copy('${id}', true)">다시 복사</button><a class="btn wh" href="#/home">다른 지시문 보기</a></div>`;
    },
    stuck(id) {
      const it = byId(id); if (!it) return V.home();
      return `${top('막혔어요')}<div class="sk">${kok(62, 'dizzy')}<p><b>어디서 막혔나요?</b><small>맞는 한 줄을 복사해 이어서 보내 보세요</small></p></div>
      <div class="tp">${(it.tips || []).map(t => `<div class="tip"><p><b>${esc(t.when)}</b><span>${esc(t.add)}</span></p><button aria-label="이 한 줄 복사" onclick="KOK.copyText(${JSON.stringify(t.add).replace(/"/g, '&quot;')}, null, this)">${ic('copy', 15)}<span>복사</span></button></div>`).join('')}</div>
      <section class="rep" id="rep"><h4>그래도 안 되면 알려 주세요</h4><small class="rep-p">모아서 지시문을 고쳐요. 이름·연락처는 받지 않아요.</small>
        <b class="rq">어떤 일이 있었나요?</b><div class="chips rc">${REP_KIND.map(k => `<button class="chip" onclick="KOK.rpick(this,'kind')">${k}</button>`).join('')}</div>
        <b class="rq">어느 AI에서 썼나요?</b><div class="chips rc">${['ChatGPT', 'Claude', 'Gemini', '기타'].map(k => `<button class="chip" onclick="KOK.rpick(this,'ai')">${k}</button>`).join('')}</div>
        <b class="rq">자세히 <small>(선택)</small></b><textarea id="rtxt" rows="2" maxlength="1000" placeholder="예: 제목이 3개가 아니라 1개만 나와요"></textarea>
        <b class="rq">AI가 준 결과 붙여넣기 <small>(선택)</small></b><textarea id="rout" rows="2" maxlength="3000" placeholder="이상하게 나온 부분만 붙여 넣어도 돼요"></textarea>
        <p class="rep-dm">급하면 <a href="${C.insta}" target="_blank" rel="noopener">인스타 DM</a>으로도 물어볼 수 있어요.</p>
      </section>
      <div class="bar"><button class="btn wh" onclick="KOK.rsend('${id}', this)">고쳐 달라고 보내기</button></div>`;
    },
    box() {
      const mine = ITEMS.filter(x => S.opened[x.id] || S.fills[x.id]);
      return `${head('보관함')}${mine.length ? `<p class="cnt">쓴 지시문 <b>${mine.length}개</b></p>` : ''}
      <div class="fg">${mine.map(card).join('') || empty('wink', '보관함이 아직 비어 있어요', '빈칸을 채우거나 복사한 지시문이 여기 모여요.<br>다음에 와서 바로 다시 쓸 수 있어요.', `<a class="btn sm" href="#/home">먼저 써 볼 지시문 보기</a>`)}</div>
      <div class="note">${ic('lock', 15)}<span>지금은 이 기기에만 저장돼요. 로그인이 생기면 휴대폰·PC에서 같이 보여요.</span></div>${tabs('box')}`;
    },
    my() {
      return `${head('내 정보')}<div class="menu"><div class="acct"><span class="av">${ic('user', 24)}</span><div><b>로그인은 곧 열려요</b><small>카카오·Google로 시작할 수 있게 준비 중이에요</small></div></div>
      <a href="${C.insta}" target="_blank" rel="noopener">인스타 @kok_prompt ${ic('arrow', 16)}</a>
      <a href="#/info">이용 안내 · 환불 기준 ${ic('arrow', 16)}</a></div>${tabs('my')}`;
    },
    info() {
      return `${top('안내')}<div class="infos"><div class="sum"><h4>환불 기준 요약 (초안)</h4><p>· 무료 지시문은 결제가 없어요</p><p>· 유료 지시문은 열람 후 환불이 제한돼요</p><p>· 결과는 AI와 요금제에 따라 달라질 수 있어요</p></div>
      <a href="#/legal/terms">이용약관 ${ic('arrow', 16)}</a><a href="#/legal/privacy">개인정보처리방침 ${ic('arrow', 16)}</a><a href="#/legal/refund">환불 규정 ${ic('arrow', 16)}</a>
      <div class="sum"><h4>사업자 정보</h4>${KOK_LEGAL.biz()}</div></div>`;
    },
    legal(kind) {
      const p = KOK_LEGAL.pages[kind] || KOK_LEGAL.pages.terms;
      return `${top(p[0])}<div class="legal"><div class="lg-eff">시행일 ${KOK_BIZ.effective}</div>${p[1]()}<div class="sum">${KOK_LEGAL.biz()}</div></div>`;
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
      sheet(`<span class="sk-ic">${ic('bell', 28, 2)}</span><h3>유료 지시문은 곧 열려요</h3><p>지금은 무료 지시문 2개를 먼저 열어 두었어요.<br>열리면 인스타로 가장 먼저 알려 드릴게요.</p>
      <div class="plans" role="group" aria-label="열릴 가격"><div><small>한 건</small><b>${won(C.prices.single)}</b></div><div class="rec"><small>5개 묶음</small><b>${won(C.prices.bundle5)}</b><em>한 건 ${won(C.prices.bundle5 / 5)}</em></div><div><small>한 달 전부</small><b>${won(C.prices.month)}</b></div></div>
      <p class="pnote">가격은 열 때 다시 알려 드려요. 지금 결제되는 건 없어요.</p>
      <a class="btn" href="${C.insta}" target="_blank" rel="noopener">인스타 팔로우하고 소식 받기</a><button class="btn wh" onclick="KOK.close()">닫기</button>`);
    },
    close() {
      const s = document.querySelector('.sheet-bg'); if (!s || s.classList.contains('out')) return;
      document.body.classList.remove('lock'); s.classList.add('out'); setTimeout(() => s.remove(), 200);
    },
  };
  function fallback(t, ok) { const a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); ok(); } catch (e) { toast('길게 눌러 직접 복사해 주세요'); } a.remove(); }
  function toast(t) {
    document.querySelectorAll('.toast').forEach(x => x.remove());
    const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.innerHTML = `${ic('check', 16)}<span>${esc(t)}</span>`;
    if (document.querySelector('.bar,.tabs')) d.classList.add('up');
    document.body.appendChild(d); setTimeout(() => d.classList.add('out'), 1700); setTimeout(() => d.remove(), 1950);
  }
  function sheet(html) {
    document.querySelectorAll('.sheet-bg').forEach(x => x.remove());
    const d = document.createElement('div'); d.className = 'sheet-bg';
    d.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><span class="grab" aria-hidden="true"></span><button class="sx" onclick="KOK.close()" aria-label="닫기">${ic('close', 20)}</button>${html}</div>`;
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
  window.addEventListener('hashchange', () => { const s = document.querySelector('.sheet-bg'); s && s.remove(); document.body.classList.remove('lock'); document.querySelectorAll('.toast').forEach(x => { if (!/^#\/done\//.test(location.hash)) x.remove(); }); render(); window.scrollTo(0, 0); });
  render();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
})();
