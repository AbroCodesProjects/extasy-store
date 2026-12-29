# Extasy — Streetwear (NGN + Bachs)

**Tagline:** somewhere between chaos and euphoria  
**Currency:** Nigerian Naira (₦)  
**Payments:** Bachs.io (secure hosted checkout)

## What’s included

- Storefront in **Naira** only
- **No demo products** — catalog is empty until you add items in Admin
- Header centered **logo.svg**
- User auth + Admin dashboard
- Multi-color product images
- **Bachs payment flow**
  1. Customer places order → order saved as `pending`
  2. Redirect to Bachs hosted checkout (NGN card / bank transfer / OPay)
  3. Webhook confirms payment → order becomes `paid`
  4. Confirmation page shows success **only after** confirmation
- Admin tracks revenue, pending payments, orders

## Setup

### 1. Database
Provision a MySQL database with the application's tables, then set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` in `server/.env`. Use `server/.env.example` as a template. Never commit real database credentials or administrator passwords.

### 2. Bachs API key
1. Sign up at [bachs.io](https://bachs.io) / open Developer Portal  
2. Create a **sandbox** key (`sk_sandbox_...`)  
3. Enable NGN methods (NGN_CARD, NGN_BANK_TRANSFER, NGN_OPAY) in checkout settings  
4. Put the key in `server/.env`:

```
BACHS_API_KEY=replace_with_sandbox_key
BACHS_BASE_URL=https://sandbox-api.bachs.io
BACHS_WEBHOOK_SECRET=   # optional, for signature verify
FRONTEND_URL=http://localhost:5173
```

For live: use `sk_live_...` and `https://api.bachs.io`.

### 3. Webhook (required for reliable confirmation)
In Bachs dashboard → Webhooks → add endpoint:

```
POST https://YOUR_API_DOMAIN/api/orders/webhook/bachs
```

Subscribe to `collection.succeeded` / `checkout.completed` (or equivalent success events).

### 4. Run

```bash
# API
cd server && npm install && npm run dev

# Frontend
cd .. && npm install && npm run dev
```

### 5. Deploy

Deploy the frontend and API as separate services if your host supports both:

- **Frontend:** run `npm ci` and `npm run build` from the repository root, then serve `dist`. Set `VITE_API_URL` to the public API URL ending in `/api`.
- **API:** set the working directory to `server`, run `npm ci`, `npm run build`, then `npm start`. Configure the database, JWT, Bachs, `CLIENT_URL`, and `FRONTEND_URL` values from `server/.env.example` in the host's secret/environment settings.
- Set the Bachs webhook to `https://YOUR_API_DOMAIN/api/orders/webhook/bachs`.
- Product uploads can use a separate VPS media host over SFTP. See [server/vps-media/README.md](./server/vps-media/README.md) for setup; set the `MEDIA_SFTP_*` variables and `MEDIA_PUBLIC_URL` on the API service.
- The admin can replace existing product images when repairing moved or missing image files.

### 6. Go live checklist
- [ ] Add products via `/admin` (prices in ₦)
- [ ] Set real `BACHS_API_KEY` (live)
- [ ] Point webhook to production API URL
- [ ] HTTPS on both frontend and API
- [ ] Rotate JWT secret & DB password

## Payment security model

| Step | Behavior |
|------|----------|
| Checkout | Creates DB order `pending`, then Bachs session |
| User pays | On Bachs-hosted page only |
| Return URL | Confirmation page **polls** order status |
| Webhook | Marks order `paid` only on success event |
| Success UI | Shown **only** when status is paid |

Never trust the browser alone — confirmation always comes from Bachs → your server.

## Admin
`/admin` → Overview (revenue in ₦), Products, Add product (multi-color images), Orders, Users, Payments.
https://huggingface.co/warmshao/FasterLivePortrait-windows/resolve/main/FasterLivePortrait-windows-20241228.zip
