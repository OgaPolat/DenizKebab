# Deniz Kebab — connected restaurant system

Deniz now connects to live Supabase data using the same workflow pattern as AliHaydar: menu management, orders, kitchen statuses, table QR tokens, staff calls and menu-photo storage.

## Database placement
The Supabase Free organization already has its two active free projects (AliHaydar and Oga Portfolio), so a third project cannot be created without upgrading. To keep Deniz working without a paid upgrade, it uses its own prefixed tables and functions (`deniz_*`) inside the Oga Portfolio Supabase project. AliHaydar's project and data are untouched. Deniz images use a separate `deniz-menu` bucket; Portfolio images remain in `portfolio-images`.

This is logical separation inside one Postgres project, not a third independent Supabase project. The datasets, tables, policies and storage buckets are distinct.

## Live features
- Public menu from `public.deniz_menu_items`.
- Staff-only menu editing and photo upload.
- Orders and kitchen workflow in `public.deniz_orders`.
- Table QR tokens in `public.deniz_restaurant_tables`.
- Staff calls in `public.deniz_staff_calls`.
- Staff access in `public.deniz_staff_members`.
- Public food photos in the `deniz-menu` Storage bucket.
- No AliHaydar rows, accounts, secrets or customer data are copied.

## Initial staff setup
Create staff users in Supabase Auth, then add their Auth user UUID and role to `public.deniz_staff_members`. Keep public signup disabled. The website uses only the publishable key; never place a service-role key in frontend code.

## Safety
Demo menu entries and prices are illustrative. Verify Deniz's real menu, prices, opening details, allergens and table labels before real orders. Physical printer integration and background push notifications are not included.
