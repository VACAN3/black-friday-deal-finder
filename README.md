# DealHound — Real Black Friday Deals, Checked Today

[![Black Friday Deal Finder](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/c/black-friday-deal-finder-01)
[![Rank](https://make.fun/badge/black-friday-deal-finder-01/VACAN3/black-friday-deal-finder/rank.svg)](https://make.fun/c/black-friday-deal-finder-01)
[![Reward](https://make.fun/badge/black-friday-deal-finder-01/VACAN3/black-friday-deal-finder/reward.svg)](https://make.fun/c/black-friday-deal-finder-01)

A Black Friday deal finder with real prices, checked on Black Friday itself (November 27, 2026). 71 deals across 10 categories and 9 stores — every one with its sale price, usual price, discount, store link, check time, price source, and an honest verdict on whether it is really a bargain.

## What makes it different

- **Real, checked deals.** Every price was read on Nov 27, 2026 at its store or in a deals source that names the store (RedmondPie, 9to5Toys, AppleInsider, Benzinga, DealNews, Walmart.com). Each card shows when its price was checked and where it was read.
- **An honest verdict on every deal.** New low, great price, good price, or routine sale — with one line of evidence. Where a store's "was" price looked inflated against other stores, the verdict says so instead of celebrating the headline number.
- **Same product, several stores.** AirPods Pro 3, Beats Solo 4, the Switch 2 bundle and more are listed at every store we found them, with a one-click comparison table that highlights the cheapest.
- **A working finder, not a list.** Live search, category chips, store and discount filters, a new-lows-only toggle, and four sorts (best deal, biggest % off, lowest price, biggest $ saving).

## Run it

The site is plain static files under `app/` — no build step, no network loads, no cookies, no trackers. Serve `app/` with any static server:

```sh
node serve.ts        # serves app/ at http://localhost:8080
```

Or open `app/index.html` directly in a browser.

## Hand in

`main.ts` (Node 22, standard library only) copies `app/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `app/index.html` — page structure
- `app/style.css` — all styling (system fonts only)
- `app/deals.js` — the 71 checked deals and their sources
- `app/app.js` — rendering, filtering, sorting, cross-store comparison
- `main.ts` — the entry program
- `vendor/makefun-frontend.ts` — the kit's dossier library, unchanged
- `screenshots/` — renders of the site in a real browser

## License

MIT — see [LICENSE](LICENSE).
