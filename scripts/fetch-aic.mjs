import { writeFile } from 'node:fs/promises';
import {
  cleanText,
  detectCountry,
  normalizeItem,
  checkImageLoads,
  sleep,
} from './normalize.mjs';

/**
 * Fetches public domain artworks with IIIF images from the
 * Art Institute of Chicago API.
 * Docs: https://api.artic.edu/docs/
 * No API key required. Rate limit: 60 req/min.
 */
const BASE = 'https://api.artic.edu/api/v1/artworks/search';
const FIELDS = [
  'id',
  'title',
  'artwork_type_title',
  'place_of_origin',
  'date_display',
  'image_id',
  'is_public_domain',
  'credit_line',
  'provenance_text',
  'description',
  'short_description',
  'medium_display',
  'department_title',
].join(',');

const QUERIES = [
  { q: 'India', target: 4 },
  { q: 'Japan woodblock', target: 4 },
  { q: 'China', target: 4 },
  { q: 'Egypt', target: 3 },
  { q: 'France impressionism', target: 3 },
  { q: 'Netherlands', target: 3 },
  { q: 'Peru', target: 3 },
  { q: 'Greece', target: 2 },
  { q: 'Italy', target: 2 },
  { q: 'Spain', target: 2 },
  { q: 'Thailand', target: 2 },
  { q: 'Indonesia', target: 2 },
  { q: 'United Kingdom', target: 2 },
];

export async function fetchAicItems({ maxTotal = 32 } = {}) {
  console.log('\n[AIC] Searching public domain artworks across multiple countries...');
  const seenIds = new Set();
  const results = [];

  for (const { q, target } of QUERIES) {
    if (results.length >= maxTotal) break;

    const url =
      `${BASE}?q=${encodeURIComponent(q)}` +
      `&query[term][is_public_domain]=true` +
      `&fields=${FIELDS}` +
      `&limit=18`;

    let payload;
    try {
      const res = await fetch(url, {
        headers: {
          'AIC-User-Agent': 'MuseumExplorer (learning-project)',
        },
      });
      if (!res.ok) {
        console.warn(`  ! Search failed for "${q}": HTTP ${res.status}`);
        continue;
      }
      payload = await res.json();
    } catch (err) {
      console.warn(`  ! Search error for "${q}": ${err.message}`);
      continue;
    }

    // Read IIIF base URL dynamically from the API response config (per official docs)
    const iiifBase = payload.config?.iiif_url || 'https://www.artic.edu/iiif/2';
    let addedForQuery = 0;

    for (const a of payload.data || []) {
      if (addedForQuery >= target || results.length >= maxTotal) break;
      if (seenIds.has(a.id)) continue;
      if (!a.is_public_domain || !a.image_id) continue;

      const country = detectCountry(a.place_of_origin, q);
      if (country === 'Not recorded') continue;

      const imageUrl = `${iiifBase}/${a.image_id}/full/843,/0/default.jpg`;
      const ok = await checkImageLoads(imageUrl);
      if (!ok) continue;

      seenIds.add(a.id);

      const journey = [];
      if (a.provenance_text) {
        const parts = cleanText(a.provenance_text)
          .split(';')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 6);
        for (const part of parts) {
          journey.push({ date: 'Not recorded', event: part });
        }
      } else if (a.credit_line) {
        journey.push({
          date: 'Not recorded',
          event: `Held by Art Institute of Chicago — ${cleanText(a.credit_line)}`,
        });
      }

      const historyText = cleanText(
        a.short_description || a.description || (a.medium_display ? `Medium: ${a.medium_display}.` : '')
      );

      results.push(
        normalizeItem({
          id: `aic-${a.id}`,
          name: a.title,
          type: a.artwork_type_title || 'Object',
          country,
          period: a.date_display || 'Not recorded',
          image: imageUrl,
          imageCredit: 'Art Institute of Chicago (CC0)',
          licence: 'CC0 1.0 (Public Domain)',
          museum: 'Art Institute of Chicago',
          museumCountry: 'United States',
          findSpot: a.place_of_origin || 'Not recorded',
          howFound: 'Not recorded',
          journey,
          history: historyText || 'Not recorded',
          sourceUrl: `https://www.artic.edu/artworks/${a.id}`,
        })
      );

      addedForQuery++;
      await sleep(100);
    }

    console.log(`  - "${q}": kept ${addedForQuery}`);
    await sleep(300);
  }

  console.log(`[AIC] Total verified items: ${results.length}`);
  return results;
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('fetch-aic.mjs')) {
  const items = await fetchAicItems();
  await writeFile('src/data/aic-items.json', JSON.stringify(items, null, 2));
  console.log(`Saved ${items.length} items to src/data/aic-items.json`);
}
