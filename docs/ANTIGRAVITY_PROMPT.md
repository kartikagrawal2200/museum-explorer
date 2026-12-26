Build a website called "Museum Explorer" inside this folder.

Stack: React + Vite, React Router, plain CSS. No backend or database. It must deploy on Vercel.
First set up package.json, vite config and index.html, then fill the stub files. Keep the folder structure.

Goal: people explore historical objects kept in museums, and see each object's journey:
where it was made, where and how it was found, and how it reached the museum.

Pages
1. Home: grid of square glass display cases (image, name, period, museum), search by name,
   filters for museum, type and culture.
2. Click a case: a square popup opens with the image and key facts, plus "Open full page".
3. /item/:id: large image with zoom, museum, find spot, how found, journey timeline,
   history, image credit and source link.
4. About: data sources and credits.

Data: src/data/*.json, same fields as manual-items.json. Run scripts/fetch-items.mjs first.
Rules
- Never invent historical facts. If a field is empty, show "Not recorded".
- Every item shows its image credit and source link.
- Use the look in src/styles/theme.css. Load EB Garamond from Google Fonts.
- Works on mobile; popup closes with Esc and is keyboard accessible.
- For Vercel, add a rewrite so /item/:id works on refresh.

Work in this order and show me each step: setup, gallery, popup, item page, filters.
