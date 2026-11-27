// 콕한방 설정 — 이름·링크는 여기 한 곳에서만 바꿔요
window.KOK_CFG = {
  name: '콕 한 방',            // 가제. 확정되면 여기만 바꾸기
  tagline: 'AI한테 열 번 말해도 안 되던 걸, 빈칸 3개로 한 방에',
  insta: 'https://www.instagram.com/kok_prompt/',
  kakaoChannel: '',            // 카카오 채널 주소가 생기면 넣기
  payOn: false,               // false → 유료는 "곧 열려요"(결제 버튼 안 보임). true → 990원 결제 버튼. 시험할 때만 true로
  prices: { single: 990, bundle5: 3900, month: 4900 },
  ready: { single: true, bundle5: false, month: false },  // false = 화면에 "준비 중" (서버 kok-pay 가격표와 맞추기)
  // 토스페이먼츠 결제위젯 클라이언트 키. ★ 운영 전 실제 키(live_gck_...)로 교체 — 지금 값은 토스 공식 문서의 공개 '시험용' 키(청구 없음)
  tossClientKey: 'test_gck_docs_Ovk5rk1EwkEbP0W43n07xlzm',
  payUrl: 'https://izdeearqrvbnctfjowtq.supabase.co/functions/v1/kok-pay',  // 결제 확인 서버 (Supabase kok-prompt)
  // 막혔어요 제보 저장소 (Supabase 'kok-prompt'). 공개용 키라 앱에 있어도 됨 — 손님은 보내기만 가능, 읽기는 막혀 있음
  reportUrl: 'https://izdeearqrvbnctfjowtq.supabase.co/rest/v1/reports',
  reportKey: 'sb_publishable_eTbVZ1h6PGBm27BS8VEoqA_g8T3V4ki',
};
