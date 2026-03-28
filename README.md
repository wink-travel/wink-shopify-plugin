# Wink Travel — Shopify App

Integrates [Wink Travel](https://wink.travel) web components into any Shopify store.
Merchants can embed inventory layouts, search widgets, booking carts, itineraries, and
guest account views directly from the Shopify theme editor — no code edits required.

---

## Table of contents

1. [Prerequisites](#prerequisites)
2. [Create a Shopify Partner account and app](#create-a-shopify-partner-account-and-app)
3. [Local setup](#local-setup)
4. [Running tests](#running-tests)
5. [How the App Embed Block works](#how-the-app-embed-block-works)
6. [Available theme blocks](#available-theme-blocks)
7. [Deploy](#deploy)
8. [Submit to the Shopify App Store](#submit-to-the-shopify-app-store)

---

## Prerequisites

| Tool | Minimum version | Install |
|------|----------------|---------|
| Node.js | 20.x LTS | [nodejs.org](https://nodejs.org) |
| npm | 10.x | bundled with Node 20 |
| Shopify CLI | 3.x | `npm install -g @shopify/cli` |
| Shopify Partner account | — | [partners.shopify.com](https://partners.shopify.com) |

You also need a **Wink Travel API credential pair** (Client ID + Client Secret).
Obtain these from the [Wink Partner Portal](https://wink.travel).

---

## Create a Shopify Partner account and app

1. Go to [partners.shopify.com](https://partners.shopify.com) and sign up for a free
   Partner account.
2. In the Partner Dashboard, click **Apps → Create app → Create app manually**.
3. Enter a name (e.g. "Wink Travel") and click **Create**.
4. On the app overview page, note your **API key** and **API secret key** — you will
   need these in the next section.
5. Under **App setup → URLs**, set the App URL and Allowed redirect URLs to the tunnel
   URL that `shopify app dev` will print (e.g. `https://abc123.trycloudflare.com`).
   You can update these later.
6. Under **App setup → Access scopes**, add `write_themes` and `read_themes`.

---

## Local setup

### 1. Clone and install dependencies

```bash
git clone https://github.com/your-org/wink-shopify-plugin.git
cd wink-shopify-plugin/app
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` and fill in your Shopify API key, secret, and app URL:

```dotenv
SHOPIFY_API_KEY=your_api_key
SHOPIFY_API_SECRET=your_api_secret
SHOPIFY_APP_URL=https://your-tunnel-url.trycloudflare.com
DATABASE_URL="file:./dev.db"
```

### 3. Set up the database

```bash
npm run prisma:migrate   # Creates dev.db and runs migrations
# or on a first install:
npm run setup
```

### 4. Start the development server

From the **project root** (not the `app/` directory):

```bash
shopify app dev
```

Shopify CLI will:
- Start a Cloudflare tunnel and print the tunnel URL.
- Update `shopify.app.toml` with the correct URLs.
- Open the app in your development store.

> **Tip:** Copy the tunnel URL into your `.env` as `SHOPIFY_APP_URL` and into the
> Partner Dashboard under **App setup → URLs** to avoid redirect errors.

---

## Running tests

Tests live in `app/app/__tests__/` and use [Vitest](https://vitest.dev/) for the backend
and [@testing-library/react](https://testing-library.com/react) for components.

```bash
# Inside the app/ directory
cd app

# Run all tests once
npm test

# Watch mode
npm run test:watch

# Coverage report (target: ≥ 80 %)
npm run test:coverage
```

---

## How the App Embed Block works

The **Wink App Embed** (`extensions/wink-embed/`) is a Shopify
[App Embed Block](https://shopify.dev/docs/themes/architecture/blocks/app-blocks#app-embed-blocks).
It is the **recommended** installation method because:

- It injects `elements.js` and `styles.css` from the Wink CDN into every page of the
  storefront without the merchant editing any theme code.
- It renders `<wink-app-loader>` which bootstraps the Wink SDK.
- Merchants enable it once in **Online Store → Themes → Customize → App embeds** and it
  persists across theme updates.
- Disabling is a one-click toggle — no leftover code in the theme.

### How the Client ID is exposed to Liquid

When a merchant saves their Wink credentials in the app admin, the Remix app:

1. Validates the credentials against `https://iam.wink.travel/oauth2/token`.
2. Stores `clientId` and `clientSecret` in the `WinkCredentials` Prisma table (server-side only).
3. Writes `clientId` to a shop metafield (`namespace: wink`, `key: client_id`) so that
   Liquid can read it via `{{ shop.metafields.wink.client_id }}`.

The **Client Secret is never sent to the browser or stored in Liquid**.

---

## Available theme blocks

All blocks require the **Wink App Embed** to be enabled.
Add them in **Online Store → Themes → Customize**.

| Block | Element | Purpose |
|-------|---------|---------|
| Wink Content Loader | `<wink-content-loader>` | Display a specific inventory layout |
| Wink Lookup | `<wink-lookup>` | Property / inventory lookup widget |
| Wink Search | `<wink-search>` | Full search with filters |
| Wink Account | `<wink-account>` | Guest profile, bookings, wishlist |
| Wink Itinerary | `<wink-itinerary>` | Day-by-day travel itinerary |
| Wink Cart | `<wink-cart>` | Booking cart and checkout |

---

## Deploy

### Build for production

```bash
cd app
npm run build
```

### Deploy using Shopify CLI

From the project root:

```bash
shopify app deploy
```

This command:
1. Builds the Remix app.
2. Deploys all theme extensions to Shopify.
3. Updates `shopify.app.toml` with production URLs.

### Hosting the Remix app

The Remix Node.js server must be hosted on a platform that supports long-running
Node processes with HTTPS, for example:

- **Fly.io** — `fly launch` from the `app/` directory.
- **Railway** — connect the GitHub repo and set env vars in the dashboard.
- **Heroku** — `heroku create` and set config vars.
- **Cloud Run / App Engine** — build a Docker image from `app/Dockerfile` (create one
  following standard Remix Node.js Docker guides).

Set the `SHOPIFY_APP_URL` environment variable to your production URL, then re-run
`shopify app deploy` to update the Partner Dashboard.

---

## Submit to the Shopify App Store

1. **Test on a development store** — install the app, configure credentials, and verify
   all six theme blocks render correctly.
2. **Complete the app listing** in the Partner Dashboard under **Distribution → Submit
   app for review**:
   - App name, description, screenshots, pricing model.
   - Privacy policy URL.
   - Required permissions justification.
3. **Pass the Shopify App Review checklist**:
   - App must use the OAuth install flow (handled by `@shopify/shopify-app-remix`).
   - All API calls must be authenticated.
   - No access to data beyond declared scopes.
   - GDPR webhooks implemented (mandatory for App Store apps).
4. **Submit for review** — Shopify reviews the app within 5–10 business days.

> For GDPR compliance, add webhook handlers for
> `customers/redact`, `customers/data_request`, and `shop/redact` routes before
> submitting to the App Store.
