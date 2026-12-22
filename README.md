<p align="center">
  <img src="frontend/admin/public/static/trimed-logo.png" alt="TriMed logo" width="96">
</p>

<h1 align="center">TriMed</h1>

<p align="center">
  <b>Medical Shop Website Generation</b><br>
  A verified website for every medical shop: licence, pharmacist and live medicine stock on one page, with a QR poster for the counter.
</p>

<p align="center">
  <img src="docs/media/banner.png" alt="TriMed: a website for every medical shop" width="100%">
</p>

<p align="center">
  <img alt="Node.js 20+" src="https://img.shields.io/badge/Node.js-20%2B-339933?logo=nodedotjs&logoColor=white">
  <img alt="Express 5" src="https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white">
  <img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white">
  <img alt="Tailwind CSS 3" src="https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white">
  <img alt="SQLite" src="https://img.shields.io/badge/SQLite-WAL-003B57?logo=sqlite&logoColor=white">
  <img alt="Tests: 35 passing" src="https://img.shields.io/badge/tests-35_passing-2E7D32">
  <img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue">
</p>

---

## Demo

<p align="center">
  <img src="docs/media/demo.gif" alt="Demo: a shop signs up, customers check the licence and stock, the owner updates stock, the QR poster, the founder insight page" width="100%">
</p>

1. A shop signs up and gets its own website at `/<shop-id>`.
2. Customers see the drug licence, the registered pharmacist and today's stock.
3. The owner updates stock with one tap per medicine.
4. The owner prints an A4 QR poster (English + Hindi) for the counter.
5. The founder sees every shop on a map of India at `/insight`.

## Screenshots

**Shop website** (what customers see after scanning the QR)

<img src="docs/media/shop-website.png" alt="Shop website: licence, stock and contact tabs" width="100%">

**Owner dashboard** (three tabs: Medicines, Shop details, QR & link)

<img src="docs/media/dashboard.png" alt="Owner dashboard: medicines, shop details, QR" width="100%">

**Landing page**

<table>
  <tr>
    <td width="78%"><img src="docs/media/landing.png" alt="Landing page on desktop"></td>
    <td width="22%"><img src="docs/media/landing-mobile.png" alt="Landing page on mobile"></td>
  </tr>
</table>

**A4 counter poster and founder insight page**

<table>
  <tr>
    <td width="40%"><img src="docs/media/poster.png" alt="A4 QR poster in English and Hindi"></td>
    <td width="60%"><img src="docs/media/insight.png" alt="Insight page: map of India, growth and activity charts"></td>
  </tr>
</table>

The insight screenshot uses demo data from `npm run seed`.

## Features

**For customers**
- One page per shop: drug licence, registered pharmacist, opening hours, address, call and WhatsApp buttons.
- Searchable medicine list with In stock / Low / Out of stock and the date of the last update.
- English and Hindi, text size controls, high contrast mode and a "Listen" (read aloud) button.

**For shop owners**
- Mobile-first dashboard with three tabs: Medicines, Shop details, QR & link.
- One tap per medicine to change stock, many changes saved in one request.
- "Nothing changed" button for the weekly stock confirmation.
- A4 QR poster generated in the browser, in English and Hindi.

**For the founder (`/insight`)**
- Shops on a map of India, sized by number of shops per city.
- Sign-ups per week, shop journey (signed up to live to updated), stock freshness, stock status, medicines per shop, profile completion, most common missing fields and most listed medicines.
- Protected by the admin key with rate limiting, never indexed by search engines.

## How it works

```
Owner dashboard  --(JWT cookie)-->  Express API  -->  SQLite (source of truth)
                                         |
                                         +--> builds <shop>-details.json and <shop>-stock.json
                                         +--> uploads them to the CDN (local folder or S3 / R2)

Customer scans QR  -->  /<shop-id>  -->  one static template reads the JSON files from the CDN
```

- **Database first, then the file.** A save writes to SQLite and marks the shop as `needs_publish`. The public JSON is rebuilt with one query, uploaded with retries, then the flag is cleared. A "Retry" button covers failed uploads.
- **The shop id comes only from the JWT.** No endpoint takes it from the URL or body, and every query is scoped with `WHERE store_id = ?`.
- **Public files contain public columns only.** Password hashes and internal fields are never selected for a file.
- **Customers never hit the database.** Every shop website is the same static template plus two JSON files on the CDN.

More detail: [backend](backend/README.md), [database (indexes and benchmarks)](database/README.md), [frontend](frontend/README.md).

## Tech stack

| Part | Tools |
|---|---|
| Backend | Node.js, Express 5, better-sqlite3 (WAL), JWT in an HttpOnly cookie, bcryptjs, zod, helmet (strict CSP), express-rate-limit, sharp, qrcode |
| Storage | Local folder in development, S3-compatible bucket (Cloudflare R2 / AWS S3) in production |
| Frontend | React 19, Vite 8 (multi-page build), Tailwind CSS 3 |
| Tests | node:test + supertest (35 API tests on a temporary database) |

## Folder structure

```
TriMed/
|-- backend/            Express API (MVC): routes, controllers, services, models, middleware
|   |-- scripts/        seed-demo.js (demo shops for /insight, local only)
|   |-- tests/          API tests
|   `-- docs/           architecture notes
|-- database/           schema.sql, indexes, benchmark and results
|   `-- data/           SQLite file is created here (not committed)
|-- frontend/
|   |-- admin/          landing page (/), owner dashboard (/admin), insight page (/insight)
|   |-- site/           the shop website template (/<shop-id>)
|   `-- shared/         code used by both apps (A4 poster drawing)
`-- docs/media/         images used in this README
```

## Setup

**Needs:** Node.js 20 or newer.

```bash
git clone https://github.com/nishant-awasthi026/TriMed.git
cd TriMed

# 1. install
cd backend && npm install && cd ..
cd frontend/admin && npm install && cd ../..
cd frontend/site && npm install && cd ../..

# 2. settings
cd backend
cp .env.example .env
# open .env and set JWT_SECRET and ADMIN_KEY to long random strings

# 3. build the two frontends (the backend serves the built files)
cd ../frontend/admin && npm run build
cd ../site && npm run build

# 4. start
cd ../../backend
npm start                # http://localhost:4000
```

The SQLite database is created in `database/data/` on first start.

**Open**

| Page | URL |
|---|---|
| Landing page and sign up | http://localhost:4000/ |
| Owner dashboard | http://localhost:4000/admin |
| A shop's website | http://localhost:4000/&lt;shop-id&gt; |
| Founder insight | http://localhost:4000/insight (enter your `ADMIN_KEY`) |

**Demo data and tests**

```bash
cd backend
npm run seed             # adds 60 demo shops (password Demo@12345); npm run seed -- --clear removes them
npm test                 # 35 API tests on a temporary database
```

**Frontend development** (hot reload, API calls go to the backend on port 4000)

```bash
cd frontend/admin && npm run dev
cd frontend/site && npm run dev
```

**Production:** set `NODE_ENV=production`, `STORAGE_DRIVER=s3` and the `S3_*` values in `.env`. The bucket needs a CORS rule that allows `GET` from your site's domain.

## License

[MIT](LICENSE)
