# onlyfarms-shop

The aircraft shop's server: a Cloudflare Worker with a D1 database (`onlyfarms-shop`). All routes are under `/store/*`
(see the comment at the top of `store.js`). Ported from the Open Hangar shop (`onlybridges-wall`, store.js).

- `worker.js` CORS, rate-limit visitor hash (SALT secret), moderator check (MODKEY), order emails (RESEND_KEY, optional)
- `store.js` config, print files, quote, checkout, Stripe and Printful webhooks, order status, admin
- `store.sql` the tables: `npx.cmd wrangler d1 execute onlyfarms-shop --remote --file=store.sql`
- `store-art.js`, `store-data.js` built by `python tools/build_store.py` (never edit them by hand)

Deploy: `npx.cmd wrangler deploy` from this folder. Setting up payments and printing: `docs/SHOP_SETUP.md`.
Never commit `.wrangler/` (its cache holds the account's email).
