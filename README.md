# Tibb-e-Desi admin panel

The back office for the Tibb-e-Desi website: orders, customers, stock and content.
Built with Next.js, Tailwind CSS and Supabase.

## Set up

1. In the Supabase SQL editor, run `supabase/schema.sql`. It is safe to run again: it keeps your data and edits.
2. Install and configure:

   ```bash
   npm install
   cp .env.example .env.local
   ```

3. Fill in `.env.local`. Never put real keys in any other file: the service role key bypasses all database security rules.
   - `ADMIN_PASSWORD`: at least 12 characters (letters, numbers and dashes).
   - `SESSION_SECRET`: the output of `openssl rand -hex 32`. Changing it, or the password, signs everyone out.
4. Run `npm run dev` and open [http://localhost:3001](http://localhost:3001).

Set the same variables on your hosting provider.

## What it does

- **Dashboard**: what needs doing now, sales for 30 days, cash to collect, low stock.
- **Orders**: search, status, cash received, courier and tracking number, printed slip, WhatsApp draft, CSV export. Cancelling an order puts its stock back.
- **Customers**: added automatically from orders. Notes, tags, follow-up dates and order history.
- **Messages**: from the contact page, with WhatsApp, call and email replies.
- **Labels**: fill in each product's label, see it, and download it for printing.
- **Products and stock**, **Coupons**, **Journal**, **Subscribers**.
- **New-order alerts**: a phone notification for every order, turned on per device in Store settings. No keys to set: the database
  calls `/api/new-orders` through `alert_settings.url`, which must be this panel's own address.
- **Store settings**: phone, WhatsApp, address, hours and delivery fee shown on the website.

`supabase/schema.sql` is the same file in the website repository. Change both together.
