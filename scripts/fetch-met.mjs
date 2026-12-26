import { writeFile } from 'node:fs/promises';
import {
  cleanText,
  detectCountry,
  normalizeItem,
  checkImageLoads,
  sleep,
} from './normalize.mjs';

/**
 * Fetches public domain objects with free-to-reuse images from
 * The Metropolitan Museum of Art Collection API (CC0).
 * Docs: https://metmuseum.github.io/
 * No API key required. Suggested limit: <= 80 requests/second.
 */
const BASE = 'https://collectionapi.metmuseum.org/public/collection/v1';

const QUERIES = [
  { q: 'India sculpture bronze', target: 6 },
  { q: 'Egypt amulet scarab statue', target: 5 },
  { q: 'Japan armor sword', target: 5 },
  { q: 'China bronze vessel jade', target: 5 },
  { q: 'Iran pottery ceramic bowl', target: 5 },
  { q: 'Nigeria Benin bronze', target: 4 },
  { q: 'Peru gold jewelry', target: 4 },
  { q: 'Mexico sculpture stone', target: 4 },
  { q: 'Greece vase coin', target: 4 },
  { q: 'Rome coin marble sculpture', target: 4 },
  { q: 'Turkey ceramic tile sword', target: 3 },
  { q: 'Korea celadon pottery', target: 3 },
  { q: 'Iraq cylinder seal relief', target: 2 },
];

const EXCLUDED_TYPES = /photograph|print|drawing|watercolor|etching|lithograph|woodblock|engraving|poster|book|album|painting|collage|screenprint|gelatin/i;

export async function fetchMetItems({ maxTotal = 50 } = {}) {
  console.log('\n[The Met] Searching public domain objects across multiple countries...');
  const seenIds = new Set();
  const results = [];

  for (const { q, target } of QUERIES) {
    if (results.length >= maxTotal) break;

    const searchUrl = `${BASE.replace('/v1', '/v1.1')}/search?isPublicDomain=true&hasImages=true&limit=25&offset=0&q=${encodeURIComponent(q)}`;
    let searchData;
    try {
      const res = await fetch(searchUrl);
      if (!res.ok) {
        console.warn(`  ! Search failed for "${q}": HTTP ${res.status}`);
        continue;
      }
      searchData = await res.json();
    } catch (err) {
      console.warn(`  ! Search error for "${q}": ${err.message}`);
      continue;
    }

    const objectIDs = (searchData.objectIDs || []).slice(0, 25);
    let addedForQuery = 0;

    for (const objectID of objectIDs) {
      if (addedForQuery >= target || results.length >= maxTotal) break;
      if (seenIds.has(objectID)) continue;
      seenIds.add(objectID);

      await sleep(120);
      let obj;
      try {
        const res = await fetch(`${BASE}/objects/${objectID}`);
        if (!res.ok) continue;
        obj = await res.json();
      } catch {
        continue;
      }

      // Only keep strictly public domain objects with an image
      if (!obj.isPublicDomain) continue;
      const imageUrl = obj.primaryImageSmall || obj.primaryImage || '';
      if (!imageUrl) continue;

      const rawType = cleanText(obj.classification || obj.objectName || 'Object');
      const rawTitle = cleanText(obj.title || obj.objectName || '');
      if (EXCLUDED_TYPES.test(rawType) || EXCLUDED_TYPES.test(rawTitle)) continue;

      const country = detectCountry(obj.country, obj.culture, obj.region, obj.subregion);
      if (country === 'Not recorded') continue;

      const ok = await checkImageLoads(imageUrl);
      if (!ok) continue;

      const findSpot = cleanText(
        [obj.excavation, obj.locale, obj.subregion, obj.city, obj.country]
          .filter(Boolean)
          .filter((v, i, arr) => arr.indexOf(v) === i)
          .join(', ')
      );

      const journey = [];
      if (obj.accessionYear || obj.creditLine) {
        journey.push({
          date: obj.accessionYear || 'Not recorded',
          event: obj.creditLine
            ? `Acquired by The Metropolitan Museum of Art — ${obj.creditLine}`
            : 'Acquired by The Metropolitan Museum of Art',
        });
      }

      const historyParts = [
        obj.medium ? `Medium: ${obj.medium}.` : '',
        obj.dimensions ? `Dimensions: ${obj.dimensions}.` : '',
        obj.department ? `Department: ${obj.department}.` : '',
        obj.artistDisplayName ? `Maker/Artist: ${obj.artistDisplayName}.` : '',
        obj.dynasty ? `Dynasty: ${obj.dynasty}.` : '',
        obj.reign ? `Reign: ${obj.reign}.` : '',
      ].filter(Boolean);

      results.push(
        normalizeItem({
          id: `met-${obj.objectID}`,
          name: obj.title || obj.objectName,
          type: obj.classification || obj.objectName || 'Object',
          country,
          period: obj.objectDate || obj.period || 'Not recorded',
          image: imageUrl,
          imageCredit: 'The Metropolitan Museum of Art (CC0 Open Access)',
          licence: 'CC0 1.0 (Public Domain)',
          museum: 'The Metropolitan Museum of Art',
          museumCountry: 'United States',
          findSpot: findSpot || 'Not recorded',
          howFound: obj.excavation ? `Excavation: ${obj.excavation}` : 'Not recorded',
          journey,
          history: historyParts.join(' ') || 'Not recorded',
          sourceUrl: obj.objectURL || `https://www.metmuseum.org/art/collection/search/${obj.objectID}`,
        })
      );

      addedForQuery++;
    }

    console.log(`  - "${q}": kept ${addedForQuery}`);
  }

  console.log(`[The Met] Total verified items: ${results.length}`);
  return results;
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('fetch-met.mjs')) {
  const items = await fetchMetItems();
  await writeFile('src/data/met-items.json', JSON.stringify(items, null, 2));
  console.log(`Saved ${items.length} items to src/data/met-items.json`);
}
