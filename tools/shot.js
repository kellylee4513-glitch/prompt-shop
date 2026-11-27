/* 화면 몇 개만 아이폰15 크기(393×852)로 찍기 (첫 화면만, 비교판용)
   사용: NODE_PATH=$(npm root -g) node tools/shot.js <접두어> [주소]  → tools/shots/<접두어>_<화면>.png
   합본: 홈·찾기·상세(블로그·릴스)·빈칸(2/3 채움)·복사 완료·보관함(쓴 것 있음)·보관함(빈) */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const tag = process.argv[2] || 'M', URL = process.argv[3] || 'http://localhost:8774/index.html';
const OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const exe = ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find(f => fs.existsSync(f));
  const b = await chromium.launch(exe ? { executablePath: exe } : {});
  const c = await b.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await c.newPage();
  const shot = async name => { await p.waitForTimeout(600); await p.screenshot({ path: path.join(OUT, `${tag}_${name}.png`) }); };
  const go = async r => { await p.goto(URL + '#/' + r); await p.waitForTimeout(250); };
  // 처음 상태 (저장 없음)
  await go('box'); await p.evaluate(() => localStorage.clear()); await p.reload(); await shot('box_empty');
  await go('home'); await shot('home');
  await go('find'); await shot('find');
  await go('item/naver-blog'); await shot('item_naver-blog');
  await go('item/reels'); await shot('item_reels');
  // 빈칸: 3개 중 2개 채움 (두 번째는 칩으로 고름)
  await go('open/naver-blog');
  await (await p.$$('.fld input'))[0].fill('직장인 시험 공부법');
  await p.click('#fld1 .pick button >> nth=1'); await p.waitForTimeout(300);
  await p.evaluate(() => window.scrollTo(0, 0)); await shot('open_naver-blog');
  await (await p.$$('.fld input'))[2].fill('친근하게');
  await p.click('#cp'); await p.waitForTimeout(2300);
  await p.evaluate(() => window.scrollTo(0, 0)); await shot('done_naver-blog');
  await go('box'); await shot('box');
  await b.close(); console.log('ok');
})();
