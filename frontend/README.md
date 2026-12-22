# Frontend

Two Vite + React apps. The backend serves both builds.

```
frontend/
  admin/   landing page (/) + shop owner dashboard (/admin) + founder insight (/insight)
  site/    customer website template, one build for every shop (/<shop id>)
  shared/  A4 poster drawing, used by both apps
```

## Run

```
cd admin && npm install && npm run build
cd ../site && npm install && npm run build
cd ../../backend && npm start      # http://localhost:4000
```

For live editing: keep the backend running, then `npm run dev` in `admin` or `site`
(the dev server sends /api and /cdn to the backend). For the site, open http://localhost:5173/<shop id>.

## How the pieces connect

| URL | Comes from | Data |
|---|---|---|
| `/` | admin/index.html | none, static HTML + CSS, plus src/phones.js for the phone carousel |
| `/admin/signup`, `/admin/login` | admin app | POST /api/signup, /api/login |
| `/admin` | admin app | /api/me, /api/details, /api/stock, ... |
| `/insight` | admin app (src/insight) | GET /api/insights with the `x-admin-key` header |
| `/<shop id>` | site/dist/index.html | CDN: `<id>-details.json`, `<id>-stock.json`, `<id>-qr.png` |

The server writes the CDN address and a preload for the details file into the site's HTML.

## Dashboard: why it looks like this

- **Medicines is the first tab.** It is why the owner opens the app every week.
- **One box finds and adds.** Typing filters your list; options to add appear as the first rows. Enter adds, the box stays ready for the next name. Common medicines fill in composition and company (src/admin/data/catalog.js).
- **In / Low / Out is one tap on every row.** Select mode changes many at once.
- **Paste a list** from Excel, billing software or WhatsApp (numbering, tabs and commas are handled). **Common medicines** gives a new shop 40 to start with.
- **Nothing goes live until Save.** Unsaved rows have a teal edge; the draft is kept on the phone (localStorage) even if the tab closes. Undo is offered on every add and remove.
- **Hindi is optional per box.** Empty uses the English text.
- **Weekly reminder:** after 7 days a card offers "Nothing changed", which republishes with today's date.

## Performance (measured)

| Page | JS on first load (gzip) | CSS (gzip) |
|---|---|---|
| Landing | 0.9 KB (phone carousel only) | 9.1 KB |
| Dashboard | 77 KB | 7.9 KB |
| Shop site | 83 KB | 6.6 KB |

Tabs, sheets and the medicine catalog load when needed. The dashboard chunk is prefetched while the password is typed. Builds make .br/.gz copies; the backend serves them with a one year cache.
