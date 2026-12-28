-- Secret ERP — تحديث 3: معادلات كمية القماش في التسعير
-- آمن لإعادة التشغيل. لا يحذف ولا يغيّر أي بيانات موجودة.
begin;

-- الكسرة لكل طريقة تفصيل (كم ضعف العرض)
alter table public.styles
  add column if not exists fullness numeric(4,2) not null default 3 check (fullness between 1 and 6);
update public.styles set fullness = 2 where name like '%أمريكي%' and fullness = 3;

-- ثوابت حساب القماش (تتعدل من الإعدادات)
alter table public.settings
  add column if not exists head_cm numeric(5,1) not null default 10,
  add column if not exists hem_cm numeric(5,1) not null default 20,
  add column if not exists side_m numeric(4,2) not null default 0.25,
  add column if not exists seam_cm numeric(4,1) not null default 4,
  add column if not exists fabric_share numeric(5,2) not null default 50;

-- عدد الفتحات، ولقطة ثوابت الحساب وقت إنشاء البند (حتى ما يتغير سعر عرض قديم)
alter table public.quote_items
  add column if not exists panels int not null default 2 check (panels in (1,2)),
  add column if not exists fx jsonb;
alter table public.order_items
  add column if not exists panels int not null default 2 check (panels in (1,2)),
  add column if not exists fx jsonb;

commit;
