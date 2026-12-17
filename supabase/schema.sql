-- Deniz uses isolated deniz_* tables in the Oga Portfolio Supabase project.
-- No AliHaydar data, accounts, secrets or menu rows are included.
begin;
create table public.deniz_menu_items (
 id text primary key, name jsonb not null, description jsonb not null default '{}'::jsonb,
 category text not null check(category in ('wrap','plate','veggie','drink','sweet')),
 price numeric(7,2) not null check(price >= 0 and price <= 999),
 image text not null default 'assets/icon.svg' check(image = 'assets/icon.svg' or image like 'https://%'),
 position text not null default 'center', tag jsonb not null default '{"fr":"DENIZ","en":"DENIZ"}',
 available boolean not null default false, best_seller boolean not null default false
);
create table public.deniz_staff_members(user_id uuid primary key references auth.users(id) on delete cascade, role text not null check(role in ('owner','admin')));
create table public.deniz_restaurant_tables(label text primary key check(label ~ '^([1-9][0-9]{0,2}|takeaway)$'),token uuid unique not null default gen_random_uuid(),active boolean not null default true);
create table public.deniz_orders(id uuid primary key default gen_random_uuid(),number bigint generated always as identity,table_label text not null references public.deniz_restaurant_tables(label),items jsonb not null,status text not null default 'pending' check(status in ('pending','accepted','denied','ready','done','cancelled')),created_at timestamptz not null default now());
create table public.deniz_staff_calls(id uuid primary key default gen_random_uuid(),table_label text not null references public.deniz_restaurant_tables(label),resolved boolean not null default false,created_at timestamptz not null default now());
create unique index deniz_staff_calls_pending on public.deniz_staff_calls(table_label) where not resolved;
create index deniz_orders_table_recent on public.deniz_orders(table_label,created_at desc);
create index deniz_orders_status_recent on public.deniz_orders(status,created_at desc);
alter table public.deniz_menu_items enable row level security;
alter table public.deniz_staff_members enable row level security;
alter table public.deniz_restaurant_tables enable row level security;
alter table public.deniz_orders enable row level security;
alter table public.deniz_staff_calls enable row level security;
revoke all on public.deniz_menu_items,public.deniz_staff_members,public.deniz_restaurant_tables,public.deniz_orders,public.deniz_staff_calls from anon,authenticated;
grant select on public.deniz_menu_items to anon,authenticated;
grant select on public.deniz_orders,public.deniz_staff_calls to authenticated;
create function public.deniz_staff_access() returns boolean language plpgsql stable security definer set search_path='' as $$
begin if not exists(select 1 from public.deniz_staff_members where user_id=auth.uid()) then raise exception 'Staff access required'; end if; return true; end $$;
create policy deniz_menu_public on public.deniz_menu_items for select to anon using(available);
create policy deniz_menu_staff on public.deniz_menu_items for select to authenticated using(available or (select public.deniz_staff_access()));
create policy deniz_staff_self on public.deniz_staff_members for select to authenticated using(user_id=(select auth.uid()));
create policy deniz_tables_staff_read on public.deniz_restaurant_tables for select to authenticated using((select public.deniz_staff_access()));
create policy deniz_order_staff on public.deniz_orders for select to authenticated using((select public.deniz_staff_access()));
create policy deniz_call_staff_read on public.deniz_staff_calls for select to authenticated using((select public.deniz_staff_access()));
create function public.deniz_table_label(p_token uuid) returns text language sql stable security definer set search_path='' as $$
 select label from public.deniz_restaurant_tables where token=p_token and active
