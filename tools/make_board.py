# 합본 비교판: python -X utf8 tools/make_board.py  → ../board.png (2줄 × 4칸)
import os
from PIL import Image, ImageDraw, ImageFont
D=os.path.dirname(os.path.abspath(__file__)); S=os.path.join(D,'shots')
F=os.path.join(D,'..','css','Pretendard-Bold.otf')
f=ImageFont.truetype(F,20); fs=ImageFont.truetype(F,28)
items=[('M_home.png','1. 홈'),('M_find.png','2. 찾기'),('M_item_naver-blog.png','3. 상세 (블로그)'),('M_item_reels.png','4. 상세 (릴스)'),
('M_open_naver-blog.png','5. 빈칸 (3개 중 2개)'),('M_done_naver-blog.png','6. 복사 완료'),('M_box.png','7. 보관함 (쓴 것 있음)'),('M_box_empty.png','8. 보관함 (빈)')]
W=360; cols=4; pad=32; capH=44; top=80
ims=[(Image.open(os.path.join(S,n)).convert('RGB'),c) for n,c in items]
ims=[(im.resize((W,int(im.height*W/im.width)),Image.LANCZOS),c) for im,c in ims]
H=max(i.height for i,_ in ims)
B=Image.new('RGB',(pad+cols*(W+pad),top+2*(H+capH+pad)),'#E9EBEE'); d=ImageDraw.Draw(B)
d.text((pad,26),'콕 한 방 · 합본 — C의 안내·빈 화면 + B의 표지 그림·분류 글씨·시간 막대',font=fs,fill='#191F28')
for k,(im,c) in enumerate(ims):
    x=pad+(k%cols)*(W+pad); y=top+(k//cols)*(H+capH+pad)
    d.text((x,y+10),c,font=f,fill='#191F28')
    m=Image.new('L',im.size,0); ImageDraw.Draw(m).rounded_rectangle((0,0,im.width-1,im.height-1),22,fill=255)
    B.paste(im,(x,y+capH),m)
B.save(os.path.join(D,'..','..','board.png')); print(B.size)
