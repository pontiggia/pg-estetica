-- ============================================================
-- PROPOSAL, review before running: tidy up the current treatments
--
-- Run AFTER 009_catalog_promotions_notifications.sql and at the SAME TIME the
-- new version of the site goes online: the site that is online today shows
-- only the treatment name, so if this runs earlier the prices (which today
-- are typed inside each name) disappear from the booking page.
--
-- What it does, for the 25 treatments that exist on 2026-12-20:
--   - moves the price out of the name into the price column
--   - gives each one a category, a short description and an order
--   - turns the "PROMO SEMANA DE NAVIDAD" treatment into a real promotion
--     (all treatments at $60.000 for appointments from 16/12 to 23/12) and
--     hides the treatment (its 11 bookings keep it in their history)
--   - hides "Skinbeauty Koreano PROXIMAMENTE" from the booking list (the
--     landing already announces it)
--
-- Every row is matched by id and nothing is deleted. Paula can change any of
-- this afterwards from Admin > Tratamientos and Admin > Promos.
-- ============================================================

begin;

update public.treatments t set
  name = v.name,
  category = v.category,
  description = v.description,
  price = v.price,
  price_note = v.price_note,
  sort_order = v.sort_order
from (values
  -- Faciales
  ('ed8828fb-c37b-48e3-b641-9c90dbc68e45'::uuid, 'Limpieza facial básica', 'facial', null, 65000, null, 10),
  ('c39f0ae2-a97b-4534-9d87-e4ccb58ec866'::uuid, 'Limpieza facial profunda', 'facial', 'Con microdermoabrasión, extracciones y cabina de láser frío', 70000, null, 20),
  ('1ada8399-dbf6-43b3-95af-0b634ee25176'::uuid, 'Limpieza facial + radiofrecuencia', 'facial', null, 80000, null, 30),
  ('e640d633-dfa9-4eb5-a47f-e9cb4b58971e'::uuid, 'Dermaplaning', 'facial', 'Peeling con bisturí', 80000, null, 40),
  ('d478f417-b629-4093-a4b6-e2c1fd012c83'::uuid, 'Glow Recovery', 'facial', 'Facial + botas de presoterapia', 93000, null, 50),
  ('ac5898e8-84ad-4f3c-bbbc-82947903771b'::uuid, 'Microneedling facial full face', 'facial', 'Botox cosmiátrico + cabina de láser frío', 110000, null, 60),
  ('29f2e575-033c-4452-8d48-07ca6742b106'::uuid, 'Peeling de verano', 'facial', 'Antiage y antioxidantes', 74000, null, 70),
  ('6770f7a7-5b42-4514-be0f-2c48b16d2253'::uuid, 'Peeling químico básico', 'facial', 'Cara, cuello y escote', 65000, null, 80),
  ('5fa58ae8-b9ee-4174-bb08-a09d3a229f5a'::uuid, 'Masaje facial relax', 'facial', '45 minutos', 50000, null, 90),
  ('01159c21-a6a6-409d-927e-b67fadfa440e'::uuid, 'Perfilado de cejas', 'facial', null, 25000, null, 100),
  -- Corporales
  ('ee507791-70df-4d1c-81ed-a22c4738fa32'::uuid, 'Masaje reductor corporal', 'corporal', 'Manual, con maderoterapia y/o aparatología', 65000, null, 10),
  ('65fc78a0-796d-4db0-b5f7-95bcff04cb31'::uuid, 'Drenaje linfático corporal', 'corporal', 'Manual', 68000, null, 20),
  ('29daf109-9b5b-4293-9741-bd53aa6c2980'::uuid, 'Botas de presoterapia', 'corporal', null, 50000, null, 30),
  ('14f2df13-802d-4690-92bf-c25bd8eaf684'::uuid, 'Exfoliación e hidratación corporal', 'corporal', null, 88000, null, 40),
  ('98e3eb15-4fad-4637-8647-4c5d7f657d28'::uuid, 'Spa de espalda', 'corporal', null, 64000, null, 50),
  ('e2a878d0-7aa5-4291-afa6-70982e8ebc8a'::uuid, 'Microneedling con ampollas de carnitina 20%', 'corporal', 'Para celulitis', 80000, null, 60),
  -- Packs
  ('f6353630-a40a-481e-8323-d0cc543bb2fa'::uuid, 'Pack corporal', 'packs', 'Distinta aparatología y manual', null, 'x6 sesiones $320.000 · x4 sesiones $230.000', 10),
  ('c03b7ea4-e21b-4894-9feb-8c95ab28b18e'::uuid, 'Tratamiento corporal Vela Max', 'packs', null, 190000, 'Pack x4 sesiones', 20),
  ('da4516c2-e0db-4c49-a87d-09715c18d873'::uuid, 'Tratamiento para celulitis con microneedling', 'packs', null, 345000, 'Pack x6 sesiones', 30),
  ('6df0dec9-5d4a-4102-8137-97f546d1fbb7'::uuid, 'Tratamiento de estrías', 'packs', null, 370000, 'Pack x8 sesiones', 40),
  -- Otros
  ('b6a38a52-0698-482c-ae0c-018e56b7f813'::uuid, 'Diagnóstico primera vez', 'otros', 'Evaluación facial o corporal', 20000, null, 10),
  ('7fcd56af-1b35-4c53-8e83-4b4d80586489'::uuid, 'Tengo una gift card', 'otros', 'Me regalaron una gift card y quiero usarla', null, null, 20),
  ('bb462d4b-56b9-468a-ae20-899d92449a92'::uuid, 'Otro tratamiento', 'otros', 'Lo coordinamos en el consultorio', null, null, 30),
  ('085a77f4-6422-4e78-9405-f24321ea7394'::uuid, 'Korean Skin Ritual', 'facial', 'Próximamente', null, null, 110),
  ('9a8cb3d5-3a25-4766-920d-bdc9ded0952a'::uuid, 'Promo Semana de Navidad 2026', 'otros', 'Reemplazada por la promoción del mismo nombre', 60000, null, 900)
) as v(id, name, category, description, price, price_note, sort_order)
where t.id = v.id;

-- Not bookable from the new list (history is kept)
update public.treatments set is_active = false
where id in (
  '085a77f4-6422-4e78-9405-f24321ea7394',  -- Korean Skin Ritual (próximamente)
  '9a8cb3d5-3a25-4766-920d-bdc9ded0952a'   -- Promo Navidad (now a promotion)
);

-- The Christmas promo as a real promotion
insert into public.promotions
  (title, description, kind, value, applies_to_all, starts_on, ends_on, is_active, is_featured)
select
  'Promoción Semana de Navidad',
  'Una propuesta especial para regalarte un momento de cuidado antes de las fiestas.',
  'fixed_price', 60000, true, date '2026-12-16', date '2026-12-23', true, true
where not exists (
  select 1 from public.promotions where title = 'Promoción Semana de Navidad'
);

commit;

select name, category, price, price_note, is_active
from public.treatments
order by category, sort_order;
