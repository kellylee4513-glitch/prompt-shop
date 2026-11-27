/* 콕콕이 v14-A — 평면 2톤(셀 셰이딩) 판 (2026-11-27 앱 적용, 팔 가늘게)
 * 쓰는 법: kok(size, face, opt)
 *   size : 높이(px). 40 이하면 자동으로 "작은 판"(단순화)
 *   face : 'base' | 'wink' | 'happy' | 'dizzy' | 'poke' | 'focus' | 'wow'
 *   opt  : { dark:true (검은 배경), check:true (파란 체크 배지), mini:true (강제 단순화) }
 * 그라데이션·필터·외부 <defs> 없음 → index.html 의 g3/ga/ds 없어도 그려짐.
 * 빛은 왼쪽 위에서 한 방향. 선 굵기 3.4 하나로 통일.
 */
(function (root) {
  const K = '#1d1d1f';          // 눈·입·선
  const Y = '#FFD21F';          // 몸 (앱 --y)
  const S = '#F2A800';          // 그늘 (한 단계만)
  const H = '#FFF4BF';          // 빛 반사 (선명한 모양)
  const BLUE = '#1B64DA';       // 앱 --b
  const LW = 3.4;               // 표정 선 굵기
  const ln = (d, w = LW, c = K) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  const eye = (x, y = -1, rx = 5.2, ry = 7.2, hl = true) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${K}"/>` +
    (hl ? `<circle cx="${x - 1.6}" cy="${y - 3.2}" r="1.9" fill="#fff"/>` : '');
  // 소용돌이 눈: 반원을 키워 가며 이음
  const spiral = (c) => ln(`M${c} 0 a1.5 1.5 0 0 1 3 0 a3 3 0 0 1 -6 0 a4.5 4.5 0 0 1 9 0 a6 6 0 0 1 -12 0`, 2.8);
  const star = (x, y, r, c) => `<path d="M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z" fill="${c}"/>`;

  const FACE = {
    base: () => eye(-11) + eye(11) + ln('M-5 12 q5 4 10 0', 3),
    wink: () => eye(-11) + ln('M5 0 q6 -6.5 12 0') + ln('M-7 11 q7 7 14 0'),
    happy: () =>
      ln('M-17 1 q6 -9 12 0') + ln('M5 1 q6 -9 12 0') +
      `<path d="M-9 9 h18 q0 11 -9 11 q-9 0 -9 -11z" fill="${K}"/>` +
      `<ellipse cx="0" cy="17.2" rx="4.6" ry="2.4" fill="#FF7A2F"/>` +
      `<ellipse cx="-22" cy="10" rx="5" ry="3" fill="#FF9A2E" opacity=".45"/><ellipse cx="22" cy="10" rx="5" ry="3" fill="#FF9A2E" opacity=".45"/>`,
    dizzy: (o) =>
      spiral(-11) + spiral(11) + ln('M-9 15 q3 -3 6 0 q3 3 6 0 q3 -3 6 0', 2.8) +
      star(-24, -40, 4, o.dark ? Y : K) + star(-12, -47, 3, o.dark ? Y : K),
    poke: () =>
      eye(-10, 0, 5.2, 6.6) + eye(12, 0, 5.2, 6.6) +
      ln('M-17 -11 l11 3', 3) + ln('M19 -11 l-11 3', 3) + ln('M-4 13 q5 2.5 10 -1', 3),
    focus: () =>
      eye(-11) + eye(11) + ln('M-18 -11 l12 3.5', 3) + ln('M18 -11 l-12 3.5', 3) +
      `<rect x="-6" y="11" width="12" height="3.4" rx="1.7" fill="${K}"/>`,
    wow: () =>
      `<circle cx="-11" cy="-2" r="7.5" fill="#fff" stroke="${K}" stroke-width="2.6"/><circle cx="-11" cy="-1" r="3.4" fill="${K}"/>` +
      `<circle cx="11" cy="-2" r="7.5" fill="#fff" stroke="${K}" stroke-width="2.6"/><circle cx="11" cy="-1" r="3.4" fill="${K}"/>` +
      `<ellipse cx="0" cy="15" rx="4" ry="5" fill="${K}"/>`,
    // 작은 판 전용: 눈만 크게, 반사점 없음
    mini: () => eye(-12, 0, 6.6, 9, false) + eye(12, 0, 6.6, 9, false),
  };

  // 팔: 그늘 선을 아래로 1.6 비켜 먼저 깔고, 몸색 선을 위에
  const arm = (d, w, hx, hy, hr) =>
    `<path d="${d}" stroke="${S}" stroke-width="${w}" stroke-linecap="round" fill="none" transform="translate(0 1.6)"/>` +
    `<path d="${d}" stroke="${Y}" stroke-width="${w - 2.6}" stroke-linecap="round" fill="none"/>` +
    `<circle cx="${hx}" cy="${hy}" r="${hr}" fill="${S}"/><circle cx="${hx - 0.8}" cy="${hy - 0.9}" r="${hr - 1.4}" fill="${Y}"/>`;

  function kok(h, face = 'base', opt = {}) {
    const mini = opt.mini || h <= 40;
    const poke = face === 'poke';
    const ink = opt.dark ? Y : K;            // 반짝 선·물결 색
    const w = Math.round(h * 140 / 110);
    let s = '';
    // 바닥 그림자 (흐림 없이 납작한 타원)
    if (!mini) s += `<ellipse cx="55" cy="104" rx="27" ry="3.2" fill="${opt.dark ? '#000' : K}" opacity="${opt.dark ? '.55' : '.10'}"/>`;
    // 팔 + 반짝 선 / 콕 물결
    if (poke) {
      s += arm('M90 66 Q108 70 122 70', mini ? 12 : 9.5, 124, 70, mini ? 8 : 6.8);
      s +=
        ln('M134 61 a10 10 0 0 1 0 18', mini ? 5 : 3.2, ink) +
        ln('M131 64.5 a6 6 0 0 1 0 11', mini ? 5 : 3.2, ink);
    } else {
      s += mini
        ? ln('M129 27 l4 -6 M133 41 l7 -1', 5, ink)
        : ln('M128 28 l4.5 -5.5 M132 40 l7.5 -1 M126 52 l5.5 4', 3.4, ink);
      s += arm('M92 58 Q108 52 118 44', mini ? 12 : 9.5, 120, 42, mini ? 8 : 6.8);
    }
    // 몸: 그늘 원 위에 몸색 원을 왼쪽 위로 비켜 올림 → 오른쪽 아래 초승달 그늘
    s += `<circle cx="55" cy="56" r="42" fill="${S}"/>`;
    s += mini ? `<circle cx="52" cy="53" r="38.4" fill="${Y}"/>` : `<circle cx="53" cy="53.5" r="39" fill="${Y}"/>`;
    // 빛 반사: 흐리지 않은 또렷한 두 조각
    s += mini
      ? `<ellipse cx="33" cy="32" rx="7" ry="4.2" fill="${H}" transform="rotate(-35 33 32)"/>`
      : `<ellipse cx="34" cy="31" rx="8.5" ry="4.6" fill="${H}" transform="rotate(-35 34 31)"/><circle cx="25.5" cy="42" r="2.6" fill="${H}"/>`;
    // 얼굴
    s += `<g transform="translate(56 58)">${FACE[mini ? 'mini' : face](opt)}</g>`;
    // 체크 배지 (복사 완료)
    if (opt.check) s += `<circle cx="22" cy="88" r="14" fill="${BLUE}" stroke="${opt.dark ? '#111' : '#fff'}" stroke-width="3.5"/>` + ln('M15.5 88 l4.5 4.5 l8.5 -9', 3.6, '#fff');
    return `<svg class="kok" width="${w}" height="${h}" viewBox="0 0 140 110" aria-hidden="true">${s}</svg>`;
  }

  kok.FACE = Object.keys(FACE);
  root.kok = kok;
  if (typeof module !== 'undefined') module.exports = kok;
})(typeof window !== 'undefined' ? window : globalThis);
