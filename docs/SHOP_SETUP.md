# Opening the farm shop

The shop (shop.html, product.html, cart.html, order.html, shop-admin.html on onlyfarms.tenshisystems.com) is live but
**closed**: people can browse 3,100 tractors, machines and livestock breeds (plus the Only Farms logo) and fill a cart, and checkout switches on by itself once the secrets below are
set on the shop's server. Nothing is stocked: Printful prints and ships each order, Stripe takes the payment, and the profit
is the difference. It is the Open Hangar shop ported to the farm, with its own server and its own Printful store.

- Server: the Cloudflare Worker **onlyfarms-shop** (`tools/shop-worker`), https://onlyfarms-shop.jcali0351.workers.dev,
  with its own D1 database `onlyfarms-shop`.
- Products: T-shirts, hoodies, mugs (white and black), fridge magnets, stickers, ornaments, posters, framed posters, canvas
  prints, jigsaw puzzles and the A Farm Year 2027 calendar, at the same prices as the train and hangar shops.

## 1. Printful: a store called "Only Farms"

1. In Printful: Stores → **Add store** → **Manual order platform / API**. Name it exactly **Only Farms**.
2. A token for the server:
   - If the train shop's token is an **account-level** token (it sees every store), you can use the same token here: the
     server picks the store named "Only Farms" by itself.
   - Otherwise go to developers.printful.com → **Your tokens** → **Create token**, give it access to the Only Farms store,
     scopes *orders*, *webhooks*, *shipping rates* (or all), and copy it (it's shown once).

## 2. Stripe (the same account as the train and hangar shops)

1. Developers → **API keys**: the same **Secret key** the train shop uses (`sk_live_…`) works.
2. Developers → **Webhooks** → **Add endpoint** (a new one; the other shops' endpoints stay as it is):
   - URL: `https://onlyfarms-shop.jcali0351.workers.dev/store/stripe`
   - Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`
   - Copy this endpoint's own **Signing secret** (`whsec_…`).

   Stripe sends every checkout event to both endpoints. Each shop only acts on its own orders and simply answers "received"
   to the other's, so nothing is fulfilled twice.

## 3. Put the secrets on the server

In PowerShell, from `tools\shop-worker` in this repo, run each line and type or paste the value at the prompt (never put
them in a file, and don't pipe them in: piping adds an invisible character):

```
npx.cmd wrangler secret put STRIPE_KEY
npx.cmd wrangler secret put STRIPE_WEBHOOK_SECRET
npx.cmd wrangler secret put PRINTFUL_KEY
npx.cmd wrangler secret put PRINTFUL_HOOK
npx.cmd wrangler secret put MODKEY
```

- PRINTFUL_HOOK: any long random string you make up (at least 16 letters and digits); it keeps Printful's notifications private.
- MODKEY: the password for shop-admin.html (make one up; it only opens the shop's order list).
- Optional, for order and shipping emails to customers: `npx.cmd wrangler secret put RESEND_KEY` (the Resend key the bridge
  site uses works). The sender is `Only Farms <shop@onlyfarms.tenshisystems.com>`; that domain must be verified in Resend,
  or set `MAIL_FROM` under `[vars]` in `wrangler.toml` to an address on a domain Resend has verified, and run `npx.cmd wrangler deploy`.
  Without RESEND_KEY the shop still works; customers see their order on its page and Stripe sends the receipt.

Check it: https://onlyfarms-shop.jcali0351.workers.dev/store/config should say `"open":true`. With an account-level token
the server uses the Printful store named "Only Farms"; to name it outright instead, put the store's id (the number in its
Printful dashboard address) in `npx.cmd wrangler secret put PRINTFUL_STORE`.

## 4. Switch on shipping notifications

Open https://onlyfarms.tenshisystems.com/shop-admin.html, enter the MODKEY and press **Register the Printful webhook**.
From then on the shop marks orders shipped and emails customers their tracking number.

## 5. Your first orders

Orders arrive at Printful as **drafts**: nothing is printed or charged until you confirm them, in Printful's Orders page or
with **Confirm for printing** in shop-admin.html. Check the first print files there (each is an SVG drawn by the server).
When you're happy, switch to automatic production by adding this to `tools/shop-worker/wrangler.toml` under `[vars]` and
running `npx.cmd wrangler deploy`:

```
STORE_CONFIRM = "auto"
```

## Good to know

- **Prices** are in `tools/build_store.py` (PRODUCTS, SHIRT_PRICE, HOODIE_PRICE). It refuses any price less than $5 above
  Printful's cost. After a change: `python tools/build_store.py`, `npx.cmd wrangler deploy` in tools/shop-worker, commit, push,
  and run `tools/cms_shop.js` in a tab signed in to the CMS (instructions at the top of that file).
- **Sales tax (Stripe Tax)** is calculated on every order from the shipping address, with a tax code per item (shirts and
  hoodies as clothing, everything else as general goods, and shipping). It uses the Stripe Tax settings and registrations
  you already have for the train and hangar shops. Until Tax is set up, orders go through without tax; `STRIPE_TAX = "0"` under
  `[vars]` turns it off.
- **The designs** are drawn from each record by `tools/store/art.src.js`: tractors (utility, row-crop, modern with a cab,
  four-wheel-drive, early steel-wheeled, hot-bulb), crawlers (with a dozer blade on the Caterpillar D series), steam
  engines, combines and forage harvesters, seven implements, crop-dusters, and twelve livestock species (cattle, water
  buffalo, horses, donkeys, sheep, goats, pigs, chickens, turkeys, ducks, geese, rabbits), in blueprint, line drawing and
  badge styles. Which drawing a record gets is decided in `machine()` and `catalog()` in tools/build_store.py. Customers
  can't upload pictures or words. After changing the art: `python tools/build_store.py`, bump `ART_V` in
  `tools/shop-worker/store.js`, deploy the Worker and run the installer.
- **The logo** (key `logo`) is sold on the T-shirt, hoodie, mugs, magnet and sticker only (`"logo": true` in PRODUCTS).
  Its print files are PNGs made from img/brand/only-farms-logo-white.png by tools/build_store.py (white on dark shirts and
  black mugs, the site's green elsewhere), bundled into the Worker and served at /store/logo/<name>.png.
- **Refunds and reprints**: refund in Stripe; ask Printful for a reprint of damaged or misprinted items.
