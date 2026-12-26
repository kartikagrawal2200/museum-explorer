# Museum Explorer

A clean, fast web app for exploring historical objects from open-access museum collections around the world — including sculptures, vessels, coins, jewellery, weapons, armour, and textiles.

**Live site:** https://museum-explorer-two.vercel.app/

> Currently, the live site includes **178 verified historical objects** from **The Metropolitan Museum of Art** (50), the **Cleveland Museum of Art** (50), and **Indian museums via Wikidata & Wikimedia Commons** (78). Support for **Europeana** (European museums) is planned next once a project key is ready.

---

## Screenshots

### Hero & 3D Floating Objects
![Museum Explorer hero section with floating museum objects and ocean wave](docs/screenshots/hero.jpg)

### Category Tiles, Search, Filters & Object Cards
![Museum Explorer category tiles, search, filters and historical object cards](docs/screenshots/browse-and-filters.jpg)

---

## Features

- **Full-screen Hero** with floating framed museum objects, gentle vertical motion, cursor-reactive 3D tilt/parallax on desktop, and a layered ocean wave at the bottom.
- **Featured Objects Slider** showcasing one highlight from each category (`Sculpture`, `Vessels`, `Jewellery & Coins`, `Weapons`, `Textiles`, `Other`).
- **Category Tiles** with individual accent colours — clicking a tile filters the collection and scrolls to the objects.
- **Search & Filters across all 100 objects** — search by name and filter by country, museum, category, and broad historical period, with a **Clear filters** button. Loads 24 cards at a time.
- **Square Quick-View Popup** — click any card for an instant popup with image, key facts, `Esc` to close, and keyboard focus restoration.
- **Full Object Page (`/item/:id`)** — large zoomable image (`1×`, `1.6×`, `2.4×`), recorded material/dimensions/find spot, provenance journey timeline, image credit, licence, and link to the official museum record.
- **Country & Museum Profile Pages** (`/country/:name`, `/museum/:name`) — fact-only summaries derived directly from the dataset, plus all matching objects.
- **About Page (`/about`)** — live collection counts, API documentation links, and licensing details.
- **Accessible & Mobile-Friendly** — responsive 4/2/1 column grid, cursor effects disabled on phones, and full support for the `prefers-reduced-motion` setting.
- **No invented facts** — any field missing from a museum's API is shown as **"Not recorded"**.

---

## Tech Used

- **React 18** + **Vite 5**
- **React Router 6**
- **Plain CSS** (CSS custom properties, Grid, Flexbox, 3D transforms, `IntersectionObserver`)
- **Node.js (18+)** scripts in `scripts/` for fetching and verifying museum data
- **Vercel** for hosting (with `vercel.json` SPA rewrites)
- **No backend or database** — verified data is stored as static JSON in `src/data/`

---

## Folder Structure

