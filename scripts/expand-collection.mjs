import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import sharp from 'sharp';
import {
  cleanText,
  detectCountry,
  normalizeItem,
  sleep,
} from './normalize.mjs';

/**
 * Expands Museum Explorer's verified CC0 open-access collection in batches of 30
 * from The Metropolitan Museum of Art (v1.1/search) and Cleveland Museum of Art.
 *
 * Usage:
 *   node scripts/expand-collection.mjs met 30
 *   node scripts/expand-collection.mjs cma 30
 *
 * Rules:
 * - Zero Europeana data, zero .env / API keys
 * - Zero paintings, drawings, photographs, prints, books, manuscripts
 * - Deduplicates against ALL existing items (by id and title+museum)
 * - Downloads each image once and converts to 480px card + 1200px large WebP
 * - Keeps original remote `image` URL as fallback
 */
const OUT_DIR = 'public/images';
const USER_AGENT =
  'MuseumExplorer/1.0 (https://museum-explorer-two.vercel.app/; educational open-access project)';
const EXCLUDED_TYPES =
  /\b(photograph|photo|print|drawing|watercolor|watercolour|etching|lithograph|woodblock|engraving|poster|book|album|painting|collage|screenprint|gelatin|manuscript|folio|miniature|scroll|postcard|map|letter|document)\b/i;

const MET_QUERIES = [
  { q: 'Korea bronze ceramic', offset: 0 },
  { q: 'Cambodia Khmer bronze', offset: 0 },
  { q: 'Indonesia Java bronze', offset: 0 },
  { q: 'Thailand sculpture bronze', offset: 0 },
  { q: 'Sri Lanka bronze sculpture', offset: 0 },
  { q: 'Nepal Tibet gilt bronze', offset: 0 },
  { q: 'Pakistan Gandhara schist', offset: 0 },
  { q: 'Syria glass vessel', offset: 0 },
  { q: 'Iraq cylinder seal', offset: 0 },
  { q: 'Iran metalwork silver', offset: 0 },
  { q: 'Turkey Ottoman armor', offset: 0 },
  { q: 'Egypt jewelry necklace', offset: 0 },
  { q: 'Egypt shabti bronze', offset: 0 },
  { q: 'Greece gold earring coin', offset: 0 },
  { q: 'Roman glass bottle', offset: 0 },
  { q: 'Italy Etruscan bronze', offset: 0 },
  { q: 'Ghana Asante gold', offset: 0 },
  { q: 'Mali Dogon figure', offset: 0 },
  { q: 'Nigeria brass plaque', offset: 0 },
  { q: 'Peru Inca silver vessel', offset: 0 },
  { q: 'Colombia gold pendant', offset: 0 },
  { q: 'Mexico Maya ceramic', offset: 0 },
  { q: 'Japan sword tsuba', offset: 0 },
  { q: 'China jade vessel', offset: 0 },
  { q: 'India Chola bronze', offset: 0 },
  { q: 'India Mughal dagger jade', offset: 0 },
  { q: 'France medieval enamel', offset: 0 },
  { q: 'Germany silver goblet', offset: 0 },
  { q: 'Spain Hispano Moresque ceramic', offset: 0 },
  { q: 'Ethiopia cross silver', offset: 0 },
  { q: 'Morocco ceramic bowl', offset: 0 },
];

const CMA_QUERIES = [
  { q: 'jewelry', skip: 0 },
  { q: 'necklace', skip: 0 },
  { q: 'bracelet', skip: 0 },
  { q: 'bowl', skip: 0 },
  { q: 'vase', skip: 0 },
  { q: 'textile', skip: 0 },
  { q: 'carpet', skip: 0 },
  { q: 'jade', skip: 10 },
  { q: 'mask', skip: 0 },
  { q: 'amulet', skip: 0 },
  { q: 'helmet', skip: 0 },
  { q: 'ceramic', skip: 10 },
  { q: 'porcelain', skip: 0 },
  { q: 'sculpture', skip: 30 },
  { q: 'bronze', skip: 30 },
];

