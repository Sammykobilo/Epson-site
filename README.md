# Epson Centre

Epson Centre is a Next.js full-stack digital-product store for model-specific Epson printer adjustment programs. The project includes the public storefront, model catalogue, cart, Stripe, Paystack, M-Pesa Daraja, and NOWPayments checkout integrations, verified payment callbacks, private S3-compatible file delivery, email fulfillment, an administrator dashboard, and informational support pages.

Epson Centre is independent and is not affiliated with, endorsed by, or sponsored by Epson Corporation. Product names are trademarks of their respective owner.

Product cards and product pages use representative Epson printer photos by series; the pictured model is identified beside each photo and may differ from the catalog model. Photos are Creative Commons licensed and attributed next to each image. The maintenance workflows use original schematic illustrations, not official Epson product photographs. They are general visual aids, not screenshots or substitutes for the compatible utility's model-specific instructions.

## Printer photo credits

The following representative images are resized from Wikimedia Commons for display. Each image remains under its listed license.

- L series: [Epson ET-2550 printer](https://commons.wikimedia.org/wiki/File:Epson_ET-2550_printer.jpg), by Santeri Viinamäki, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- SX series: [Epson EP-803A 2](https://commons.wikimedia.org/wiki/File:Epson_EP-803A_2.jpg), by Mr.ちゅらさん, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- TX series: [Epson Stylus S22-3859](https://commons.wikimedia.org/wiki/File:Epson_Stylus_S22-3859.jpg), by Raimond Spekking, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- PX series: [Epson Stylus Photo R2000 Impresora 2014-03](https://commons.wikimedia.org/wiki/File:Epson_Stylus_Photo_R2000_Impresora_2014-03.jpg), by Pezgata, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

## Stack

- Next.js App Router, React, TypeScript
- PostgreSQL and Prisma
- Stripe Checkout, Paystack, M-Pesa Daraja STK Push, and NOWPayments invoices
- Private S3-compatible storage (AWS S3, Cloudflare R2, or equivalent)
- Resend transactional email
- bcrypt password verification and signed, HTTP-only admin sessions

## Requirements

- Node.js 20 or newer and npm
- PostgreSQL database
- Credentials for any payment providers you enable
- Resend account and a verified sender domain for email
- Private S3-compatible bucket and credentials

No ZIP files are included in this repository. Add only the legitimate product files supplied by the website owner through the protected admin dashboard.

## Local setup

1. Install dependencies:

   ```sh
   npm install
   ```

2. Start a local Prisma PostgreSQL development server and set `DATABASE_URL` in `.env`. Keep `.env` and `.env.local` out of source control; only `.env.example` is tracked.

   For this checkout, the local server is named `epson-centre`. Start it after a reboot with:

   ```sh
   npm exec -- prisma dev start epson-centre
   ```

   This local database is for development and sandbox testing, not production hosting.

3. Generate the Prisma client and create the database schema:

   ```sh
   npm run db:generate
   npm run db:migrate
   ```

4. Seed the 21 initial Epson model listings:

   ```sh
   npm run db:seed
   ```

   All products start at $10.00 USD. The seed does not add or fabricate digital files. Products cannot be checked out until a real ZIP or RAR file has been uploaded privately.

5. Configure administrator login:

   ```sh
   npm run admin:hash
   ```

   Set `ADMIN_EMAIL`, paste the generated bcrypt hash into `ADMIN_PASSWORD_HASH`, and set `ADMIN_SESSION_SECRET` to a random value with at least 32 characters. Set `DOWNLOAD_TOKEN_SECRET` to a different random value. Do not reuse secrets or commit them.

6. Start the site:

   ```sh
   npm run dev
   ```

   Visit <http://localhost:3000>. Run `npm test`, `npm run lint`, and `npm run build` to validate the code.

## Automated tests

Run `npm test` for checkout, payment callback, and download API tests. The suite mocks payment providers, PostgreSQL, email, and private storage, so it does not require provider credentials or a running database.

## Environment configuration

`NEXT_PUBLIC_SITE_URL` is the canonical origin used for metadata and email links. Use the deployed HTTPS origin in production.

### Database

Set `DATABASE_URL` to a PostgreSQL connection string. After changing `prisma/schema.prisma`, create a migration with `npm run db:migrate`; deploy existing migrations with `npm run db:deploy`.

### Payments and webhook

Configure `STRIPE_SECRET_KEY` with a Stripe test secret for local development. Set `STRIPE_WEBHOOK_SECRET` to the signing secret from the webhook endpoint configured to receive Stripe Checkout events:

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`

For local webhook testing, install Stripe CLI and run:

```sh
stripe listen --forward-to localhost:3000/api/payments/webhook
```

Use the CLI-provided signing secret as `STRIPE_WEBHOOK_SECRET`. The server checks the webhook signature, order reference, amount, currency, payment state, and duplicate processing before fulfillment. Do not treat a browser redirect as proof of payment.

To enable Paystack, set `PAYSTACK_SECRET_KEY` using a test key locally and a live key in production. Configure the Paystack webhook URL as `https://your-site.example/api/payments/paystack/webhook` and subscribe to `charge.success`. The server validates the webhook signature, independently verifies the transaction with Paystack, and checks its reference, amount, and USD currency before fulfillment. Do not treat the browser redirect as proof of payment.

To enable M-Pesa, set the Daraja consumer key/secret, shortcode, and passkey. The server fetches a current USD-to-KES rate from the public ExchangeRate-API before each M-Pesa checkout and stores the quoted KES amount with the payment; if the service is unavailable or its rate is stale, checkout fails closed. Choose `MPESA_TRANSACTION_TYPE` to match your PayBill or Buy Goods shortcode and switch `MPESA_ENVIRONMENT` to `production` only with live credentials. The app builds a unique callback URL under `/api/payments/mpesa/callback/`; `NEXT_PUBLIC_SITE_URL` must be publicly reachable by Safaricom (use an HTTPS tunnel for local tests). The customer must approve the prompt on their phone; only the matching callback amount can trigger fulfillment.

To enable NOWPayments, set `NOWPAYMENTS_API_KEY` and `NOWPAYMENTS_IPN_SECRET`; `NOWPAYMENTS_PUBLIC_KEY` is optional and is not used for server-side invoice creation or IPN verification. Select `sandbox` for test credentials or `production` for live credentials using `NOWPAYMENTS_ENVIRONMENT`, and configure the provider IPN callback to `/api/payments/nowpayments/ipn` on your public HTTPS site. The IPN signature, payment status, amount, currency, and order reference are verified before fulfillment.

The checkout page displays only providers whose credentials are configured. M-Pesa and NOWPayments refunds are not automated: initiate those in the provider dashboard, then contact support to revoke download access after confirming the refund.

### Email

Set `RESEND_API_KEY` and a verified `EMAIL_FROM` sender. Orders are marked paid independently from email delivery; a failed email is surfaced as `EMAIL_FAILED` and an administrator can resend it without charging the customer again.

### Private storage

Create a private S3-compatible bucket and set `STORAGE_BUCKET`, `STORAGE_REGION`, `STORAGE_ACCESS_KEY`, and `STORAGE_SECRET_KEY`. Set `STORAGE_ENDPOINT` only when your provider requires a custom endpoint (for example, an R2 endpoint). Do not make the bucket public. The admin upload endpoint accepts ZIP and RAR files up to 100 MB and stores them under server-generated private keys. Known shared archive filenames are assigned to every listed model using one stored copy. Downloads use short-lived signed storage URLs behind random, hashed, expiring application tokens.

Upload each actual archive from `/admin`, selecting a product named in a shared archive's filename. Uploading another archive for a mapped model replaces its current file. The product record controls the file mapping; client input never chooses a storage key. The initial download policy is three successful download requests and seven days, adjustable per product in the database. Admin email resend issues a replacement token and resets the prior link.

## Admin dashboard

Open `/admin` and sign in with `ADMIN_EMAIL` and the password matching `ADMIN_PASSWORD_HASH`. The dashboard currently supports:

- Sales, order, and download summary metrics
- Product price changes
- Private ZIP/RAR upload and replacement
- Blog post creation, editing, SEO fields, related printer models, and publish/draft controls
- Recent order status
- Delivery email resend for paid orders
- Refund initiation with future download access revocation

The blog editor stores plain-text paragraphs and accepts featured-image paths only from `public/blog-images/`; the image itself must be added to the deployed project separately. Existing editorial guides remain available as static fallback content. Apply the included migration with `npm run db:deploy` before using blog management.

## Important runtime boundaries

- Payment, email, database, and private storage integrations require real provider credentials. Without them, checkout and delivery remain unavailable by design.
- Product archives are owner-supplied; this project does not fabricate programs.
- The product catalogue and editorial guides include initial seed/static site content. Keep technical instructions aligned with the exact supplied utility and printer model.
- Admin sessions use secure, HTTP-only, SameSite=Strict cookies; HTTPS is required in production.
- This project does not currently include application-level rate limiting. Configure edge/WAF rate limits for `/api/admin/login`, `/api/checkout`, `/api/contact`, and `/api/download/*` before exposing a production deployment.
- Review legal policies for the jurisdictions in which the store operates before launch.

## Database tools

```sh
npm run db:generate
npm run db:migrate
npm run db:deploy
npm run db:seed
npm run db:studio
```

## Production deployment

1. Deploy the Next.js app to a Node.js-compatible host with HTTPS.
2. Provision managed PostgreSQL, configure `DATABASE_URL`, and run `npm run db:deploy`.
3. Configure the selected production payment providers, webhook/IPN secrets, Resend, and private object storage credentials in the host's secret manager. Set the M-Pesa exchange rate and production environments explicitly where applicable.
4. Set a public HTTPS `NEXT_PUBLIC_SITE_URL`, strong independent admin/download signing secrets, and an admin email/password hash.
5. Seed the database once, sign into `/admin`, set product prices, and upload each actual archive. Known shared filenames assign their file to all models they list.
6. Configure each enabled provider's webhook/IPN callbacks and edge rate limiting. Test successful, failed, cancelled, duplicate-callback, email-failure, refund, expired-link, and download-limit flows in provider test mode.
7. Run `npm run lint`, `npm run build`, and `npm run db:deploy` before deployment. Verify backups, monitoring, provider alerts, and privacy/legal obligations for the chosen host and market.

## Available pages

- `/` storefront
- `/products` catalogue with model search, series filter, and sorting
- `/printer-models` model directory
- `/<model>-resetter` model-specific product page
- `/how-to-reset-epson-printers` general reset guidance
- `/blog` and published guides under `/blog/<slug>` (including three initial static fallback guides)
- `/faq`, `/contact`, `/about`
- `/cart`, `/checkout`, `/order-success`
- `/admin`
- `/privacy`, `/terms`, `/refund-policy`, `/digital-delivery`, `/disclaimer`
