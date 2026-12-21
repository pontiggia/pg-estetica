-- ============================================================
-- Migration: treatment catalog, promotions and notification log
--
-- Run this whole file in the Supabase SQL Editor AFTER
-- 007_security_hardening.sql. It is safe to run again and runs as one
-- transaction: if anything fails, nothing is changed.
--
-- It only ADDS things, so the version of the site that is already online
-- keeps working exactly as before while this is applied:
--   1. treatments get a category, a description, a price and an order.
--   2. promotions (a promo price or a discount, with dates) and the
--      treatments each one applies to.
--   3. every booked treatment remembers the price and promo it was booked
--      with. The database works that out by itself, so a patient cannot
--      book with a made-up price by calling the API directly.
--   4. notification_log: one row per WhatsApp notice to Paula, with the
--      error when it failed, so a broken notice shows up in the admin.
--
-- No existing row is changed or deleted.
-- ============================================================

begin;

-- ------------------------------------------------------------
-- 1. TREATMENTS: catalog fields
-- ------------------------------------------------------------
alter table public.treatments
  add column if not exists category text not null default 'otros',
  add column if not exists description text,
  add column if not exists price integer,        -- pesos; null = "a consultar"
  add column if not exists price_note text,      -- e.g. "Pack x8 sesiones"
  add column if not exists sort_order integer not null default 0;

alter table public.treatments drop constraint if exists treatments_category_check;
alter table public.treatments
  add constraint treatments_category_check
  check (category in ('facial', 'corporal', 'packs', 'otros'));

alter table public.treatments drop constraint if exists treatments_price_check;
alter table public.treatments
  add constraint treatments_price_check check (price is null or price >= 0);

-- ------------------------------------------------------------
-- 2. PROMOTIONS
--    kind = 'fixed_price': every treatment it applies to costs `value`
--    kind = 'percent':     `value` % off the treatment price
--    kind = 'amount':      `value` pesos off the treatment price
--    starts_on / ends_on:  appointment dates the promo is valid for
--                          (both inclusive; null = no limit)
--    applies_to_all:       every treatment with a price, except packs
-- ------------------------------------------------------------
create table if not exists public.promotions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  kind text not null check (kind in ('fixed_price', 'percent', 'amount')),
  value integer not null check (value > 0),
  applies_to_all boolean not null default true,
  starts_on date,
  ends_on date,
  is_active boolean not null default true,
  is_featured boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint promotions_dates_check
    check (starts_on is null or ends_on is null or ends_on >= starts_on),
  constraint promotions_percent_check
    check (kind <> 'percent' or value <= 100)
);

create table if not exists public.promotion_treatments (
  promotion_id uuid not null references public.promotions(id) on delete cascade,
  treatment_id uuid not null references public.treatments(id) on delete cascade,
  primary key (promotion_id, treatment_id)
);

create index if not exists idx_promotion_treatments_treatment
  on public.promotion_treatments(treatment_id);

drop trigger if exists set_updated_at_promotions on public.promotions;
create trigger set_updated_at_promotions
  before update on public.promotions
  for each row execute function public.update_updated_at();

alter table public.promotions enable row level security;
alter table public.promotion_treatments enable row level security;

-- Everyone can read promos (the landing shows them before signing in);
-- only the admin can change them.
drop policy if exists "promotions_select_all" on public.promotions;
create policy "promotions_select_all"
  on public.promotions for select using ( true );
drop policy if exists "promotions_insert_admin" on public.promotions;
create policy "promotions_insert_admin"
  on public.promotions for insert with check ( public.is_admin() );
drop policy if exists "promotions_update_admin" on public.promotions;
create policy "promotions_update_admin"
  on public.promotions for update using ( public.is_admin() ) with check ( public.is_admin() );
drop policy if exists "promotions_delete_admin" on public.promotions;
create policy "promotions_delete_admin"
  on public.promotions for delete using ( public.is_admin() );

drop policy if exists "promotion_treatments_select_all" on public.promotion_treatments;
create policy "promotion_treatments_select_all"
  on public.promotion_treatments for select using ( true );
drop policy if exists "promotion_treatments_insert_admin" on public.promotion_treatments;
create policy "promotion_treatments_insert_admin"
  on public.promotion_treatments for insert with check ( public.is_admin() );
drop policy if exists "promotion_treatments_delete_admin" on public.promotion_treatments;
create policy "promotion_treatments_delete_admin"
  on public.promotion_treatments for delete using ( public.is_admin() );

grant select on public.promotions, public.promotion_treatments to anon, authenticated;
grant insert, update, delete on public.promotions, public.promotion_treatments to authenticated;

