-- =====================================================================
-- Shree Sai Durga Kirana and General Store — database schema
-- Run this whole file once in Supabase: Dashboard → SQL Editor → New query → Run.
-- It is safe to re-run: it uses "if not exists" / "or replace" where possible.
-- Re-running it after an update adds the new features and KEEPS all your data.
-- =====================================================================

-- gen_random_uuid() is built into Postgres 13+, no extension needed.

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------

-- One row per signed-in person (customers and the shop admin).
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text,
  phone       text,
  address     text,
  landmark    text,
  pincode     text,
  role        text not null default 'customer' check (role in ('customer', 'admin')),
  created_at  timestamptz not null default now()
);

-- Roles: customer, admin (runs the shop), super_admin (owner: also adds/removes admins).
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('customer', 'admin', 'super_admin'));

-- Shop settings: always exactly one row (id = 1).
create table if not exists public.settings (
  id                   int primary key default 1 check (id = 1),
  shop_name            text not null default 'Shree Sai Durga Kirana and General Store',
  shop_phone           text,
  shop_address         text,
  upi_id               text,
  delivery_fee         numeric(10,2) not null default 30,
  free_delivery_above  numeric(10,2) default 299,   -- null = never free
  min_order            numeric(10,2) not null default 100,
  cod_limit            numeric(10,2) default 2000,  -- max order value for pay-on-delivery; null = no limit
  is_open              boolean not null default true,
  announcement         text,
  updated_at           timestamptz not null default now()
);

