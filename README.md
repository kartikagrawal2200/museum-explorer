# Museum Explorer

A clean, fast web app for exploring historical objects from open-access museum collections around the world — including sculptures, vessels, coins, jewellery, weapons, armour, and textiles.

**[Live Demo → https://museum-explorers.vercel.app/](https://museum-explorers.vercel.app/)**

> Currently, the live site includes **306 verified historical objects** from **The Metropolitan Museum of Art** (108), the **Cleveland Museum of Art** (120), and **Indian museums via Wikidata & Wikimedia Commons** (78). Independent project using the Europeana APIs.

---

## Screenshots

### Hero Section
![Museum Explorer light Ivory Gallery hero section with floating museum objects and ocean wave](docs/screenshots/hero.png)

### Gallery Walk
![Museum Explorer Gallery Walk featuring Woman Riding Two Brahman Bulls](docs/screenshots/gallery-walk.png)

### Category Tiles, Search & Filters
![Museum Explorer category tiles with object counts, search bar and filter dropdowns](docs/screenshots/categories-and-filters.png)

### Object Cards
![Museum Explorer 4-column grid of historical object cards showing Made in and Now kept in details](docs/screenshots/object-cards.png)

---

## Features

- **Ivory Gallery Design** — light ivory background (`#f7f5f0`), crisp white cards, dark navy text, blue accent (`#24408e`), and `Cormorant Garamond` serif headings paired with `Inter` body text.
- **Full-Screen Hero** with floating framed museum objects, gentle vertical motion, cursor-reactive 3D tilt/parallax on desktop, and a layered wave at the bottom.
- **Pinned Gallery Walk** highlighting one object per category with a large framed image, **Quick view**, and **Open full page** actions as you scroll.
- **Historical Timeline** spanning from ancient bronze works to the modern age.
- **Category Tiles** with object counts (`Sculpture`, `Vessels`, `Jewellery & Coins`, `Weapons`, `Textiles`, `Other`) — clicking a tile filters the collection and scrolls to the objects.
- **Search & Filters across all 306 objects** — search by name and filter by country, museum, category, and broad historical period, with a **Clear filters** button and live count pill. Loads 24 cards at a time on desktop (8 on mobile).
- **Clear Origin vs. Current Museum** — every card and detail page distinguishes **Made in** (origin) from **Now kept in** (museum, city, and country).
- **Square Quick-View Popup** — click any card for an instant popup with image, key facts, `Esc` to close, and keyboard focus restoration.
- **Full Object Page (`/item/:id`)** — large zoomable image (`1×`, `1.6×`, `2.4×`), recorded material/dimensions/find spot, **How it reached the museum** provenance timeline, image credit, licence, and link to the official source record.
- **Museums Directory (`/museums`)** — browse museums grouped by location, with **Museum location** and **Objects from** filters, search, and live matching counts.
- **Country & Museum Profile Pages** (`/country/:name`, `/museum/:name`) — fact-only summaries derived directly from the dataset, plus a **Made in** filter on museum pages.
- **Language Selector** — translate pages using the GTranslate website widget (English default, searchable list with saved preferences).
- **About, Terms of Service & Contact Pages** (`/about`, `/terms`, `/contact`) — collection overview, licensing/privacy terms, and a Web3Forms-powered contact form.
- **Fast Optimised Images** — local compressed WebP copies in `public/images/` (480px card + 1200px detail sizes) with original museum URLs as fallback.
- **Accessible & Mobile-Friendly** — responsive 4/2/1 column grid, horizontal swipeable mobile nav, cursor effects disabled on phones, and full support for `prefers-reduced-motion`.
- **No invented facts** — any field missing from a museum's API is shown as **"Not recorded"**.

---

## Tech Used

- **React 18** + **Vite 5**
- **React Router 6**
- **GSAP** + **ScrollTrigger** (desktop scroll animations)
- **Plain CSS** (Ivory Gallery CSS variables in `src/styles/variables.css`, Grid, Flexbox, 3D transforms)
- **Node.js (18+)** scripts in `scripts/` for fetching and verifying museum data
- **Vercel** for hosting (with `vercel.json` SPA rewrites and long caching for `/images/`)
- **No backend or database** — verified data is stored as static JSON in `src/data/`

---

## Folder Structure

```text
museum-explorer/
├── docs/
│   └── screenshots/              # README screenshots
│       ├── hero.png
│       ├── gallery-walk.png
│       ├── categories-and-filters.png
│       └── object-cards.png
├── public/
│   └── images/                   # Compressed WebP card & large copies
├── scripts/
│   ├── normalize.mjs             # Shared schema, category mapping & image URL checks
│   ├── fetch-met.mjs             # The Met Collection API (v1.1/search)
│   ├── fetch-cma.mjs             # Cleveland Museum of Art Open Access API
│   ├── fetch-aic.mjs             # Art Institute of Chicago API (ready for future use)
│   ├── fetch-europeana.mjs       # Europeana Search API v2 (optional; uses .env key)
│   └── fetch-items.mjs           # Runs all active fetchers and prints a summary
├── src/
│   ├── components/
│   │   ├── CategoryTiles.jsx     # 6 category filter tiles with counts
│   │   ├── Footer.jsx            # Footer with About, Contact, Terms & source links
│   │   ├── HeroSection.jsx       # Full-screen hero with floating cards & wave
│   │   ├── ItemCard.jsx          # Object card with Made in / Now kept in
│   │   ├── ItemGrid.jsx          # Responsive grid + CountryCard
│   │   ├── ItemModal.jsx         # Accessible quick-view popup
│   │   ├── JourneyTimeline.jsx   # Provenance / acquisition timeline
│   │   ├── LanguageSelector.jsx  # Searchable GTranslate language switcher
│   │   ├── Logo.jsx              # Reusable inline SVG arch logo
│   │   ├── Navbar.jsx            # Sticky navbar, language switcher & search icon
│   │   ├── RevealOnScroll.jsx    # Gentle rise-into-view scroll animation
│   │   ├── ScrollToTop.jsx       # Scroll reset on route change
│   │   └── SearchFilter.jsx      # Search input, 4 filter dropdowns & count pill
│   ├── data/
│   │   ├── met-items.json        # 108 verified objects from The Met
│   │   ├── cma-items.json        # 120 verified objects from Cleveland Museum of Art
│   │   ├── india-items.json      # 78 verified objects from Indian museums
│   │   ├── aic-items.json        # Empty (AIC image host blocks automated HTTP checks)
│   │   ├── europeana-items.json  # Empty on main
│   │   └── manual-items.json     # Ready for manually verified non-API museum objects
│   ├── pages/
│   │   ├── Home.jsx              # Main landing page
│   │   ├── ItemPage.jsx          # Full object detail page with zoom & provenance
│   │   ├── CountryPage.jsx       # Country profile page
│   │   ├── MuseumsPage.jsx       # Museums directory with location & origin filters
│   │   ├── MuseumPage.jsx        # Museum profile page with Made in filter
│   │   ├── About.jsx             # Data sources and licences
│   │   ├── Terms.jsx             # Terms of Service and privacy details
│   │   └── Contact.jsx           # Contact form (Web3Forms)
│   ├── styles/
│   │   ├── variables.css         # Single source of truth Ivory Gallery CSS variables
│   │   ├── base.css              # Reset, header, grid & card styles
│   │   ├── pages.css             # Popup modal, object page, profiles & filters
│   │   ├── landing.css           # Hero, waves, category tiles & footer
│   │   ├── story.css             # Timeline & chapter progress styles
│   │   ├── cinematic.css         # Gallery walk & editorial styles
│   │   └── ivory-theme.css       # Light Ivory Gallery theme & mobile polish
│   ├── utils/
│   │   ├── formatItem.js         # Short labels, origin helper & period buckets
│   │   └── loadItems.js          # Loads, deduplicates & summarizes src/data/*.json
│   ├── App.jsx                   # Lazy routes, navbar and footer
│   └── main.jsx                  # React entry point
├── .env.example                  # Placeholder for optional environment keys
├── .gitignore                    # Excludes node_modules, dist and .env files
├── index.html                    # App HTML shell & Google Fonts
├── package.json                  # Dependencies and npm scripts
├── vercel.json                   # SPA rewrite rules & /images caching for Vercel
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

### Optional: Environment Variables (never commit `.env`!)
1. Copy `.env.example` to a new file named `.env`.
2. Add your own keys as needed:
   ```text
   EUROPEANA_API_KEY=your_key_here
   VITE_WEB3FORMS_KEY=your_key_here
   ```
3. Run `npm run fetch:europeana` to fetch optional Europeana records locally.

Because `.env` is listed in `.gitignore`, your keys stay only on your computer and are never pushed to GitHub.

---

## Data Sources, Licences & Credits

| Source | Status on Live Site | Licence | API Docs |
| --- | --- | --- | --- |
| **The Metropolitan Museum of Art** | Active (108 objects) | **CC0 1.0 (Public Domain)** | [metmuseum.github.io](https://metmuseum.github.io/) |
| **Cleveland Museum of Art** | Active (120 objects) | **CC0 1.0 (Public Domain)** | [openaccess-api.clevelandart.org](https://openaccess-api.clevelandart.org/) |
| **Indian Museums (Wikidata & Wikimedia Commons)** | Active (78 objects) | Free licences (CC0, PD, CC BY, CC BY-SA) | [query.wikidata.org](https://query.wikidata.org/) |
| **Europeana** | Script ready (`europeana-items.json` is empty on `main`) | Open / Reusable (CC0, PDM, CC BY, CC BY-SA) | [pro.europeana.eu/page/apis](https://pro.europeana.eu/page/apis) |
| **Art Institute of Chicago** | Script ready (`aic-items.json` is empty) | CC0 1.0 (Public Domain) | [api.artic.edu/docs](https://api.artic.edu/docs/) |
| **Manual entries (`manual-items.json`)** | Ready for non-API museums | Verified per item | — |

Independent project using the Europeana APIs.

Every object card and detail page credits the museum, displays the licence, and links back to the official source record.

---

Made by **Kartik Agrawal**.
