# Deniz Kebab — independent restaurant preview

A responsive, bilingual restaurant website with its own charcoal-and-amber identity, inspired by the functionality of AliHaydar Dev. No live AliHaydar data, accounts, credentials, QR keys, or images were imported.

## Run locally
Serve the repository folder with `python3 -m http.server 8000`. Open `http://localhost:8000/` for the home page, `/order.html` for ordering, and `/admin.html` for staff. No build step.

## Demo (default)
- Menu filters/search, prices in CHF, 10 customer languages (FR, EN, DE, TR, AR, ES, IT, PT, RU, ZH), responsive mobile layout.
- Customization, flying-to-cart, quantities, table or takeaway choice, sample order and 20-second cancellation.
- Kitchen workflow pending → accepted → ready → done (or denied), staff calls and opt-in sound.
- Menu editing and table test links. Demo state is local to the browser and not a real kitchen service.
- All sample items/prices/photos are illustrative. There is no online payment.

## Connect a NEW Supabase project
Do not run this on AliHaydar's database. Obtain organization approval and create a dedicated Deniz project. Run `supabase/schema.sql` in that new project; it creates empty tables, protected RPCs and RLS policies. Verify with permission tests before use. Create staff users via Supabase Auth dashboard and assign their user IDs to `public.staff_members` with role owner/admin via the SQL editor. Disable public signup. In `assets/config.js` set ONLY the new project's URL and publishable key, never service-role key or password. Add verified Deniz dishes via the staff UI and create the table links. Distribute QR codes only on site. The authenticated staff session is in memory; sign in again after reloading. The app fails closed if the live backend is unavailable.

Live queue intentionally retains order records until a retention policy is agreed. It does not yet integrate physical kitchen printers, background push, reservations, QR image rendering, or worker-password management. Do not deploy for real guests until the data, consent/retention rules, order security, abuse protection, photo rights, business information and allergens are verified. No real live orders until a separate database is configured and tested.

## Hosting
Static files work on GitHub Pages or Hostinger without Node.js. Hostinger: create a NEW site/temporary domain, connect DenizKebab's `dev` branch or upload only frontend files (not the SQL). Do not overwrite AliHaydar. Demo can safely use sample data with blank config. Supabase is required for cross-device live ordering; GitHub Pages/Hostinger only hosts the UI.