$$;
create function public.deniz_submit_order(p_items jsonb,p_token uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare tbl text; line jsonb; item public.deniz_menu_items; result jsonb:='[]'::jsonb; qty integer; opts jsonb; note text; o public.deniz_orders;
begin
 tbl:=public.deniz_table_label(p_token); if tbl is null then raise exception 'Invalid table QR'; end if;
 perform 1 from public.deniz_restaurant_tables where label=tbl and active for update;
 if not found then raise exception 'Invalid table QR'; end if;
 if jsonb_typeof(p_items)<>'array' or coalesce(jsonb_array_length(p_items),0) not between 1 and 30 or octet_length(p_items::text)>20000 then raise exception 'Invalid basket'; end if;
 if (select count(*) from public.deniz_orders where table_label=tbl and created_at>now()-interval '1 minute')>=5 then raise exception 'Please wait before submitting again'; end if;
 for line in select value from jsonb_array_elements(p_items) loop
  if coalesce(line->>'qty','') !~ '^([1-9]|1[0-9]|20)$' then raise exception 'Invalid quantity'; end if;
  qty:=(line->>'qty')::integer;
  select * into item from public.deniz_menu_items where id=line->>'id' and available;
  if not found then raise exception 'Dish unavailable'; end if;
  opts:=coalesce(line->'options','[]'::jsonb); note:=coalesce(line->>'request','');
  if jsonb_typeof(opts)<>'array' or jsonb_array_length(opts)>8 or char_length(note)>180 then raise exception 'Invalid options'; end if;
  if exists(select 1 from jsonb_array_elements_text(opts) v where not (case item.category when 'wrap' then v in ('Garlic','Spicy','Cocktail','Lettuce','Tomato','Onion','Chicken','Beef') when 'plate' then v in ('Rice','Fries','Bulgur') else false end)) then raise exception 'Invalid customization'; end if;
  if item.category='plate' and jsonb_array_length(opts)>1 then raise exception 'Choose one side'; end if;
  result:=result||jsonb_build_array(jsonb_build_object('id',item.id,'name',item.name,'price',item.price,'qty',qty,'options',opts,'request',note));
 end loop;
 insert into public.deniz_orders(table_label,items) values(tbl,result) returning * into o;
 return jsonb_build_object('id',o.id,'number',o.number);
end $$;
create function public.deniz_cancel_order(p_order uuid) returns void language plpgsql security definer set search_path='' as $$
begin update public.deniz_orders set status='cancelled' where id=p_order and status='pending' and created_at>now()-interval '20 seconds';if not found then raise exception 'Cancellation window closed'; end if; end $$;
create function public.deniz_call_staff(p_token uuid) returns void language plpgsql security definer set search_path='' as $$
declare tbl text;
begin tbl:=public.deniz_table_label(p_token);if tbl is null or tbl='takeaway' then raise exception 'Invalid table'; end if;
 insert into public.deniz_staff_calls(table_label) values(tbl) on conflict(table_label) where not resolved do nothing;
end $$;
create function public.deniz_advance_order(p_order uuid,p_status text) returns void language plpgsql security definer set search_path='' as $$
begin perform public.deniz_staff_access();
 update public.deniz_orders set status=p_status where id=p_order and ((status='pending' and p_status in ('accepted','denied')) or (status='accepted' and p_status in ('ready','denied')) or (status='ready' and p_status='done'));if not found then raise exception 'Invalid status change';end if;
end $$;
create function public.deniz_resolve_call(p_call uuid) returns void language plpgsql security definer set search_path='' as $$begin perform public.deniz_staff_access();update public.deniz_staff_calls set resolved=true where id=p_call;end $$;
create function public.deniz_save_menu_item(p_item jsonb) returns void language plpgsql security definer set search_path='' as $$
begin perform public.deniz_staff_access();
 if coalesce(length(p_item->>'id'),0) not between 1 and 80 or coalesce(length(p_item->'name'->>'fr'),0) not between 1 and 100 or coalesce(length(p_item->'name'->>'en'),0) not between 1 and 100 or octet_length(p_item::text)>5000 then raise exception 'Invalid dish'; end if;
 insert into public.deniz_menu_items(id,name,description,category,price,image,available,best_seller) values(p_item->>'id',p_item->'name',p_item->'description',p_item->>'category',(p_item->>'price')::numeric,p_item->>'image',(p_item->>'available')::boolean,coalesce((p_item->>'best_seller')::boolean,false))
 on conflict(id) do update set name=excluded.name,description=excluded.description,category=excluded.category,price=excluded.price,image=excluded.image,available=excluded.available,best_seller=excluded.best_seller;
end $$;
create function public.deniz_delete_menu_item(p_id text) returns void language plpgsql security definer set search_path='' as 'begin perform public.deniz_staff_access(); delete from public.deniz_menu_items where id=p_id; if not found then raise exception ''Dish not found''; end if; end;';
create function public.deniz_list_tables() returns jsonb language plpgsql security definer set search_path='' as $$
begin perform public.deniz_staff_access();return coalesce((select jsonb_agg(jsonb_build_object('label',label,'token',token) order by label) from public.deniz_restaurant_tables where active),'[]'::jsonb);end $$;
create function public.deniz_create_table(p_label text) returns jsonb language plpgsql security definer set search_path='' as $$
declare t public.deniz_restaurant_tables;
begin perform public.deniz_staff_access();insert into public.deniz_restaurant_tables(label) values(p_label) returning * into t;return jsonb_build_object('label',t.label,'token',t.token);end $$;
revoke execute on function public.deniz_staff_access(),public.deniz_table_label(uuid),public.deniz_submit_order(jsonb,uuid),public.deniz_cancel_order(uuid),public.deniz_call_staff(uuid),public.deniz_advance_order(uuid,text),public.deniz_resolve_call(uuid),public.deniz_save_menu_item(jsonb),public.deniz_delete_menu_item(text),public.deniz_list_tables(),public.deniz_create_table(text) from public,anon,authenticated;
grant execute on function public.deniz_table_label(uuid),public.deniz_submit_order(jsonb,uuid),public.deniz_cancel_order(uuid),public.deniz_call_staff(uuid) to anon,authenticated;
grant execute on function public.deniz_staff_access(),public.deniz_advance_order(uuid,text),public.deniz_resolve_call(uuid),public.deniz_save_menu_item(jsonb),public.deniz_delete_menu_item(text),public.deniz_list_tables(),public.deniz_create_table(text) to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('deniz-menu','deniz-menu',true,5242880,array['image/jpeg','image/png','image/webp']) on conflict(id) do update set public=true,file_size_limit=5242880,allowed_mime_types=excluded.allowed_mime_types;
create policy deniz_menu_public_read on storage.objects for select to public using(bucket_id='deniz-menu');
create policy deniz_staff_photo_upload on storage.objects for insert to authenticated with check(bucket_id='deniz-menu' and (select public.deniz_staff_access()));
create policy deniz_staff_photo_delete on storage.objects for delete to authenticated using(bucket_id='deniz-menu' and (select public.deniz_staff_access()));
commit;
