import { writeFile } from 'node:fs/promises';
import {
  cleanText,
  detectCountry,
  normalizeItem,
  checkImageLoads,
  sleep,
} from './normalize.mjs';

/**
 * Fetches CC0 open-access objects with images from the
 * Cleveland Museum of Art Open Access API.
 * Docs: https://openaccess-api.clevelandart.org/
 * No API key required.
 */
const BASE = 'https://openaccess-api.clevelandart.org/api/artworks/';

const QUERIES = [
  { q: 'India', target: 5 },
  { q: 'China', target: 5 },
  { q: 'Egypt', target: 5 },
  { q: 'Japan', target: 4 },
  { q: 'Greece', target: 4 },
  { q: 'Iran', target: 4 },
  { q: 'Cambodia', target: 3 },
  { q: 'Nepal', target: 3 },
  { q: 'Nigeria', target: 3 },
  { q: 'Mexico', target: 3 },
  { q: 'France', target: 3 },
  { q: 'Italy', target: 3 },
  { q: 'Iraq', target: 3 },
  { q: 'Peru', target: 3 },
  { q: 'Thailand', target: 2 },
  { q: 'Korea', target: 2 },
];

const EXCLUDED_TYPES = /photograph|print|drawing|watercolor|etching|lithograph|woodblock|engraving|poster|book|album|painting|collage|screenprint|gelatin|manuscript/i;

export async function fetchCmaItems({ maxTotal = 50 } = {}) {
  console.log('\n[CMA] Searching CC0 open-access artworks across multiple countries...');
  const seenIds = new Set();
  const results = [];

  for (const { q, target } of QUERIES) {
    if (results.length >= maxTotal) break;

    const url = `${BASE}?cc0=1&has_image=1&limit=18&q=${encodeURIComponent(q)}`;
    let payload;
    try {
      const res = await fetch(url);
      if (!res.ok) {
        console.warn(`  ! Search failed for "${q}": HTTP ${res.status}`);
        continue;
      }
      payload = await res.json();
    } catch (err) {
      console.warn(`  ! Search error for "${q}": ${err.message}`);
      continue;
    }

    let addedForQuery = 0;
    for (const a of payload.data || []) {
      if (addedForQuery >= target || results.length >= maxTotal) break;
      if (seenIds.has(a.id)) continue;
      if (a.share_license_status !== 'CC0') continue;

      const imageUrl = a.images?.web?.url || '';
      if (!imageUrl) continue;

      const rawType = cleanText(a.type || 'Object');
      const rawTitle = cleanText(a.title || '');
      if (EXCLUDED_TYPES.test(rawType) || EXCLUDED_TYPES.test(rawTitle)) continue;

      const cultureText = Array.isArray(a.culture) ? a.culture.join(', ') : '';
      const country = detectCountry(cultureText, a.find_spot, q);
      if (country === 'Not recorded') continue;

      const ok = await checkImageLoads(imageUrl);
      if (!ok) continue;

      seenIds.add(a.id);

      const journey = Array.isArray(a.provenance)
        ? a.provenance
            .map((p) => ({
              date: cleanText(p.dates || p.date || ''),
              event: cleanText(p.description || ''),
            }))
            .filter((p) => p.date || p.event)
        : [];

      const historyText = cleanText(a.description || a.did_you_know || '');

      results.push(
        normalizeItem({
          id: `cma-${a.id}`,
          name: a.title,
          type: a.type || 'Object',
          country,
          period: a.creation_date || 'Not recorded',
          image: imageUrl,
          imageCredit: 'Cleveland Museum of Art (CC0)',
          licence: 'CC0 1.0 (Public Domain)',
          museum: 'Cleveland Museum of Art',
          museumCountry: 'United States',
          findSpot: a.find_spot || 'Not recorded',
          howFound: 'Not recorded',
          journey,
          history: historyText || 'Not recorded',
          sourceUrl: a.url || `https://www.clevelandart.org/art/${a.accession_number || a.id}`,
        })
      );

      addedForQuery++;
      await sleep(80);
    }

    console.log(`  - "${q}": kept ${addedForQuery}`);
  }

  console.log(`[CMA] Total verified items: ${results.length}`);
  return results;
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('fetch-cma.mjs')) {
  const items = await fetchCmaItems();
  await writeFile('src/data/cma-items.json', JSON.stringify(items, null, 2));
  console.log(`Saved ${items.length} items to src/data/cma-items.json`);
}
