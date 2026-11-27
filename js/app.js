// 콕한방 웹앱 초판 — 화면: 홈 · 찾기 · 상세 · 열림(빈칸) · 복사 완료 · 막혔어요 · 보관함 · 내 정보 · 안내
// v5 디자이너C 손질: 빈 화면·누름·전환·빈칸 상태·복사 완료·시트·토스트·탭 활성 상태 (구조·흐름은 그대로)
// v5 합본: + 디자이너B 표지 그림·분류 글씨·시간 막대, + 디자이너A 잠김 자물쇠·섹션 옆 작은 설명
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
  const kok = (h, face = 'base') => `<svg class="kok" width="${Math.round(h * 140 / 110)}" height="${h}" viewBox="0 0 140 110" aria-hidden="true"><path d="M128 28 l5 -6 M132 40 l8 -1 M126 52 l6 4" stroke="${K}" stroke-width="3" stroke-linecap="round"/><g filter="url(#ds)"><path d="M92 58 Q108 52 118 44" stroke="url(#ga)" stroke-width="11" stroke-linecap="round" fill="none"/><circle cx="120" cy="42" r="7.5" fill="url(#g3)"/><circle cx="55" cy="56" r="42" fill="url(#g3)"/></g><ellipse cx="39" cy="31" rx="12" ry="6.5" fill="#fff" opacity=".75" transform="rotate(-25 39 31)"/><g transform="translate(56 58)">${FACE[face]}</g></svg>`;

  // ---- 선 아이콘 (이모지 대신, 굵기 통일) ----
  const IC = {
    search: 'M11 4a7 7 0 105 12l4 4M11 4a7 7 0 010 14', check: 'M5 12.5l4.5 4.5L19 7.5', lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3',
    back: 'M15 5l-7 7 7 7', close: 'M6 6l12 12M18 6L6 18', copy: 'M9 9h10v11H9zM5 15V4h10', arrow: 'M9 5l7 7-7 7',
  };
  const ic = (n, s = 18) => `<svg class="ic" viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true"><path d="${IC[n]}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  // 결과물 "모양"을 보여 주는 표지 그림 (지어낸 결과가 아니라 어떤 형태의 결과물이 나오는지 안내)
  // 종류마다 색 하나: 바탕(bg) · 진한 글자색(ink) · 연한 면(soft)
  const TH = {
    blog: { bg: '#E6F4EA', ink: '#11683A', soft: '#C7E7D2', label: '블로그 글 한 편' },
    cards: { bg: '#FFF1D9', ink: '#9A5B00', soft: '#FFE1A8', label: '넘겨 보는 카드 7장' },
    reel: { bg: '#1E242E', ink: '#FFD21F', soft: '#343C48', label: '세로 영상 한 편', dark: 1 },
    sound: { bg: '#1E242E', ink: '#FFD21F', soft: '#343C48', label: '효과음 파일 묶음', dark: 1 },
    pdf: { bg: '#E7ECF5', ink: '#1F3F78', soft: '#C9D4E8', label: '디자인 입힌 PDF' },
    quiz: { bg: '#E7F0FD', ink: '#1B64DA', soft: '#C8DCFA', label: '문제·정답·해설 묶음' },
    doc: { bg: '#F2EEE6', ink: '#6B5A3A', soft: '#E2DACB', label: '문장만 바뀐 원고' },
    app: { bg: '#E1F1F2', ink: '#0E6F78', soft: '#BFE0E3', label: '순서표·점검표' },
    dm: { bg: '#FFF1D9', ink: '#9A5B00', soft: '#FFE1A8', label: '자동 답장 세팅' },
  };
  const thOf = it => TH[it.cover || it.kind] || TH.doc;
  const L = (x, y, w, c, h = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${c}"/>`;
  const ART = {
    blog: t => `<g filter="url(#sh)"><rect x="24" y="16" width="72" height="90" rx="7" fill="#fff"/></g>${L(32, 26, 46, '#191F28', 6)}${L(32, 36, 28, t.ink, 3.5)}<rect x="32" y="46" width="56" height="22" rx="4" fill="${t.soft}"/><path d="M38 64l8-8 6 5 7-7 9 10z" fill="${t.ink}" opacity=".35"/>${L(32, 74, 56, '#DDE2E7', 3.5)}${L(32, 81, 50, '#DDE2E7', 3.5)}${L(32, 88, 36, '#DDE2E7', 3.5)}<rect x="32" y="95" width="14" height="6" rx="3" fill="${t.soft}"/><rect x="49" y="95" width="18" height="6" rx="3" fill="${t.soft}"/><g filter="url(#sh)"><circle cx="94" cy="28" r="12" fill="#191F28"/></g><circle cx="92.5" cy="26.5" r="5" fill="none" stroke="#FFD21F" stroke-width="2.4"/><path d="M96.5 30.5l4 4" stroke="#FFD21F" stroke-width="2.6" stroke-linecap="round"/>`,
    cards: t => `<g filter="url(#sh)" transform="rotate(12 76 58)"><rect x="50" y="26" width="52" height="52" rx="7" fill="#fff"/></g>${L(58, 36, 30, t.soft, 6)}${L(58, 46, 22, t.soft, 6)}<g filter="url(#sh)" transform="rotate(4 66 60)"><rect x="40" y="30" width="54" height="54" rx="7" fill="#fff"/></g><g filter="url(#sh)" transform="rotate(-6 50 62)"><rect x="20" y="32" width="60" height="60" rx="8" fill="#FFD21F"/></g><g transform="rotate(-6 50 62)">${L(28, 44, 40, '#191F28', 7)}${L(28, 55, 28, '#191F28', 7)}${L(28, 70, 38, '#191F28', 3)}${L(28, 76, 30, '#191F28', 3)}<text x="72" y="88" font-size="7" font-weight="800" text-anchor="end" fill="#191F28" font-family="Pre,sans-serif">1/7</text></g><g fill="${t.ink}">${[0, 1, 2, 3, 4, 5, 6].map(i => `<circle cx="${45 + i * 5}" cy="106" r="${i ? 1.6 : 2.2}" opacity="${i ? .35 : 1}"/>`).join('')}</g>`,
    reel: t => `<g filter="url(#sh)"><rect x="40" y="10" width="40" height="100" rx="8" fill="#0F1318"/></g><rect x="43" y="13" width="34" height="94" rx="5.5" fill="#2B323D"/><circle cx="60" cy="47" r="10" fill="#FFD21F"/><path d="M57 42v10l8.5-5z" fill="#191F28"/>${L(47, 66, 26, '#fff', 4)}${L(50, 73, 14, '#FFD21F', 4)}${L(64.5, 73, 6, '#fff', 4)}<rect x="47" y="98" width="26" height="2.5" rx="1.2" fill="#4A5361"/><rect x="47" y="98" width="11" height="2.5" rx="1.2" fill="#FFD21F"/><g stroke="#FFD21F" stroke-width="2.6" stroke-linecap="round" opacity=".9"><path d="M22 54v12M28 48v24M34 56v8"/><path d="M86 56v8M92 50v20M98 55v10"/></g>`,
    sound: t => `<g filter="url(#sh)"><rect x="18" y="34" width="84" height="52" rx="9" fill="#2B323D"/></g><g stroke="#FFD21F" stroke-width="3" stroke-linecap="round">${[10, 20, 14, 28, 18, 32, 12, 24, 16, 8, 22, 12].map((h, i) => `<path d="M${28 + i * 6} ${60 - h / 2}v${h}"/>`).join('')}</g><g filter="url(#sh)"><rect x="66" y="78" width="38" height="16" rx="8" fill="#FFD21F"/></g><text x="85" y="89" font-size="8" font-weight="800" text-anchor="middle" fill="#191F28" font-family="Pre,sans-serif">.wav</text>`,
    pdf: t => `<rect x="38" y="14" width="62" height="84" rx="5" fill="#fff" opacity=".7"/><g filter="url(#sh)"><path d="M24 22h52l12 12v72a4 4 0 01-4 4H24a4 4 0 01-4-4V26a4 4 0 014-4z" fill="#fff"/></g><path d="M76 22v8a4 4 0 004 4h8z" fill="${t.soft}"/><path d="M20 26a4 4 0 014-4h46v28H20z" fill="${t.ink}"/>${L(27, 31, 34, '#fff', 5)}${L(27, 40, 18, '#FFD21F', 4)}${L(27, 58, 52, '#DDE2E7', 3.5)}${L(27, 65, 44, '#DDE2E7', 3.5)}<rect x="27" y="73" width="54" height="22" rx="3" fill="none" stroke="${t.soft}" stroke-width="1.5"/><path d="M27 80.5h54M27 87.5h54M45 73v22M63 73v22" stroke="${t.soft}" stroke-width="1.2"/>`,
    quiz: t => `<g filter="url(#sh)"><rect x="20" y="14" width="80" height="92" rx="8" fill="#fff"/></g><rect x="28" y="22" width="16" height="12" rx="4" fill="${t.ink}"/><text x="36" y="31" font-size="8" font-weight="800" text-anchor="middle" fill="#fff" font-family="Pre,sans-serif">Q</text>${L(48, 24, 42, '#191F28', 4)}${L(48, 31, 30, '#DDE2E7', 3.5)}${[0, 1, 2, 3].map(i => { const y = 44 + i * 14, on = i === 2; return `${on ? `<rect x="26" y="${y - 4}" width="68" height="12" rx="4" fill="#FFF4C2"/>` : ''}<circle cx="34" cy="${y + 2}" r="3.6" fill="${on ? t.ink : '#fff'}" stroke="${on ? t.ink : '#C9CDD2'}" stroke-width="1.5"/>${on ? `<path d="M32.3 ${y + 2}l1.3 1.3 2.4-2.6" stroke="#fff" stroke-width="1.3" fill="none" stroke-linecap="round"/>` : ''}${L(42, y, on ? 40 : 34 - i * 3, on ? '#191F28' : '#DDE2E7', 3.5)}`; }).join('')}<g filter="url(#sh)"><circle cx="96" cy="98" r="11" fill="${t.ink}"/></g><path d="M91 98l3.4 3.4 6.4-7" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    doc: t => `<g filter="url(#sh)"><rect x="12" y="24" width="44" height="66" rx="5" fill="#fff"/></g>${[34, 42, 50, 58, 66, 74].map((y, i) => L(19, y, [30, 26, 30, 22, 28, 18][i], '#DDE2E7', 3.5)).join('')}<path d="M18 52h33" stroke="#8B95A1" stroke-width="1.4"/><g filter="url(#sh)"><rect x="64" y="24" width="44" height="66" rx="5" fill="#fff"/></g>${[34, 42, 50, 58, 66, 74].map((y, i) => L(71, y, [30, 26, 30, 22, 28, 18][i], i === 2 ? '#191F28' : '#DDE2E7', 3.5)).join('')}<rect x="70" y="47.5" width="33" height="8.5" rx="2" fill="#FFD21F" opacity=".55"/>${L(71, 50, 30, '#191F28', 3.5)}<circle cx="60" cy="57" r="7" fill="#191F28"/><path d="M57 57h5.5M60.5 54.2l2.8 2.8-2.8 2.8" stroke="#FFD21F" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    app: t => `<g filter="url(#sh)"><rect x="12" y="20" width="78" height="58" rx="6" fill="#fff"/></g><path d="M12 26a6 6 0 016-6h66a6 6 0 016 6v4H12z" fill="${t.soft}"/><circle cx="18" cy="25" r="1.6" fill="${t.ink}"/><circle cx="23" cy="25" r="1.6" fill="${t.ink}" opacity=".5"/>${L(20, 38, 36, '#191F28', 5)}${L(20, 48, 56, '#DDE2E7', 3.5)}${L(20, 55, 48, '#DDE2E7', 3.5)}<rect x="20" y="63" width="22" height="7" rx="3.5" fill="#FFD21F"/><g filter="url(#sh)"><rect x="74" y="42" width="34" height="62" rx="7" fill="#191F28"/></g><rect x="77" y="47" width="28" height="52" rx="4" fill="#fff"/>${L(81, 54, 18, '#191F28', 3.5)}${L(81, 61, 20, '#DDE2E7', 3)}${L(81, 66, 14, '#DDE2E7', 3)}<circle cx="91" cy="84" r="7" fill="${t.ink}"/><path d="M87.8 84l2.2 2.2 4-4.4" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    dm: t => `<g filter="url(#sh)"><rect x="14" y="20" width="62" height="26" rx="12" fill="#fff"/></g>${L(24, 28, 34, '#191F28', 4)}${L(24, 36, 22, '#DDE2E7', 3.5)}<path d="M22 44l-4 8 10-5z" fill="#fff"/><g filter="url(#sh)"><rect x="40" y="56" width="66" height="34" rx="12" fill="#FFD21F"/></g>${L(50, 64, 42, '#191F28', 4)}${L(50, 72, 32, '#191F28', 3.5)}${L(50, 79, 20, '#191F28', 3.5)}<path d="M98 88l6 8-12-4z" fill="#FFD21F"/><g filter="url(#sh)"><circle cx="30" cy="80" r="11" fill="${t.ink}"/></g><path d="M25 80.5c0-3 2.4-5 5-5s5 2 5 5-2.3 5-5 5h-4l1.4-1.6" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  };
  const art = (it, size) => { const t = thOf(it), k = it.cover || it.kind; return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" aria-hidden="true">${(ART[k] || ART.doc)(t)}</svg>`; };
  // 작은 표지: 구석에 '예시' 표시 (실제 결과가 아니라 결과물 모양 안내). 큰 표지: '결과물 모양 · …' 안내 + 콕콕이
  const thumb = (it, big) => {
    const t = thOf(it);
    if (!big) return `<div class="th${t.dark ? ' dk' : ''}" style="background:${t.bg}">${art(it, 72)}<span class="ex">예시</span></div>`;
    return `<div class="th big${t.dark ? ' dk' : ''}" style="background:${t.bg}"><span class="thc" style="color:${t.ink}">${esc(it.cat)}</span>${art(it, 168)}<span class="thl">결과물 모양 · ${t.label}</span><span class="thk">${kok(40, 'wink')}</span></div>`;
  };
  const catColor = it => { const k = thOf(it).ink; return k === '#FFD21F' ? '#4E5968' : k; };
  const tm = it => `<span class="tm"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="8" r="6.3" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 4.6V8l2.4 1.6" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>${esc(it.before)} → <b>${esc(it.after)}</b></span>`;
  const mins = s => { const m = { '반나절': 240, '하루': 480, '이틀': 960, '일주일': 2400 }[s]; if (m) return m; let n = 0; s.replace(/(\d+)\s*시간/, (a, h) => { n += h * 60; return a; }).replace(/(\d+)\s*분/, (a, x) => { n += +x; return a; }); return n || 60; };

  // ---- 공통 ----
  const TABS = [['home', '홈', 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z'], ['find', '찾기', 'M11 4a7 7 0 105 12l4 4M11 4a7 7 0 010 14'], ['box', '보관함', 'M4 7h16v13H4zM4 7l2-3h12l2 3M9 11h6'], ['my', '내 정보', 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-4 4-6 8-6s7 2 8 6']];
  const tabs = cur => `<nav class="tabs">${TABS.map(([k, t, d]) => { const on = cur === k; return `<a href="#/${k}" class="${on ? 'on' : ''}"${on ? ' aria-current="page"' : ''}><span class="tic"><svg viewBox="0 0 24 24" width="22" height="22"><path d="${d}" fill="${on ? 'currentColor' : 'none'}" fill-opacity=".14" stroke="currentColor" stroke-width="${on ? 2.3 : 2}" stroke-linecap="round" stroke-linejoin="round"/></svg></span>${t}</a>`; }).join('')}</nav>`;
  const top = (title, back = true) => `<header class="top">${back ? `<button class="back" onclick="KOK.back()" aria-label="뒤로">${ic('back', 24)}</button>` : ''}<h1>${title}</h1></header>`;
  const card = it => `<a class="item" href="#/item/${it.id}">${thumb(it)}<div class="it"><span class="cat" style="color:${catColor(it)}">${esc(it.cat)}</span><div class="tt">${esc(it.title)}</div><div class="mt">${tm(it)}${S.opened[it.id] ? `<span class="tag ok">${ic('check', 12)}열림</span>` : it.free ? '<span class="tag fr">바로 쓰기</span>' : `<span class="pr">${won(C.prices.single)}</span>`}</div></div></a>`;
  const fill = (it, vals, mark) => it.body.replace(/\{\{(.+?)\}\}/g, (m, k) => { const v = (vals[k] || '').trim(); return mark ? (v ? `<mark>${esc(v)}</mark>` : `<span class="blank">${esc(k)}</span>`) : (v || `(${k})`); });
  // 빈 화면: 콕콕이 표정 + 무슨 일인지 + 다음 행동
  const empty = (face, title, text, actions) => `<div class="empty">${kok(76, face)}<b class="et">${title}</b><p>${text}</p>${actions ? `<div class="ea">${actions}</div>` : ''}</div>`;
  const left = n => n ? `빈칸 ${n}개만 더 채우면 복사할 수 있어요` : '지시문 복사';

  const REP_KIND = ['결과가 엉뚱해요', '빈칸이 헷갈려요', 'AI가 거절해요', '너무 짧거나 길어요', '복사가 안 돼요', '기타'];
  // ---- 화면들 ----
  const V = {
    home() {
      const free = ITEMS.filter(x => x.free), paid = ITEMS.filter(x => !x.free);
      return `<header class="top home"><div class="logo">${kok(30)}<b>${esc(C.name)}</b></div></header>
      <section class="hero"><div class="hx"><h2>오늘 뭘 <em class="numup">10분</em> 만에<br>끝내 볼까요?</h2>${kok(80, 'wink')}</div><p>직접 돌려 보고 고친 AI 지시문만 모았어요.<br>빈칸만 채우면 바로 써요.</p>
      <ol class="how"><li><b>1</b>고르기</li><li><b>2</b>빈칸 채우기</li><li><b>3</b>복사해서 붙이기</li></ol></section>
      <a class="search" href="#/find">${ic('search', 19)}<span>예: 블로그, 릴스, 문제 만들기</span></a>
      <div class="sech"><h3 class="sec">먼저 써 보세요<small>${free.length}개</small></h3></div><div class="list">${free.map(card).join('')}</div>
      <div class="sech"><h3 class="sec">곧 열리는 지시문<small>한 건 ${won(C.prices.single)}</small></h3><a href="#/find">전체 보기${ic('arrow', 14)}</a></div><div class="list">${paid.slice(0, 4).map(card).join('')}</div>
      <a class="more" href="#/find">전체 ${ITEMS.length}개 보기${ic('arrow', 15)}</a>
      <footer class="foot-biz"><a href="#/legal/terms">이용약관</a> · <a href="#/legal/privacy"><b>개인정보처리방침</b></a> · <a href="#/legal/refund">환불 규정</a>${window.KOK_LEGAL ? KOK_LEGAL.biz() : ''}</footer>${tabs('home')}`;
    },
    find(q = '') {
      const cats = ['전체', ...new Set(ITEMS.map(x => x.cat))], cat = V._cat || '전체';
      const list = ITEMS.filter(x => (cat === '전체' || x.cat === cat) && (!q || (x.title + x.cat).includes(q)));
      return `${top('찾기', false)}<div class="sbox">${ic('search', 19)}<input id="q" value="${esc(q)}" placeholder="어떤 작업에서 막혔나요?" oninput="KOK.search(this.value)" aria-label="검색" enterkeyhint="search" autocomplete="off">${q ? `<button class="clr" onclick="KOK.clear()" aria-label="검색어 지우기">${ic('close', 15)}</button>` : ''}</div>
      <div class="chips">${cats.map(c => `<button class="chip${c === cat ? ' on' : ''}" onclick="KOK.cat('${c}')">${c}</button>`).join('')}</div>
      <p class="cnt">${q ? `‘${esc(q)}’ 찾은 결과 ` : cat !== '전체' ? esc(cat) + ' ' : '전체 '}<b>${list.length}개</b></p>
      <div class="list">${list.map(card).join('') || empty('dizzy', q ? `‘${esc(q)}’에 맞는 지시문이 아직 없어요` : '이 분류는 아직 비어 있어요', '다른 낱말로 찾아보거나, 필요한 작업을 알려 주세요.<br>요청이 많은 것부터 만들어요.', `<button class="btn sm ghost" onclick="KOK.clear()">처음부터 다시 찾기</button><a class="btn sm" href="${C.insta}" target="_blank" rel="noopener">인스타 DM으로 요청</a>`)}</div>${tabs('find')}`;
    },
    item(id) {
      const it = byId(id); if (!it) return V.home();
      const open = it.free || S.opened[id];
      return `${top('')}<div class="detail">${thumb(it, true)}
      <div class="chk${it.checked ? '' : ' wait'}">${it.checked ? `${ic('check', 14)}${esc(it.checked)} 직접 돌려 보고 점검 · ${it.ver}판` : '점검 날짜는 운영자가 직접 돌려 본 뒤 표시돼요'}</div>
      <h2>${esc(it.title)}</h2>
      <div class="tbox"><small>걸리는 시간</small><p class="big"><s>${esc(it.before)}</s><span>${ic('arrow', 18)}</span><b class="numup">${esc(it.after)}</b></p>
        <div class="tr"><span>혼자 할 때</span><i><u style="width:100%"></u></i><em>${esc(it.before)}</em></div>
        <div class="tr on"><span>이 지시문으로</span><i><u style="width:${Math.max(4, Math.round(mins(it.after) / mins(it.before) * 100))}%"></u></i><em>${esc(it.after)}</em></div></div>
      <p class="res">${esc(it.result)}</p>
      <div class="cmp"><h4>똑같이 시켜 봤어요</h4><div class="cmp2">
        <div class="cw"><small>그냥 시켰을 때</small><p class="q">"${esc(it.naive || it.title + ' 해 줘')}"</p><div class="cap">${it.shotBefore ? `<img src="${esc(it.shotBefore)}" alt="그냥 시킨 결과">` : '결과 캡처 자리'}</div></div>
        <div class="cw on"><small>이 지시문으로</small><p class="q">빈칸 ${it.fields.length}개 채워서</p><div class="cap">${it.shotAfter ? `<img src="${esc(it.shotAfter)}" alt="지시문 결과">` : '결과 캡처 자리'}</div></div></div></div>
      ${it.log && it.log.length ? `<div class="log"><h4>고친 기록</h4>${it.log.map(l => `<p><b>${esc(l[0])}</b>${esc(l[1])}</p>`).join('')}</div>` : ''}
      <div class="needs"><span>필요한 것</span>${it.needs.map(n => `<em>${esc(n)}</em>`).join('')}</div>
      <div class="gets"><h4>${it.free ? '바로 받는 것' : won(C.prices.single) + '에 받는 것'}</h4>${(it.gets || ['빈칸 ' + it.fields.length + '개만 채우면 되는 완성 지시문', '막힐 때 덧붙일 한 줄', '고친 판이 나오면 다시 받기']).map(g => `<p>${ic('check', 16)}${esc(g)}</p>`).join('')}</div>
      ${it.body ? `<div class="pv"><h4>지시문 미리보기</h4><pre>${fill({ body: it.body.split('\n').slice(0, 3).join('\n') }, {}, true)}</pre>${open ? '' : `<div class="fog">${ic('lock', 16)}열면 전체가 보여요</div>`}</div>` : `<div class="pv"><h4>지시문 미리보기</h4><div class="fog solid">${ic('lock', 16)}빈칸 ${it.fields.length}개(${it.fields.map(f => esc(f.key)).join('·')})를 채우는 지시문이에요</div></div>`}
      <p class="fine">AI·요금제에 따라 결과가 다를 수 있어요${it.free ? '' : ' · 열람 후에는 환불이 제한돼요'}</p></div>
      <div class="bar">${open ? `<a class="btn" href="#/open/${id}">빈칸 채우고 쓰기</a>` : `<div class="price"><b>${won(C.prices.single)}</b><small>5개 묶음이면 한 건 ${won(C.prices.bundle5 / 5)}</small></div><button class="btn" onclick="KOK.buy('${id}')">지시문 열기</button>`}</div>`;
    },
    open(id) {
      const it = byId(id); if (!it || !(it.free || S.opened[id])) return V.item(id);
      const vals = S.fills[id] || {}, done = it.fields.filter(f => (vals[f.key] || '').trim()).length, all = done === it.fields.length;
      return `${top(esc(it.title))}<div class="opn"><div class="prog${all ? ' all' : ''}" id="prog"><span class="pk" id="pgk">${kok(34, all ? 'happy' : 'focus')}</span><div class="pgw"><span id="pgt">${all ? '다 채웠어요' : `빈칸 ${done} / ${it.fields.length}`}</span><i>${it.fields.map((f, i) => `<b class="${i < done ? 'on' : ''}"></b>`).join('')}</i></div></div>
      ${it.fields.map((f, i) => { const ok = (vals[f.key] || '').trim(), picked = !!(f.chips && f.chips.includes(vals[f.key])); return `<label class="fld${ok ? ' ok' : ''}" id="fld${i}"><span class="fh"><em class="fn">${ok ? ic('check', 14) : i + 1}</em>${esc(f.label || f.key)}</span>${f.chips && f.chips.length ? `<div class="pick">${f.chips.map(c => `<button type="button" class="${vals[f.key] === c ? 'on' : ''}" onclick="KOK.set('${id}','${f.key}',this.textContent)">${esc(c)}</button>`).join('')}</div>` : ''}<input value="${esc(picked ? '' : vals[f.key] || '')}" placeholder="${esc(picked ? '다른 말로 쓰려면 여기에 직접 써요' : f.ph || (f.chips && f.chips.length ? '위에서 고르거나 직접 써도 돼요' : ''))}" oninput="KOK.set('${id}','${f.key}',this.value,true)" enterkeyhint="next"></label>`; }).join('')}
      <div class="done"><h4>완성된 지시문 <small>노란 칸이 채운 곳</small></h4><pre id="pv">${fill(it, vals, true)}</pre></div>
      <a class="stuck" href="#/stuck/${id}">${kok(28, 'dizzy')}<span>결과가 이상하면 <b>막힐 때 한 줄</b></span>${ic('arrow', 16)}</a></div>
      <div class="bar"><button id="cp" class="btn${all ? '' : ' off'}" ${all ? '' : 'disabled'} onclick="KOK.copy('${id}')">${all ? ic('copy', 19) : ic('lock', 18)}<span>${left(it.fields.length - done)}</span></button></div>`;
    },
    done(id) {
      const it = byId(id); if (!it) return V.home();
      const fb = S.feedback[id];
      return `${top('복사 완료')}<div class="center pop"><div class="kw">${kok(100, 'happy')}<span class="okb">${ic('check', 18)}</span></div><h2>복사했어요</h2><p>AI 새 대화에 붙여 넣기만 하면 돼요</p></div>
      <ol class="steps"><li><b>1</b>${esc(it.needs[0])} 새 대화 열기</li><li><b>2</b>붙여 넣고 보내기</li><li><b>3</b>마음에 안 들면 "막힐 때 한 줄" 덧붙이기</li></ol>
      <details class="mine"><summary>복사한 지시문 다시 보기${ic('arrow', 16)}</summary><pre>${esc(fill(it, S.fills[id] || {}, false))}</pre><button class="btn sm ghost" onclick="KOK.copy('${id}', true)">${ic('copy', 16)}다시 복사</button></details>
      <div class="fb"><h4>결과 어땠어요?</h4><div>${[['good', 'happy', '잘 됐어요'], ['fix', 'base', '조금 고쳤어요'], ['bad', 'dizzy', '막혔어요']].map(([k, f, t]) => `<button class="${fb === k ? 'on' : ''}" onclick="KOK.fb('${id}','${k}')"${fb === k ? ' aria-pressed="true"' : ''}>${kok(32, f)}${t}</button>`).join('')}</div></div>
      <h3 class="sec">이것도 같이 써 보세요</h3><div class="list">${ITEMS.filter(x => x.id !== id).slice(0, 2).map(card).join('')}</div>
      <div class="bar"><a class="btn ghost" href="#/home">다른 지시문 보기</a></div>`;
    },
    stuck(id) {
      const it = byId(id); if (!it) return V.home();
      return `${top('막혔어요')}<div class="center sm">${kok(70, 'dizzy')}<h2>어디서 막혔나요?</h2><p>골라서 이어서 보내면 돼요</p></div>
      <div class="tips">${(it.tips || []).map((t, i) => `<div class="tip"><b>${esc(t.when)}</b><p>${esc(t.add)}</p><button onclick="KOK.copyText(${JSON.stringify(t.add).replace(/"/g, '&quot;')}, null, this)">${ic('copy', 15)}<span>이 한 줄 복사</span></button></div>`).join('')}</div>
      <section class="rep" id="rep"><h3 class="sec">그래도 안 되면 알려 주세요</h3><p class="rep-p">보내 주신 내용을 모아서 지시문을 고쳐요. 이름·연락처는 받지 않아요.</p>
        <b class="rq">어떤 일이 있었나요?</b><div class="chips rc">${REP_KIND.map(k => `<button class="chip" onclick="KOK.rpick(this,'kind')">${k}</button>`).join('')}</div>
        <b class="rq">어느 AI에서 썼나요?</b><div class="chips rc">${['ChatGPT', 'Claude', 'Gemini', '기타'].map(k => `<button class="chip" onclick="KOK.rpick(this,'ai')">${k}</button>`).join('')}</div>
        <b class="rq">자세히 <small>(선택)</small></b><textarea id="rtxt" rows="3" maxlength="1000" placeholder="예: 제목이 3개가 아니라 1개만 나와요"></textarea>
        <b class="rq">AI가 준 결과 붙여넣기 <small>(선택)</small></b><textarea id="rout" rows="3" maxlength="3000" placeholder="이상하게 나온 부분만 붙여 넣어도 돼요"></textarea>
        <p class="rep-dm">급하면 <a href="${C.insta}" target="_blank" rel="noopener">인스타 DM</a>으로도 물어볼 수 있어요.</p>
      </section>
      <div class="bar"><button class="btn" onclick="KOK.rsend('${id}', this)">고쳐 달라고 보내기</button></div>`;
    },
    box() {
      const mine = ITEMS.filter(x => S.opened[x.id] || S.fills[x.id]);
      return `${top('보관함', false)}${mine.length ? `<p class="cnt">쓴 지시문 <b>${mine.length}개</b></p>` : ''}
      <div class="list">${mine.map(card).join('') || empty('wink', '보관함이 아직 비어 있어요', '빈칸을 채우거나 복사한 지시문이 여기 모여요.<br>다음에 와서 바로 다시 쓸 수 있어요.', `<a class="btn sm" href="#/home">먼저 써 볼 지시문 보기</a>`)}</div>
      <div class="note">${ic('lock', 15)}<span>지금은 이 기기에만 저장돼요. 로그인이 생기면 휴대폰·PC에서 같이 보여요.</span></div>${tabs('box')}`;
    },
    my() {
      return `${top('내 정보', false)}<div class="menu"><div class="acct">${kok(44)}<div><b>로그인은 곧 열려요</b><small>카카오·Google로 시작할 수 있게 준비 중이에요</small></div></div>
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
        document.getElementById('rep').innerHTML = `<div class="rep-ok">${kok(56, 'wink')}<h3>받았어요, 고마워요!</h3><p>모아서 지시문을 고칠게요.<br>고치면 상세 화면 ‘고친 기록’에 남겨요.</p></div>`;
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
      document.getElementById('pgt').textContent = all ? '다 채웠어요' : `빈칸 ${n} / ${it.fields.length}`;
      document.querySelectorAll('#prog i b').forEach((b, i) => b.classList.toggle('on', i < n));
      const pr = document.getElementById('prog'), was = pr.classList.contains('all'); pr.classList.toggle('all', all);
      if (was !== all) document.getElementById('pgk').innerHTML = kok(34, all ? 'happy' : 'focus');
      it.fields.forEach((f, i) => { const el = document.getElementById('fld' + i), ok = !!(vals[f.key] || '').trim(); if (el.classList.contains('ok') !== ok) { el.classList.toggle('ok', ok); el.querySelector('.fn').innerHTML = ok ? ic('check', 14) : i + 1; } });
      const b = document.getElementById('cp'), wasOff = b.disabled; b.disabled = !all; b.classList.toggle('off', !all);
      b.innerHTML = (all ? ic('copy', 19) : ic('lock', 18)) + `<span>${left(it.fields.length - n)}</span>`;
      if (wasOff && all) { b.classList.remove('ready'); void b.offsetWidth; b.classList.add('ready'); }
    },
    copy(id, again) { const it = byId(id); KOK.copyText(fill(it, S.fills[id] || {}, false), () => { S.opened[id] = S.opened[id] || Date.now(); save(); if (!again) location.hash = '#/done/' + id; }, null, again ? '다시 복사했어요' : '지시문을 복사했어요'); },
    copyText(t, then, btn, msg) {
      const ok = () => {
        toast(msg || '복사했어요');
        if (btn) { btn.classList.add('copied'); btn.querySelector('span').textContent = '복사했어요'; setTimeout(() => { btn.classList.remove('copied'); btn.querySelector('span').textContent = '이 한 줄 복사'; }, 1600); }
        then && then();
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(ok, () => fallback(t, ok)); else fallback(t, ok);
    },
    fb(id, k) { S.feedback[id] = k; save(); if (k === 'bad') location.hash = '#/stuck/' + id; else { toast('알려 주셔서 고마워요'); const y = scrollY; render(false); scrollTo(0, y); } },
    buy(id) {
      sheet(`<div class="sk">${kok(64, 'wow')}</div><h3>유료 지시문은 곧 열려요</h3><p>지금은 무료 지시문 2개를 먼저 열어 두었어요.<br>열리면 인스타로 가장 먼저 알려 드릴게요.</p>
      <div class="plans" role="group" aria-label="열릴 가격"><div><small>한 건</small><b>${won(C.prices.single)}</b></div><div class="rec"><small>5개 묶음</small><b>${won(C.prices.bundle5)}</b><em>한 건 ${won(C.prices.bundle5 / 5)}</em></div><div><small>한 달 전부</small><b>${won(C.prices.month)}</b></div></div>
      <p class="pnote">가격은 열 때 다시 알려 드려요. 지금 결제되는 건 없어요.</p>
      <a class="btn" href="${C.insta}" target="_blank" rel="noopener">인스타 팔로우하고 소식 받기</a><button class="btn ghost" onclick="KOK.close()">닫기</button>`);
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
  const onScroll = () => { const t = document.querySelector('.top'); t && t.classList.toggle('sc', scrollY > 4); };
  window.addEventListener('scroll', onScroll, { passive: true });

  function render(anim = true) {
    const [, r, id] = (location.hash || '#/home').split('/');
    const f = V[r] || V.home;
    paint(r === 'find' ? V.find('') : f(id), anim);
    document.title = (r === 'item' && byId(id) ? byId(id).title + ' · ' : '') + C.name;
    onScroll();
    if (anim) countUp();
  }
  // 숫자가 0에서 올라가는 강조 (아정당 방식)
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