-- ------------------------------------------------------------
-- 3. Price of each booked treatment
--    list_price:   the treatment price on the day it was booked
--    unit_price:   what the patient pays (list price, or the promo price)
--    promotion_id: the promo that gave that price, if any
-- ------------------------------------------------------------
alter table public.appointment_treatments
  add column if not exists list_price integer,
  add column if not exists unit_price integer,
  add column if not exists promotion_id uuid references public.promotions(id) on delete set null;

-- Best price of one treatment for an appointment on a given date.
-- The same rules live in lib/pricing.ts (used to show prices); keep both in
-- step when changing them.
create or replace function public.treatment_price_on(p_treatment_id uuid, p_date date)
returns table (list_price integer, unit_price integer, promotion_id uuid)
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  with t as (
    select id, price, category from public.treatments where id = p_treatment_id
  ),
  offers as (
    select
      p.id,
      p.created_at,
      case p.kind
        when 'fixed_price' then p.value
        when 'percent' then round(t.price * (100 - p.value) / 100.0)::integer
        else greatest(t.price - p.value, 0)
      end as promo_price
    from t
    join public.promotions p on p.is_active
      and (p.starts_on is null or p_date >= p.starts_on)
      and (p.ends_on is null or p_date <= p.ends_on)
      and (
        (p.applies_to_all and t.category <> 'packs')
        or exists (
          select 1 from public.promotion_treatments pt
          where pt.promotion_id = p.id and pt.treatment_id = t.id
        )
      )
    where t.price is not null
  ),
  best as (
    select o.id, o.promo_price
    from offers o, t
    where o.promo_price < t.price
    order by o.promo_price asc, o.created_at asc, o.id asc
    limit 1
  )
  select
    t.price,
    coalesce((select promo_price from best), t.price),
    (select id from best)
  from t;
$$;

alter function public.treatment_price_on(uuid, date) owner to postgres;
revoke all on function public.treatment_price_on(uuid, date) from public;
grant execute on function public.treatment_price_on(uuid, date) to anon, authenticated, service_role;

-- Fill the price columns when a treatment is added to an appointment. The
-- values sent by the caller are ignored, so they cannot be forged.
create or replace function public.set_appointment_treatment_price()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_date date;
begin
  select a.date into v_date from public.appointments a where a.id = new.appointment_id;

  select p.list_price, p.unit_price, p.promotion_id
    into new.list_price, new.unit_price, new.promotion_id
  from public.treatment_price_on(new.treatment_id, v_date) p;

  return new;
end;
$$;

alter function public.set_appointment_treatment_price() owner to postgres;
revoke all on function public.set_appointment_treatment_price() from public, anon, authenticated;

drop trigger if exists set_appointment_treatment_price on public.appointment_treatments;
create trigger set_appointment_treatment_price
  before insert on public.appointment_treatments
  for each row execute function public.set_appointment_treatment_price();

-- ------------------------------------------------------------
-- 4. NOTIFICATION LOG (WhatsApp notices to the admin)
-- ------------------------------------------------------------
create table if not exists public.notification_log (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid references public.appointments(id) on delete set null,
  kind text not null check (kind in ('new_appointment', 'cancelled_appointment')),
  ok boolean not null,
  error text,
  created_at timestamptz not null default now()
);

create index if not exists idx_notification_log_created
  on public.notification_log(created_at desc);

alter table public.notification_log enable row level security;

-- Only the admin reads it. Nobody writes to it directly: rows come from
-- log_notification() below.
drop policy if exists "notification_log_select_admin" on public.notification_log;
create policy "notification_log_select_admin"
  on public.notification_log for select using ( public.is_admin() );

revoke all on public.notification_log from anon, authenticated;
grant select on public.notification_log to authenticated;

-- Called by the app right after it tried to send a notice. The caller must be
-- the admin or the patient of that appointment.
create or replace function public.log_notification(
  p_appointment_id uuid,
  p_kind text,
  p_ok boolean,
  p_error text default null
)
returns void
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  if not (
    public.is_admin()
    or exists (
      select 1 from public.appointments a
      where a.id = p_appointment_id and a.client_id = auth.uid()
    )
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  insert into public.notification_log (appointment_id, kind, ok, error)
  values (p_appointment_id, p_kind, p_ok, left(p_error, 500));
end;
$$;

alter function public.log_notification(uuid, text, boolean, text) owner to postgres;
revoke all on function public.log_notification(uuid, text, boolean, text) from public, anon;
grant execute on function public.log_notification(uuid, text, boolean, text) to authenticated;

commit;

-- Status: every count below should be the same as before running this file
select
  (select count(*) from public.treatments) as treatments,
  (select count(*) from public.appointments) as appointments,
  (select count(*) from public.appointment_treatments) as booked_treatments,
  (select count(*) from public.promotions) as promotions;
