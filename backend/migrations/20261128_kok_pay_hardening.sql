-- 2026-11-28 결제 보안 보강 (Supabase kok-prompt 에 apply_migration 으로 적용함: kok_pay_hardening, kok_hit_fix_var)
-- 호출 횟수 기록 (키는 IP·이메일의 해시값만 저장, 1시간 지나면 정리)
create table if not exists public.pay_hits (
  id bigint generated always as identity primary key,
  k text not null,
  at timestamptz not null default now()
);
create index if not exists pay_hits_k_at on public.pay_hits (k, at);
alter table public.pay_hits enable row level security;

-- 지시문 제목 (토스 주문명 "콕 한 방 · 제목" 에 씀)
alter table public.prompts_paid add column if not exists title text;
update public.prompts_paid set title = '설명 애니 릴스 40초' where item_id = 'reels' and title is null;

-- 같은 결제 키가 두 주문에 붙지 않게
create unique index if not exists orders_payment_key_uq on public.orders (payment_key) where payment_key is not null;
create index if not exists orders_email_item on public.orders (email, item_id, status);
create index if not exists orders_status_created on public.orders (status, created_at);

-- 횟수 제한: 창 안 횟수가 max 이하면 true
create or replace function public.kok_hit(p_keys text[], p_win_sec int, p_max int)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_key text; n int; ok boolean := true;
begin
  foreach v_key in array p_keys loop
    insert into pay_hits(k) values (v_key);
    select count(*) into n from pay_hits h where h.k = v_key and h.at > now() - make_interval(secs => p_win_sec);
    if n > p_max then ok := false; end if;
  end loop;
  if random() < 0.02 then delete from pay_hits where at < now() - interval '1 hour'; end if;
  return ok;
end $$;

-- 손님 앱(anon)·로그인 사용자 키로는 표에 직접 손대지 못하게 (함수 kok-pay = service_role 만)
revoke all on table public.orders from anon, authenticated;
revoke all on table public.prompts_paid from anon, authenticated;
revoke all on table public.pay_hits from anon, authenticated;
revoke all on function public.kok_hit(text[], int, int) from public, anon, authenticated;
grant execute on function public.kok_hit(text[], int, int) to service_role;

-- ===== 2차 (kok_pay_round2) =====
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check check (status = any (array['ready','paid','failed','canceled','expired','waiting']));
alter table public.orders add column if not exists recover_code text;   -- 다른 브라우저 복구용 일회용 값
alter table public.orders add column if not exists recover_exp timestamptz;
create index if not exists pay_hits_at on public.pay_hits (at);
create or replace function public.kok_hit(p_keys text[], p_win_sec int, p_max int)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_key text; n int; ok boolean := true;
begin
  delete from pay_hits where at < now() - interval '1 hour';
  foreach v_key in array p_keys loop
    insert into pay_hits(k) values (v_key);
    select count(*) into n from pay_hits h where h.k = v_key and h.at > now() - make_interval(secs => p_win_sec);
    if n > p_max then ok := false; end if;
  end loop;
  return ok;
end $$;
revoke all on function public.kok_hit(text[], int, int) from public, anon, authenticated;
grant execute on function public.kok_hit(text[], int, int) to service_role;
