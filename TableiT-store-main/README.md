# TableiT

A full digital-goods storefront: browse, add to cart, pay with Flutterwave (card,
bank transfer or USSD), no customer account required, and an **admin dashboard**
where you add/edit/hide products and pricing without touching code.

Stack: Next.js 14 (App Router) + TypeScript + Tailwind + Prisma + Postgres.

---

## What's included

- **Storefront** (`/`) — product grid, cart drawer, checkout, in the wood/brass "everything's
  on the table" look.
- **Admin dashboard** (`/admin`) — password-protected. Add, edit, price, and hide products;
  upload a file or paste a download URL.
- **Checkout** — cart totals are recomputed server-side from the database (never trusted
  from the browser), a Flutterwave inline payment modal opens, and the transaction is
  verified twice: once right after payment for instant feedback, and again via a
  **Flutterwave webhook** as the source of truth. Only a verified, matching payment
  unlocks the download.
- **Delivery** — after a confirmed payment, the buyer sees their download links immediately
  and also gets them by email. Links are per-order random tokens (`/api/download/:token`)
  that only work once the order is marked PAID — nothing is downloadable before payment.

---

## 1. Get your keys

You'll need, all free to start:

1. **A Postgres database** — [Vercel Postgres](https://vercel.com/storage/postgres),
   [Neon](https://neon.tech), or [Supabase](https://supabase.com) all have free tiers.
   Copy the connection string.
2. **A Flutterwave account** — [flutterwave.com](https://flutterwave.com). From
   Settings → API, copy your **Public Key** and **Secret Key** (use the TEST keys while
   you set things up).
3. **An SMTP email account** — e.g. a Gmail address with an
   [App Password](https://myaccount.google.com/apppasswords), or any SMTP provider
   (Zoho, SendGrid, etc.) you already have.
4. *(Optional)* A [Vercel Blob](https://vercel.com/storage/blob) store if you want to
   upload product files directly from the admin dashboard instead of pasting a link.

## 2. Configure environment variables

Copy `.env.example` to `.env` and fill it in:

```bash
cp .env.example .env
```

Every variable is explained inline in that file. At minimum you need `DATABASE_URL`,
the two Flutterwave keys, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, and the `SMTP_*` values.

## 3. Run it locally

```bash
npm install
npx prisma db push      # creates the tables in your database
npx prisma db seed      # adds 3 starter products you can edit from /admin
npm run dev
```

Visit `http://localhost:3000` for the shop, and `http://localhost:3000/admin` to log in
with your `ADMIN_PASSWORD` and manage products.

Flutterwave's TEST mode gives you fake card numbers to test a full purchase — see
their docs for the current test card. Nothing is charged in test mode.

## 4. Put it on GitHub and deploy (Vercel)

```bash
git init
git add .
git commit -m "TableiT storefront"
gh repo create tableit --source=. --public --push   # or push to a repo you made on github.com
```

Then on [vercel.com](https://vercel.com):

1. **Import** the GitHub repo.
2. Add all the same environment variables from your `.env` file under
   Project → Settings → Environment Variables (set `NEXT_PUBLIC_SITE_URL` to your real
   `https://yourdomain.vercel.app` once you know it).
3. Deploy. Vercel runs `prisma generate` automatically via the `postinstall` script.
4. Run `npx prisma db push` once against your production `DATABASE_URL` (from your own
   machine, pointing at the production connection string) to create the tables there too,
   then `npx prisma db seed` if you want the starter products.

## 5. Turn on the payment webhook (important)

The webhook is what makes payments trustworthy even if a buyer closes their tab right
after paying. In your Flutterwave dashboard → Settings → Webhooks:

- **URL:** `https://yourdomain.vercel.app/api/webhook/flutterwave`
- **Secret hash:** any long random string — paste the same string into your
  `FLW_SECRET_HASH` environment variable.

## 6. Go live

Once you've tested a full purchase in TEST mode, switch `NEXT_PUBLIC_FLW_PUBLIC_KEY` and
`FLW_SECRET_KEY` to your **live** keys from the Flutterwave dashboard, redeploy, and
you're taking real payments.

---

## Managing products

Everything — name, description, price, currency, the little two-letter monogram on the
card, and the file people download — is editable from `/admin`. No code changes, no
redeploy needed. "Hide" keeps a product's order history intact but removes it from the
shop; there's no hard delete, so past buyers' download links never break.

## How a purchase actually works

1. Buyer adds items, enters their email, hits **Pay**.
2. The app recalculates the total from the database and creates a `PENDING` order.
3. Flutterwave's checkout modal opens for the exact amount.
4. On payment, the app verifies the transaction directly with Flutterwave's API
   (never trusting the browser) and — separately — Flutterwave also calls your webhook
   to confirm it server-to-server. Either path can mark the order `PAID`; both are
   idempotent, so there's no double-processing.
5. The buyer sees their download links immediately, and the same links are emailed to them.
6. Each download link only resolves if its order is `PAID`.