async function encodeTargetWebp(buffer, maxWidth, targetBytes, startQuality = 78, minQuality = 34) {
  let quality = startQuality;
  let best = null;
  while (quality >= minQuality) {
    const out = await sharp(buffer)
      .rotate()
      .resize({ width: maxWidth, withoutEnlargement: true, fit: 'inside' })
      .webp({ quality, effort: 4 })
      .toBuffer();
    best = out;
    if (out.length <= targetBytes) break;
    quality -= 8;
  }
  return best;
}

async function downloadAndOptimize(item) {
  const safeId = String(item.id).replace(/[^a-zA-Z0-9_-]/g, '-');
  const res = await fetch(item.image, {
    headers: { 'User-Agent': USER_AGENT },
    redirect: 'follow',
  });
  if (!res.ok) return null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType && !contentType.startsWith('image/')) return null;

  const origBuf = Buffer.from(await res.arrayBuffer());
  if (origBuf.length < 1500) return null;

  const hash = createHash('sha1').update(origBuf).digest('hex').slice(0, 8);
  const cardName = `${safeId}-card-${hash}.webp`;
  const largeName = `${safeId}-large-${hash}.webp`;

  const cardBuf = await encodeTargetWebp(origBuf, 480, 40 * 1024, 78, 34);
  const largeBuf = await encodeTargetWebp(origBuf, 1200, 200 * 1024, 82, 42);

  await writeFile(join(OUT_DIR, cardName), cardBuf);
  await writeFile(join(OUT_DIR, largeName), largeBuf);

  return {
    localCardImage: `/images/${cardName}`,
    localLargeImage: `/images/${largeName}`,
    cardKB: (cardBuf.length / 1024).toFixed(1),
    largeKB: (largeBuf.length / 1024).toFixed(1),
  };
}

async function loadAllExistingKeys() {
  const ids = new Set();
  const titles = new Set();
  for (const f of ['src/data/met-items.json', 'src/data/cma-items.json', 'src/data/india-items.json']) {
    const arr = JSON.parse(await readFile(f, 'utf8'));
    for (const x of arr) {
      ids.add(x.id);
      titles.add(`${(x.name || '').toLowerCase()}::${(x.museum || '').toLowerCase()}`);
    }
  }
  return { ids, titles };
}

async function expandMet(targetCount) {
  const metFile = 'src/data/met-items.json';
  const metItems = JSON.parse(await readFile(metFile, 'utf8'));
  const { ids, titles } = await loadAllExistingKeys();
  const added = [];

  for (const { q, offset } of MET_QUERIES) {
    if (added.length >= targetCount) break;
    const searchUrl = `https://collectionapi.metmuseum.org/public/collection/v1.1/search?isPublicDomain=true&hasImages=true&limit=20&offset=${offset}&q=${encodeURIComponent(q)}`;
    let searchData;
    try {
      const res = await fetch(searchUrl, { headers: { 'User-Agent': USER_AGENT } });
      if (!res.ok) continue;
      searchData = await res.json();
    } catch {
      continue;
    }

    let keptForQuery = 0;
    for (const objectID of searchData.objectIDs || []) {
      if (added.length >= targetCount || keptForQuery >= 3) break;
      const itemId = `met-${objectID}`;
      if (ids.has(itemId)) continue;

      await sleep(100);
      let obj;
      try {
        const res = await fetch(`https://collectionapi.metmuseum.org/public/collection/v1/objects/${objectID}`, {
          headers: { 'User-Agent': USER_AGENT },
        });
        if (!res.ok) continue;
        obj = await res.json();
      } catch {
        continue;
      }

      if (!obj.isPublicDomain) continue;
      const imageUrl = obj.primaryImageSmall || obj.primaryImage || '';
      if (!imageUrl) continue;

      const rawType = cleanText(obj.classification || obj.objectName || 'Object');
      const rawTitle = cleanText(obj.title || obj.objectName || '');
      if (!rawTitle || EXCLUDED_TYPES.test(rawType) || EXCLUDED_TYPES.test(rawTitle)) continue;

      const dedupKey = `${rawTitle.toLowerCase()}::the metropolitan museum of art`;
      if (titles.has(dedupKey)) continue;

      const country = detectCountry(obj.country, obj.culture, obj.region, obj.subregion);
      if (country === 'Not recorded') continue;

      const optimized = await downloadAndOptimize({ id: itemId, image: imageUrl }).catch(() => null);
      if (!optimized) continue;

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

      const normalized = normalizeItem({
        id: itemId,
        name: rawTitle,
        type: rawType,
        originalType: rawType,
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
      });

      normalized.localCardImage = optimized.localCardImage;
      normalized.localLargeImage = optimized.localLargeImage;

      ids.add(itemId);
      titles.add(dedupKey);
      added.push(normalized);
      keptForQuery++;
    }
    if (keptForQuery > 0) console.log(`  [Met] "${q}": +${keptForQuery} (batch ${added.length}/${targetCount})`);
  }

  const next = [...metItems, ...added];
  await writeFile(metFile, JSON.stringify(next, null, 2));
  console.log(`\n[Met] Added ${added.length}. New Met total: ${next.length}`);
}

