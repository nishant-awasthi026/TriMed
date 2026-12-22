# Backend

Node.js + Express + SQLite. Owners save details and stock from the admin panel, the server saves them in the database, builds the public JSON files from the database and uploads them to the CDN. Customers only ever read those files.

## Run it

```
npm install
cp .env.example .env      # then fill JWT_SECRET and ADMIN_KEY with long random strings
npm run dev               # http://localhost:4000
npm test                  # 35 tests, uses a temp database
npm run seed              # 60 demo shops for /insight (local only)
```

The database file is created in `../database/data/` on first start. In development the "CDN" is the `cdn-local/` folder, served at `/cdn`.

## Folders (MVC)

```
src/
|-- server.js            starts the server
|-- app.js               middleware order, routes, static files
|-- config/config.js     reads .env
|-- routes/              url -> middleware -> controller
|-- controllers/         read the request, call a service, send the reply
|-- services/            business logic (publish, photos, qr, stock changes)
|-- models/              all SQL lives here
|-- middleware/          checkLogin, checkAdminKey, loginLimiter, adminLimiter, validate, upload, errorHandler
|-- validators/          zod rules for each request body
|-- utils/               db.js, token.js, password.js, AppError.js, storeId.js, time.js
tests/api.test.js
scripts/seed-demo.js     demo shops for local testing (refuses to run in production)
```

## Endpoints

| Method | Path | Login | What |
|---|---|---|---|
| POST | `/api/stores` | admin key | Create a store + its QR (onboarding) |
| GET | `/api/stores/stuck` | admin key | Stores whose website file is not updated yet |
| POST | `/api/login` | no | Store id + password, sets the JWT cookie (21 days) |
| POST | `/api/logout` | yes | Clears the cookie |
| GET | `/api/details` | yes | Tab 1: saved details, photo links, needsPublish |
| POST | `/api/details` | yes | Tab 1: save details, publish `<id>-details.json` |
| POST | `/api/photos/:kind` | yes | `pharmacist` or `storefront`, form field `photo`, max 5 MB |
| GET | `/api/stock` | yes | Tab 2: medicines with ids, needsPublish |
| POST | `/api/stock/changes` | yes | Tab 2: `{ added, updated, removed }` in one request |
| GET | `/api/qr` | yes | Tab 3: QR image link and site link |
| POST | `/api/publish` | yes | Retry button: publish files that failed before |
| GET | `/api/insights` | admin key | Numbers for the founder page (no private fields) |
| GET | `/insight` | no | Founder page; asks for the admin key, not indexed |
| GET | `/:storeId` | no | Customer website (same template for every shop) |

Every error reply is `{ "error": "message" }`.

## Create a store (onboarding)

```
curl -X POST http://localhost:4000/api/stores \
  -H "Content-Type: application/json" \
  -H "x-admin-key: YOUR_ADMIN_KEY" \
  -d "{\"storeId\":\"nishant026\",\"password\":\"Sanj@2026\"}"
```

## Rules the code follows

1. **Store id comes from the JWT only.** No endpoint reads it from the body or url. Every query has `WHERE store_id = ?` with the logged in store, including update and delete by medicine id.
2. **Database first, then the file.** Save + set `needs_publish = 1` together, build the JSON with one SQL query, upload (3 tries, 5 s limit each), then set it back to 0.
3. **Public files only have public columns.** `qty` and `password_hash` are never selected for a file.
4. **No background jobs.** The server only works when someone presses a button.

## Production

Set `NODE_ENV=production`, `STORAGE_DRIVER=s3` and the `S3_*` values (Cloudflare R2 works). On the bucket, add a CORS rule that allows `GET` from your site's domain, or the website cannot read the JSON files.
