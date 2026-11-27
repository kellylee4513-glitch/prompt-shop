// 콕한방 설정 — 이름·링크는 여기 한 곳에서만 바꿔요
window.KOK_CFG = {
  name: '콕 한 방',            // 가제. 확정되면 여기만 바꾸기
  tagline: 'AI한테 열 번 말해도 안 되던 걸, 빈칸 3개로 한 방에',
  insta: 'https://www.instagram.com/kok_prompt/',
  kakaoChannel: '',            // 카카오 채널 주소가 생기면 넣기
  payOn: false,                // 결제 붙기 전에는 false → 유료는 "곧 열려요"
  prices: { single: 990, bundle5: 3900, month: 4900 },
  // 막혔어요 제보 저장소 (Supabase 'kok-prompt'). 공개용 키라 앱에 있어도 됨 — 손님은 보내기만 가능, 읽기는 막혀 있음
  reportUrl: 'https://izdeearqrvbnctfjowtq.supabase.co/rest/v1/reports',
  reportKey: 'sb_publishable_eTbVZ1h6PGBm27BS8VEoqA_g8T3V4ki',
};