async function expandCma(targetCount) {
  const cmaFile = 'src/data/cma-items.json';
  const cmaItems = JSON.parse(await readFile(cmaFile, 'utf8'));
  const { ids, titles } = await loadAllExistingKeys();
  const added = [];

  for (const { q, skip } of CMA_QUERIES) {
    if (added.length >= targetCount) break;
    const url = `https://openaccess-api.clevelandart.org/api/artworks/?cc0=1&has_image=1&limit=20&skip=${skip}&q=${encodeURIComponent(q)}`;
    let payload;
    try {
      const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
      if (!res.ok) continue;
      payload = await res.json();
    } catch {
      continue;
    }

    let keptForQuery = 0;
    for (const a of payload.data || []) {
      if (added.length >= targetCount || keptForQuery >= 4) break;
      const itemId = `cma-${a.id}`;
      if (ids.has(itemId)) continue;
      if (a.share_license_status !== 'CC0') continue;

      const imageUrl = a.images?.web?.url || '';
      if (!imageUrl) continue;

      const rawType = cleanText(a.type || 'Object');
      const rawTitle = cleanText(a.title || '');
      if (!rawTitle || EXCLUDED_TYPES.test(rawType) || EXCLUDED_TYPES.test(rawTitle)) continue;

      const dedupKey = `${rawTitle.toLowerCase()}::cleveland museum of art`;
      if (titles.has(dedupKey)) continue;

      const cultureText = Array.isArray(a.culture) ? a.culture.join(', ') : '';
      const country = detectCountry(cultureText, a.find_spot);
      if (country === 'Not recorded') continue;

      const optimized = await downloadAndOptimize({ id: itemId, image: imageUrl }).catch(() => null);
      if (!optimized) continue;

      const journey = Array.isArray(a.provenance)
        ? a.provenance
            .map((p) => ({
              date: cleanText(p.dates || p.date || ''),
              event: cleanText(p.description || ''),
            }))
            .filter((p) => p.date || p.event)
        : [];

      const historyText = cleanText(a.description || a.did_you_know || '');
      const normalized = normalizeItem({
        id: itemId,
        name: rawTitle,
        type: rawType,
        originalType: rawType,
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
      });

      normalized.localCardImage = optimized.localCardImage;
      normalized.localLargeImage = optimized.localLargeImage;

      ids.add(itemId);
      titles.add(dedupKey);
      added.push(normalized);
      keptForQuery++;
      await sleep(100);
    }
    if (keptForQuery > 0) console.log(`  [CMA] "${q}": +${keptForQuery} (batch ${added.length}/${targetCount})`);
  }

  const next = [...cmaItems, ...added];
  await writeFile(cmaFile, JSON.stringify(next, null, 2));
  console.log(`\n[CMA] Added ${added.length}. New CMA total: ${next.length}`);
}

async function main() {
  if (!existsSync(OUT_DIR)) await mkdir(OUT_DIR, { recursive: true });
  const source = process.argv[2] || 'met';
  const count = parseInt(process.argv[3] || '30', 10);

  if (source === 'met') await expandMet(count);
  else if (source === 'cma') await expandCma(count);
  else throw new Error('Source must be "met" or "cma"');
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
