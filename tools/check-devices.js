/* 콕한방 기기별 화면 점검 (더오를패스 tools/check-devices.js 방식)
   사용: app 폴더에서 python -m http.server 8766 띄운 뒤
         NODE_PATH=$(npm root -g) node tools/check-devices.js [주소]
   검사: 가로 넘침(옆으로 넘기는 줄 .rl·.chips 안쪽은 제외 — 그 줄 자체는 검사), 스크립트 오류, 화면 이동(홈·찾기·상세·열림·복사·막힘·보관함·내 정보·안내), 무료 지시문 빈칸→복사 흐름
   화면은 tools/shots/ 에 저장 */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const URL = process.argv[2] || 'http://localhost:8766/index.html';
const DEV = [['폴드접힘', 344, 882], ['아이폰SE', 375, 667], ['갤럭시S', 360, 780], ['아이폰15', 393, 852], ['프로맥스', 430, 932], ['아이패드', 768, 1024], ['노트북', 1366, 768], ['PC', 1440, 900]];
const ROUTES = ['home', 'find', 'item/naver-blog', 'item/reels', 'open/naver-blog', 'stuck/naver-blog', 'box', 'my', 'info', 'legal/terms', 'legal/privacy', 'legal/refund'];
const OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const exe = ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find(f => fs.existsSync(f));
  const b = await chromium.launch(exe ? { executablePath: exe } : {});
  const fails = [];
  for (const [n, w, h] of DEV) {
    const mob = w < 900;
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: mob, hasTouch: mob, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
    const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    const bad = [];
    for (const r of ROUTES) {
      await p.goto(URL + '#/' + r); await p.waitForTimeout(350);
      const o = await p.evaluate(() => { const W = document.documentElement.clientWidth; const x = []; document.querySelectorAll('#app *').forEach(e => { const q = e.getBoundingClientRect(); if (q.width && q.right > W + 1 && getComputedStyle(e).position !== 'fixed' && !e.closest('.rl,.chips')) x.push(e.className || e.tagName); }); return { sw: document.documentElement.scrollWidth > W, x: [...new Set(x)].slice(0, 3), tabs: !!document.querySelector('.tabs') }; });
      if (o.sw || o.x.length) bad.push(r + ' 넘침:' + o.x.join(','));
      if (['home', 'find', 'box', 'my'].includes(r) && !o.tabs) bad.push(r + ' 아래 탭 없음');
      if (['home', 'item/naver-blog', 'open/naver-blog'].includes(r)) await p.screenshot({ path: path.join(OUT, `${n}_${r.replace('/', '_')}.png`) });
    }
    // 흐름: 빈칸 채우기 → 복사 → 완료 화면
    await p.goto(URL + '#/open/naver-blog'); await p.waitForTimeout(300);
    const inputs = await p.$$('.fld input');
    for (const [i, el] of inputs.entries()) { await el.fill(['직장인 시험 공부법', '30대 직장인', '친근하게'][i] || 'x'); }
    await p.waitForTimeout(200);
    if (await p.$eval('#cp', e => e.disabled)) bad.push('빈칸 다 채워도 복사 버튼이 안 켜짐');
    await p.click('#cp'); await p.waitForTimeout(500);
    if (!(await p.evaluate(() => location.hash.startsWith('#/done/')))) bad.push('복사 후 완료 화면으로 안 감');
    const why = [...bad, ...errs.map(e => '오류:' + e)];
    console.log(`${why.length ? '✗' : '✓'} ${n} ${w}x${h}${why.length ? ' → ' + why.join(' / ') : ''}`);
    if (why.length) fails.push(n);
    await c.close();
  }
  await b.close();
  console.log(fails.length ? `실패: ${fails.join(', ')}` : '모든 기기 통과');
  process.exit(fails.length ? 1 : 0);
})();