```text
museum-explorer/
├── docs/
│   └── screenshots/              # README screenshots
│       ├── hero.jpg
│       └── browse-and-filters.jpg
├── public/                       # Static assets folder
├── scripts/
│   ├── normalize.mjs             # Shared schema, category mapping & image URL checks
│   ├── fetch-met.mjs             # The Met Collection API (v1.1/search)
│   ├── fetch-cma.mjs             # Cleveland Museum of Art Open Access API
│   ├── fetch-aic.mjs             # Art Institute of Chicago API (ready for future use)
│   ├── fetch-europeana.mjs       # Europeana Search API v2 (optional; uses .env key)
│   └── fetch-items.mjs           # Runs all active fetchers and prints a summary
├── src/
│   ├── components/
│   │   ├── CategoryTiles.jsx     # 6 colour-accented category filter tiles
│   │   ├── FeaturedSlider.jsx    # Auto-sliding featured banner (1 per category)
│   │   ├── Footer.jsx            # Simple footer with About and source links
│   │   ├── HeroSection.jsx       # Full-screen hero with floating cards & ocean wave
│   │   ├── ItemCard.jsx          # Object card with 3D hover tilt
│   │   ├── ItemGrid.jsx          # Responsive grid + CountryCard
│   │   ├── ItemModal.jsx         # Accessible square quick-view popup
│   │   ├── JourneyTimeline.jsx   # Provenance / acquisition timeline
│   │   ├── Navbar.jsx            # Sticky navbar, Museums dropdown & colour stripe
│   │   ├── RevealOnScroll.jsx    # Gentle rise-into-view scroll animation
│   │   └── SearchFilter.jsx      # Search input and 4 filter dropdowns
│   ├── data/
│   │   ├── met-items.json        # 50 verified objects from The Met
│   │   ├── cma-items.json        # 50 verified objects from Cleveland Museum of Art
│   │   ├── aic-items.json        # Empty (AIC image host blocks automated HTTP checks)
│   │   ├── europeana-items.json  # Empty on main (planned once project key is ready)
│   │   └── manual-items.json     # Ready for manually verified non-API museum objects
│   ├── pages/
│   │   ├── Home.jsx              # Main landing page
│   │   ├── ItemPage.jsx          # Full object detail page with zoom
│   │   ├── CountryPage.jsx       # Country profile page
│   │   ├── MuseumPage.jsx        # Museum profile page
│   │   └── About.jsx             # Data sources and licences
│   ├── styles/
│   │   ├── base.css              # Variables, reset, header, grid & card styles
│   │   ├── pages.css             # Popup modal, object page, profiles & filters
│   │   └── landing.css           # Hero, waves, slider, category tiles & footer
│   ├── utils/
│   │   ├── formatItem.js         # Short labels, metadata parser & period buckets
│   │   └── loadItems.js          # Loads, deduplicates & summarizes src/data/*.json
│   ├── App.jsx                   # Routes, navbar and footer
│   └── main.jsx                  # React entry point
├── .env.example                  # Placeholder for optional Europeana key
├── .gitignore                    # Excludes node_modules, dist and .env files
├── index.html                    # App HTML shell & Google Fonts (Inter)
├── package.json                  # Dependencies and npm scripts
├── vercel.json                   # SPA rewrite rules for Vercel
└── vite.config.js                # Vite configuration
```

---

## How to Install & Run Locally

Make sure you have **Node.js 18+** installed.

```bash
# 1. Install dependencies
npm install

# 2. Start the local dev server
npm run dev
```

Then open the local URL printed in your terminal (usually `http://localhost:5173`).

To create a production build:

```bash
npm run build
npm run preview
```

---

## How to Fetch the Data

All fetch scripts live in `scripts/`. They check each image URL over HTTP before saving, convert every record into one shared format, and group object types into 6 categories (`Sculpture`, `Vessels`, `Weapons and Armour`, `Coins, Jewellery and Amulets`, `Textiles`, `Other`) while keeping the museum's exact label in `originalType`.

```bash
# Fetch from The Met and Cleveland Museum of Art (plus Europeana if .env key is set)
npm run fetch:all

# Or run individual scripts
npm run fetch:met
npm run fetch:cma
npm run fetch:aic
npm run fetch:europeana
```

### Optional: Europeana API Key (never commit it!)
1. Copy `.env.example` to a new file named `.env`.
2. Add your key:
   ```text
   EUROPEANA_API_KEY=your_key_here
   ```
3. Run `npm run fetch:europeana`.

Because `.env` is listed in `.gitignore`, your key stays only on your computer and is never pushed to GitHub or included in the website bundle.

---

## Data Sources, Licences & Credits

| Source | Status on Live Site | Licence | API Docs |
| --- | --- | --- | --- |
| **The Metropolitan Museum of Art** | Active (50 objects) | **CC0 1.0 (Public Domain)** | [metmuseum.github.io](https://metmuseum.github.io/) |
| **Cleveland Museum of Art** | Active (50 objects) | **CC0 1.0 (Public Domain)** | [openaccess-api.clevelandart.org](https://openaccess-api.clevelandart.org/) |
| **Indian Museums (Wikidata & Wikimedia Commons)** | Active (78 objects) | Free licences (CC0, PD, CC BY, CC BY-SA) | [query.wikidata.org](https://query.wikidata.org/) |
| **Europeana** | Planned (waiting for Project key; `europeana-items.json` is empty) | Open / Reusable (CC0, PDM, CC BY, CC BY-SA) | [pro.europeana.eu/page/apis](https://pro.europeana.eu/page/apis) |
| **Art Institute of Chicago** | Script ready (`aic-items.json` is empty) | CC0 1.0 (Public Domain) | [api.artic.edu/docs](https://api.artic.edu/docs/) |
| **Manual entries (`manual-items.json`)** | Ready for non-API museums (e.g. Indian museums) | Verified per item | — |

Every object card and detail page credits the museum, displays the licence, and links back to the official source record.

---

Made by **Kartik Agrawal**.