create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  icon        text,                 -- an emoji such as 🥛, shown on the category chip
  sort_order  int not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.products (
  id            uuid primary key default gen_random_uuid(),
  category_id   uuid references public.categories (id) on delete set null,
  name          text not null,
  description   text,
  unit          text not null default '1 pc',     -- e.g. "1 kg", "500 g", "1 L", "1 pack"
  price         numeric(10,2) not null check (price >= 0),
  mrp           numeric(10,2) check (mrp >= 0),
  stock_qty     int not null default 0 check (stock_qty >= 0),
  low_stock_at  int not null default 5,
  image_url     text,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists products_category_idx on public.products (category_id);
alter table public.products add column if not exists sku text;          -- your own item code
alter table public.products add column if not exists barcode text;      -- printed barcode number
alter table public.products add column if not exists cost_price numeric(10,2) check (cost_price >= 0);  -- what you pay the supplier
alter table public.products add column if not exists subcategory text;  -- e.g. "Milk", "Curd & Yogurt" inside Milk & Dairy
create index if not exists products_subcategory_idx on public.products (category_id, subcategory);

-- Offers: a coupon code (code is set) and/or a banner on the home page (show_banner).
create table if not exists public.offers (
  id              uuid primary key default gen_random_uuid(),
  title           text not null,
  description     text,
  code            text unique,
  discount_type   text not null default 'flat' check (discount_type in ('flat', 'percent')),
  discount_value  numeric(10,2) not null default 0 check (discount_value >= 0),
  min_order       numeric(10,2) not null default 0,
  max_discount    numeric(10,2),
  starts_at       timestamptz,
  ends_at         timestamptz,
  is_active       boolean not null default true,
  show_banner     boolean not null default true,
  created_at      timestamptz not null default now()
);

create table if not exists public.orders (
  id                   uuid primary key default gen_random_uuid(),
  order_no             bigint generated always as identity (start with 1001),
  customer_id          uuid not null references public.profiles (id),
  customer_name        text not null,
  customer_phone       text not null,
  address              text not null,
  landmark             text,
  pincode              text,
  note                 text,
  status               text not null default 'placed' check (status in
                         ('pending_payment','placed','accepted','packed','out_for_delivery','delivered','cancelled')),
  payment_mode         text not null,   -- 'upi' (to shop's UPI ID), 'cod' (pay on delivery), 'online' (Razorpay)
  payment_status       text not null default 'unpaid' check (payment_status in ('unpaid','paid','refund_due','refunded')),
  payment_method       text,   -- 'razorpay', 'cash' or 'upi' once paid
  subtotal             numeric(10,2) not null default 0,
  discount             numeric(10,2) not null default 0,
  delivery_fee         numeric(10,2) not null default 0,
  total                numeric(10,2) not null default 0,
  offer_code           text,
  razorpay_order_id    text,
  razorpay_payment_id  text,
  delivery_person      text,
  cancel_reason        text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
-- (re-runnable) allowed payment modes
alter table public.orders drop constraint if exists orders_payment_mode_check;
alter table public.orders add constraint orders_payment_mode_check check (payment_mode in ('online','cod','upi','wallet'));

-- ---------------------------------------------------------------------
-- Wallet & khata (credit). Balance > 0 = money kept with the shop;
-- balance < 0 = the customer owes the shop (khata), never below -credit_limit.
-- Balances change ONLY through the functions below.
-- ---------------------------------------------------------------------
alter table public.profiles add column if not exists wallet_balance numeric(10,2) not null default 0;
alter table public.profiles add column if not exists credit_limit numeric(10,2) not null default 0;
alter table public.profiles drop constraint if exists profiles_credit_limit_check;
alter table public.profiles add constraint profiles_credit_limit_check check (credit_limit >= 0);

create table if not exists public.wallet_txns (
  id            bigint generated always as identity primary key,
  customer_id   uuid not null references public.profiles (id) on delete cascade,
  amount        numeric(10,2) not null,          -- + money in, − money out
  balance_after numeric(10,2) not null,
  kind          text not null check (kind in ('topup','order','refund','payment','adjust')),
  note          text,
  order_id      uuid references public.orders (id) on delete set null,
  created_by    uuid,
  created_at    timestamptz not null default now()
);
create index if not exists wallet_txns_customer_idx on public.wallet_txns (customer_id, created_at desc);

create table if not exists public.wallet_topups (
  id          uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles (id) on delete cascade,
  amount      numeric(10,2) not null check (amount > 0 and amount <= 50000),
  status      text not null default 'pending' check (status in ('pending','approved','rejected')),
  upi_ref     text,
  created_at  timestamptz not null default now(),
  decided_at  timestamptz,
  decided_by  uuid
);
create index if not exists wallet_topups_status_idx on public.wallet_topups (status, created_at desc);

create index if not exists orders_customer_idx on public.orders (customer_id, created_at desc);
create index if not exists orders_status_idx on public.orders (status, created_at desc);

create table if not exists public.order_items (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders (id) on delete cascade,
  product_id  uuid references public.products (id) on delete set null,
  name        text not null,   -- snapshot, so later edits don't change old bills
  unit        text not null,
  price       numeric(10,2) not null,
  qty         int not null check (qty > 0),
  line_total  numeric(10,2) not null
);
create index if not exists order_items_order_idx on public.order_items (order_id);
alter table public.order_items add column if not exists cost_price numeric(10,2);  -- for profit reports

-- Every change to stock, with the reason: sale, cancel, purchase, damage, count, edit...
create table if not exists public.stock_movements (
  id           bigint generated always as identity primary key,
  product_id   uuid not null references public.products (id) on delete cascade,
  change       int not null,
  stock_after  int not null,
  reason       text not null,
  note         text,
  order_id     uuid references public.orders (id) on delete set null,
  created_by   uuid,
  created_at   timestamptz not null default now()
);
create index if not exists stock_movements_product_idx on public.stock_movements (product_id, created_at desc);
create index if not exists stock_movements_created_idx on public.stock_movements (created_at desc);

-- Phones of the shop admin that should ring for new orders (Firebase Cloud Messaging).
create table if not exists public.push_tokens (
  token       text primary key,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Helpers and triggers
-- ---------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'super_admin'));
$$;

create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'super_admin');
$$;

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();
drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();
drop trigger if exists settings_touch on public.settings;
create trigger settings_touch before update on public.settings
  for each row execute function public.touch_updated_at();

-- Stock log: records every stock change. The reason comes from the function that
-- changed it (place_order = sale, cancel_order = cancel, adjust_stock = purchase/damage/...);
-- a plain edit from the product form is logged as "edit".
create or replace function public.log_stock_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_reason text := coalesce(nullif(current_setting('ssd.stock_reason', true), ''), case when tg_op = 'INSERT' then 'opening' else 'edit' end);
  v_note   text := nullif(current_setting('ssd.stock_note', true), '');
  v_order  uuid := nullif(current_setting('ssd.order_id', true), '')::uuid;
  v_change int  := new.stock_qty - case when tg_op = 'INSERT' then 0 else old.stock_qty end;
begin
  if v_change <> 0 then
    insert into public.stock_movements (product_id, change, stock_after, reason, note, order_id, created_by)
    values (new.id, v_change, new.stock_qty, v_reason, v_note, v_order, auth.uid());
  end if;
  return new;
end; $$;

drop trigger if exists products_stock_log on public.products;
create trigger products_stock_log after insert or update of stock_qty on public.products
  for each row execute function public.log_stock_change();

-- Create a profile automatically when someone signs in for the first time.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, phone, full_name)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'phone', new.phone),
          new.raw_user_meta_data->>'full_name')
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- place_order: the ONLY way an order is created.
-- Prices, stock, coupon and delivery fee are all worked out here in the
-- database, so a customer can never change a price from the app.
-- p_items = [{"product_id": "...", "qty": 2}, ...]
-- ---------------------------------------------------------------------
create or replace function public.place_order(
  p_items jsonb,
  p_payment_mode text,
  p_name text,
  p_phone text,
  p_address text,
  p_landmark text default null,
  p_pincode text default null,
  p_note text default null,
  p_offer_code text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_uid       uuid := auth.uid();
  v_s         public.settings;
  v_order_id  uuid;
  v_subtotal  numeric(10,2) := 0;
  v_discount  numeric(10,2) := 0;
  v_fee       numeric(10,2) := 0;
  v_total     numeric(10,2);
  v_offer     public.offers;
  v_prod      public.products;
  v_line      record;
  v_count     int := 0;
begin
  if v_uid is null then raise exception 'Please log in to place an order'; end if;
  if p_payment_mode not in ('online', 'cod', 'upi', 'wallet') then raise exception 'Invalid payment mode'; end if;
  if coalesce(trim(p_name), '') = '' or coalesce(trim(p_address), '') = '' or coalesce(trim(p_phone), '') = '' then
    raise exception 'Name, phone and address are required';
  end if;

  select * into v_s from public.settings where id = 1;
  if not v_s.is_open then raise exception 'Sorry, the shop is closed right now'; end if;

  insert into public.orders (customer_id, customer_name, customer_phone, address, landmark, pincode, note,
                             status, payment_mode)
  values (v_uid, trim(p_name), trim(p_phone), trim(p_address), p_landmark, p_pincode, p_note,
          case when p_payment_mode = 'online' then 'pending_payment' else 'placed' end, p_payment_mode)
  returning id into v_order_id;

  perform set_config('ssd.stock_reason', 'sale', true);
  perform set_config('ssd.order_id', v_order_id::text, true);

  for v_line in
    select (e->>'product_id')::uuid as pid, sum((e->>'qty')::int) as qty
    from jsonb_array_elements(p_items) e
    group by 1
  loop
    if v_line.qty is null or v_line.qty < 1 or v_line.qty > 100 then
      raise exception 'Invalid quantity';
    end if;
    select * into v_prod from public.products where id = v_line.pid for update;
    if not found or not v_prod.is_active then
      raise exception 'A product in your cart is no longer available';
    end if;
    if v_prod.stock_qty < v_line.qty then
      raise exception 'Only % left of %', v_prod.stock_qty, v_prod.name;
    end if;

    update public.products set stock_qty = stock_qty - v_line.qty where id = v_prod.id;
    insert into public.order_items (order_id, product_id, name, unit, price, qty, line_total, cost_price)
    values (v_order_id, v_prod.id, v_prod.name, v_prod.unit, v_prod.price, v_line.qty, v_prod.price * v_line.qty, v_prod.cost_price);
    v_subtotal := v_subtotal + v_prod.price * v_line.qty;
    v_count := v_count + 1;
  end loop;

  if v_count = 0 then raise exception 'Your cart is empty'; end if;
  if v_subtotal < v_s.min_order then
    raise exception 'Minimum order is ₹%', v_s.min_order;
  end if;

  if coalesce(trim(p_offer_code), '') <> '' then
    select * into v_offer from public.offers
    where upper(code) = upper(trim(p_offer_code)) and is_active
      and (starts_at is null or starts_at <= now())
      and (ends_at is null or ends_at >= now());
    if not found then raise exception 'This coupon is not valid'; end if;
    if v_subtotal < v_offer.min_order then
      raise exception 'Coupon % needs a minimum order of ₹%', v_offer.code, v_offer.min_order;
    end if;
    if v_offer.discount_type = 'percent' then
      v_discount := round(v_subtotal * v_offer.discount_value / 100, 2);
    else
      v_discount := v_offer.discount_value;
    end if;
    if v_offer.max_discount is not null then v_discount := least(v_discount, v_offer.max_discount); end if;
    v_discount := least(v_discount, v_subtotal);
  end if;

  if v_s.free_delivery_above is not null and (v_subtotal - v_discount) >= v_s.free_delivery_above then
    v_fee := 0;
  else
    v_fee := v_s.delivery_fee;
  end if;
  v_total := v_subtotal - v_discount + v_fee;

  if p_payment_mode = 'cod' and v_s.cod_limit is not null and v_total > v_s.cod_limit then
    raise exception 'Pay on delivery is available up to ₹%. Please pay online.', v_s.cod_limit;
  end if;

  update public.orders
  set subtotal = v_subtotal, discount = v_discount, delivery_fee = v_fee, total = v_total,
      offer_code = case when v_discount > 0 then upper(trim(p_offer_code)) end
  where id = v_order_id;

  -- Wallet / khata: take the money now (may go negative up to the customer's credit limit).
  if p_payment_mode = 'wallet' then
    perform public.wallet_apply(v_uid, -v_total, 'order', 'Order #' || (select order_no from public.orders where id = v_order_id),
                                v_order_id, 'credit');
    update public.orders set payment_status = 'paid', payment_method = 'wallet' where id = v_order_id;
  end if;

  -- remember the customer's details for next time
  update public.profiles
  set full_name = trim(p_name), address = trim(p_address), landmark = p_landmark, pincode = p_pincode,
      phone = coalesce(phone, trim(p_phone))
  where id = v_uid;

  perform set_config('ssd.stock_reason', '', true);
  perform set_config('ssd.order_id', '', true);
  return v_order_id;
end; $$;

-- cancel_order: puts the stock back. Customers may cancel only before the shop accepts.
create or replace function public.cancel_order(p_order_id uuid, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_o public.orders;
begin
  select * into v_o from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if not public.is_admin() then
    if v_o.customer_id <> auth.uid() then raise exception 'Not allowed'; end if;
    if v_o.status not in ('pending_payment', 'placed') then
      raise exception 'This order is already being prepared. Please call the shop.';
    end if;
  end if;
  if v_o.status in ('delivered', 'cancelled') then raise exception 'Order is already %', v_o.status; end if;

  perform set_config('ssd.stock_reason', 'cancel', true);
  perform set_config('ssd.order_id', p_order_id::text, true);
  update public.products p set stock_qty = p.stock_qty + i.qty
  from public.order_items i where i.order_id = p_order_id and i.product_id = p.id;

  -- Paid from the wallet: the money goes straight back to the wallet.
  if v_o.payment_mode = 'wallet' and v_o.payment_status = 'paid' then
    perform public.wallet_apply(v_o.customer_id, v_o.total, 'refund', 'Order #' || v_o.order_no || ' cancelled', p_order_id, 'none');
  end if;

  update public.orders
  set status = 'cancelled',
      cancel_reason = coalesce(p_reason, cancel_reason),
      payment_status = case
        when payment_mode = 'wallet' and payment_status = 'paid' then 'refunded'
        when payment_status = 'paid' then 'refund_due'
        else payment_status end
  where id = p_order_id;
end; $$;

-- ---------------------------------------------------------------- wallet functions
-- p_limit: 'zero' = balance may not go below 0, 'credit' = not below -credit_limit, 'none' = no check (admin / refunds).
create or replace function public.wallet_apply(
  p_customer uuid, p_amount numeric, p_kind text, p_note text, p_order uuid, p_limit text
) returns numeric language plpgsql security definer set search_path = public as $$
declare v_p public.profiles; v_new numeric(10,2); v_floor numeric(10,2);
begin
  if p_amount = 0 then raise exception 'Amount must not be zero'; end if;
  select * into v_p from public.profiles where id = p_customer for update;
  if not found then raise exception 'Customer not found'; end if;
  v_new := v_p.wallet_balance + p_amount;
  v_floor := case p_limit when 'zero' then 0 when 'credit' then -v_p.credit_limit else null end;
  if p_amount < 0 and v_floor is not null and v_new < v_floor then
    raise exception 'Not enough wallet balance. You can use up to ₹%', greatest(v_p.wallet_balance - v_floor, 0);
  end if;
  perform set_config('ssd.wallet_ok', '1', true);
  update public.profiles set wallet_balance = v_new where id = p_customer;
  perform set_config('ssd.wallet_ok', '', true);
  insert into public.wallet_txns (customer_id, amount, balance_after, kind, note, order_id, created_by)
  values (p_customer, p_amount, v_new, p_kind, p_note, p_order, auth.uid());
  return v_new;
end; $$;
revoke execute on function public.wallet_apply(uuid, numeric, text, text, uuid, text) from public, anon, authenticated;

-- Admin: confirm / reject a customer's UPI top-up.
create or replace function public.approve_topup(p_id uuid)
returns numeric language plpgsql security definer set search_path = public as $$
declare v_t public.wallet_topups; v_new numeric;
begin
  if not public.is_admin() then raise exception 'Only the shop admin can do this'; end if;
  select * into v_t from public.wallet_topups where id = p_id for update;
  if not found then raise exception 'Top-up not found'; end if;
  if v_t.status <> 'pending' then raise exception 'This top-up is already %', v_t.status; end if;
  v_new := public.wallet_apply(v_t.customer_id, v_t.amount, 'topup', 'UPI top-up' || coalesce(' · ' || v_t.upi_ref, ''), null, 'none');
  update public.wallet_topups set status = 'approved', decided_at = now(), decided_by = auth.uid() where id = p_id;
  return v_new;
end; $$;

create or replace function public.reject_topup(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only the shop admin can do this'; end if;
  update public.wallet_topups set status = 'rejected', decided_at = now(), decided_by = auth.uid()
  where id = p_id and status = 'pending';
  if not found then raise exception 'Top-up not found or already decided'; end if;
end; $$;

-- Admin: khata payment received (+), or a correction (+/−).
create or replace function public.admin_wallet_entry(p_customer uuid, p_amount numeric, p_kind text, p_note text default null)
returns numeric language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only the shop admin can do this'; end if;
  if p_kind not in ('payment', 'adjust') then raise exception 'Unknown entry type'; end if;
  if p_kind = 'payment' and p_amount <= 0 then raise exception 'Enter the amount received'; end if;
  return public.wallet_apply(p_customer, p_amount, p_kind, p_note, null, 'none');
end; $$;

create or replace function public.set_credit_limit(p_customer uuid, p_limit numeric)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only the shop admin can do this'; end if;
  if p_limit is null or p_limit < 0 then raise exception 'Enter a valid limit'; end if;
  update public.profiles set credit_limit = p_limit where id = p_customer;
  if not found then raise exception 'Customer not found'; end if;
end; $$;

-- Admin: a cancelled order that was paid by UPI/cash → refund into the customer's wallet.
create or replace function public.refund_order_to_wallet(p_order uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_o public.orders;
begin
  if not public.is_admin() then raise exception 'Only the shop admin can do this'; end if;
  select * into v_o from public.orders where id = p_order for update;
  if not found then raise exception 'Order not found'; end if;
  if v_o.payment_status <> 'refund_due' then raise exception 'This order has no refund due'; end if;
  perform public.wallet_apply(v_o.customer_id, v_o.total, 'refund', 'Refund for order #' || v_o.order_no, p_order, 'none');
  update public.orders set payment_status = 'refunded' where id = p_order;
end; $$;

revoke execute on function public.approve_topup(uuid) from public, anon;
revoke execute on function public.reject_topup(uuid) from public, anon;
revoke execute on function public.admin_wallet_entry(uuid, numeric, text, text) from public, anon;
revoke execute on function public.set_credit_limit(uuid, numeric) from public, anon;
revoke execute on function public.refund_order_to_wallet(uuid) from public, anon;
grant execute on function public.approve_topup(uuid) to authenticated;
grant execute on function public.reject_topup(uuid) to authenticated;
grant execute on function public.admin_wallet_entry(uuid, numeric, text, text) to authenticated;
grant execute on function public.set_credit_limit(uuid, numeric) to authenticated;
grant execute on function public.refund_order_to_wallet(uuid) to authenticated;

-- Online orders that were never paid hold stock; release them after 30 minutes.
create or replace function public.release_unpaid_orders()
returns int language plpgsql security definer set search_path = public as $$
declare r record; n int := 0;
begin
  for r in select id from public.orders
           where status = 'pending_payment' and created_at < now() - interval '30 minutes'
  loop
    perform public.cancel_order_internal(r.id);
    n := n + 1;
  end loop;
  return n;
end; $$;

create or replace function public.cancel_order_internal(p_order_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform set_config('ssd.stock_reason', 'cancel', true);
  perform set_config('ssd.order_id', p_order_id::text, true);
  update public.products p set stock_qty = p.stock_qty + i.qty
  from public.order_items i where i.order_id = p_order_id and i.product_id = p.id;
  update public.orders set status = 'cancelled', cancel_reason = 'Payment not completed'
  where id = p_order_id and status = 'pending_payment';
end; $$;

-- adjust_stock: the admin's stock in / stock out / stock count, with a reason.
--   purchase (goods received, optional new cost price), return (customer returned),
--   damage, expired, own_use (taken out), count (physical count: p_change = new total - current).
create or replace function public.adjust_stock(
  p_product uuid, p_change int, p_reason text, p_note text default null, p_cost numeric default null
) returns int language plpgsql security definer set search_path = public as $$
declare v_new int;
begin
  if not public.is_admin() then raise exception 'Only the shop admin can change stock'; end if;
  if p_reason not in ('purchase','return','damage','expired','own_use','count','correction') then
    raise exception 'Unknown reason %', p_reason;
  end if;
  perform set_config('ssd.stock_reason', p_reason, true);
  perform set_config('ssd.stock_note', coalesce(p_note, ''), true);
  update public.products
  set stock_qty = stock_qty + p_change,
      cost_price = coalesce(p_cost, cost_price)
  where id = p_product
  returning stock_qty into v_new;
  if v_new is null then raise exception 'Product not found'; end if;
  if v_new < 0 then raise exception 'Stock cannot go below 0'; end if;
  perform set_config('ssd.stock_reason', '', true);
  perform set_config('ssd.stock_note', '', true);
  return v_new;
end; $$;
revoke execute on function public.adjust_stock(uuid, int, text, text, numeric) from public, anon;
grant execute on function public.adjust_stock(uuid, int, text, text, numeric) to authenticated;

revoke execute on function public.cancel_order_internal(uuid) from public, anon, authenticated;
revoke execute on function public.release_unpaid_orders() from public, anon;
grant execute on function public.release_unpaid_orders() to authenticated;
revoke execute on function public.place_order(jsonb, text, text, text, text, text, text, text, text) from anon;
revoke execute on function public.cancel_order(uuid, text) from anon;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.profiles    enable row level security;
alter table public.settings    enable row level security;
alter table public.categories  enable row level security;
alter table public.products    enable row level security;
alter table public.offers      enable row level security;
alter table public.orders      enable row level security;
alter table public.order_items enable row level security;
alter table public.push_tokens enable row level security;
alter table public.stock_movements enable row level security;
alter table public.wallet_txns   enable row level security;
alter table public.wallet_topups enable row level security;

drop policy if exists "own wallet read" on public.wallet_txns;
create policy "own wallet read" on public.wallet_txns for select using (customer_id = auth.uid() or public.is_admin());
drop policy if exists "own topups read" on public.wallet_topups;
create policy "own topups read" on public.wallet_topups for select using (customer_id = auth.uid() or public.is_admin());
drop policy if exists "own topup request" on public.wallet_topups;
create policy "own topup request" on public.wallet_topups for insert
  with check (customer_id = auth.uid() and status = 'pending' and decided_at is null and decided_by is null);  -- no policies: only the server (service key) uses it

drop policy if exists "own profile read" on public.profiles;
create policy "own profile read" on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid());

-- Nobody can make themselves admin from the app; only the super admin (or the server) can change roles.
create or replace function public.protect_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- Only the super admin (or the server / SQL editor) can change who is admin.
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_super_admin() then
    raise exception 'Not allowed to change role';
  end if;
  -- Wallet balance only changes through wallet_apply(); credit limit only by an admin.
  if new.wallet_balance is distinct from old.wallet_balance and auth.uid() is not null
     and coalesce(current_setting('ssd.wallet_ok', true), '') <> '1' then
    raise exception 'Not allowed';
  end if;
  if new.credit_limit is distinct from old.credit_limit and auth.uid() is not null and not public.is_admin() then
    raise exception 'Not allowed';
  end if;
  return new;
end; $$;
drop trigger if exists profiles_protect_role on public.profiles;
create trigger profiles_protect_role before update on public.profiles
  for each row execute function public.protect_role();

drop policy if exists "settings read" on public.settings;
create policy "settings read" on public.settings for select using (true);
drop policy if exists "settings admin" on public.settings;
create policy "settings admin" on public.settings for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "categories read" on public.categories;
create policy "categories read" on public.categories for select using (is_active or public.is_admin());
drop policy if exists "categories admin" on public.categories;
create policy "categories admin" on public.categories for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "products read" on public.products;
create policy "products read" on public.products for select using (is_active or public.is_admin());
drop policy if exists "products admin" on public.products;
create policy "products admin" on public.products for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "offers read" on public.offers;
create policy "offers read" on public.offers for select using (is_active or public.is_admin());
drop policy if exists "offers admin" on public.offers;
create policy "offers admin" on public.offers for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "orders read" on public.orders;
create policy "orders read" on public.orders for select using (customer_id = auth.uid() or public.is_admin());
drop policy if exists "orders admin update" on public.orders;
create policy "orders admin update" on public.orders for update using (public.is_admin()) with check (public.is_admin());
-- no insert policy: orders are created only through place_order()

drop policy if exists "stock log admin read" on public.stock_movements;
create policy "stock log admin read" on public.stock_movements for select using (public.is_admin());

drop policy if exists "order items read" on public.order_items;
create policy "order items read" on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.customer_id = auth.uid() or public.is_admin()))
);

-- ---------------------------------------------------------------------
-- Live order alerts for the admin (Supabase Realtime)
-- ---------------------------------------------------------------------
do $$ begin
  alter publication supabase_realtime add table public.orders;
exception when duplicate_object then null; end $$;
-- Live catalogue: new products, prices, stock and offers appear on customers' screens instantly.
do $$ begin alter publication supabase_realtime add table public.products;   exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.categories; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.wallet_topups; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.offers;     exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.settings;   exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- Product photo storage (public read, admin upload)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "product images admin insert" on storage.objects;
create policy "product images admin insert" on storage.objects for insert
  with check (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "product images admin update" on storage.objects;
create policy "product images admin update" on storage.objects for update
  using (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "product images admin delete" on storage.objects;
create policy "product images admin delete" on storage.objects for delete
  using (bucket_id = 'product-images' and public.is_admin());

-- ---------------------------------------------------------------------
-- Starting data (edit or delete from the admin panel later)
-- ---------------------------------------------------------------------
insert into public.settings (id, shop_name, announcement)
values (1, 'Shree Sai Durga Kirana and General Store', 'Free home delivery on orders above ₹299')
on conflict (id) do nothing;

insert into public.categories (name, icon, sort_order)
select * from (values
  ('Atta, Rice & Dal', '🌾', 1),
  ('Oil & Ghee', '🫗', 2),
  ('Dairy & Bread', '🥛', 3),
  ('Snacks & Biscuits', '🍪', 4),
  ('Masala & Spices', '🌶️', 5),
  ('Cleaning & Household', '🧼', 6)
) v(name, icon, sort_order)
where not exists (select 1 from public.categories);

insert into public.products (category_id, name, unit, price, mrp, stock_qty)
select c.id, v.name, v.unit, v.price, v.mrp, v.stock
from (values
  ('Atta, Rice & Dal', 'Whole Wheat Atta', '5 kg', 245, 270, 30),
  ('Atta, Rice & Dal', 'Basmati Rice', '1 kg', 120, 140, 40),
  ('Atta, Rice & Dal', 'Toor Dal', '1 kg', 160, 175, 25),
  ('Oil & Ghee', 'Refined Sunflower Oil', '1 L', 145, 160, 20),
  ('Oil & Ghee', 'Cow Ghee', '500 ml', 330, 350, 10),
  ('Dairy & Bread', 'Toned Milk', '500 ml', 28, 28, 50),
  ('Dairy & Bread', 'Brown Bread', '1 pack', 45, 50, 15),
  ('Snacks & Biscuits', 'Glucose Biscuits', '1 pack', 10, 10, 100),
  ('Masala & Spices', 'Turmeric Powder', '200 g', 52, 60, 30),
  ('Cleaning & Household', 'Detergent Powder', '1 kg', 110, 125, 20)
) v(cat, name, unit, price, mrp, stock)
join public.categories c on c.name = v.cat
where not exists (select 1 from public.products);

insert into public.offers (title, description, code, discount_type, discount_value, min_order, max_discount)
select 'Welcome offer', '₹50 off on your first order above ₹299', 'WELCOME50', 'flat', 50, 299, null
where not exists (select 1 from public.offers);
