import { writeFile } from 'node:fs/promises';
import {
  cleanText,
  detectCountry,
  normalizeItem,
  checkImageLoads,
  loadEnvKey,
  sleep,
} from './normalize.mjs';

/**
 * Fetches openly licensed historical objects from Europeana Search API v2.
 * Docs: https://pro.europeana.eu/page/search
 *
 * SECURITY:
 * Your free Europeana API key MUST stay in a local `.env` file (which is in `.gitignore`)
 * or an environment variable. Never put it in `src/` or commit it to Git.
 * This script NEVER prints the key.
 */
const BASE = 'https://api.europeana.eu/record/v2/search.json';

const QUERIES = [
  { q: 'sculpture OR statue OR relief', defaultType: 'Sculpture', target: 24 },
  { q: 'vase OR vessel OR amphora OR ceramic bowl', defaultType: 'Vessel', target: 24 },
  { q: 'coin OR medallion OR denarius OR aureus', defaultType: 'Coin', target: 20 },
  { q: 'sword OR dagger OR helmet OR armour OR shield', defaultType: 'Weapon', target: 16 },
  { q: 'brooch OR ring OR bracelet OR amulet OR necklace', defaultType: 'Jewellery', target: 16 },
  { q: 'tapestry OR embroidery OR textile', defaultType: 'Textile', target: 10 },
];

const EXCLUDED_TEXT =
  /\b(photograph|photo|foto|fotografie|painting|målning|schilderij|peinture|dipinto|gemälde|oil on canvas|oil on panel|print|engraving|etching|lithograph|woodcut|drawing|tekening|dessin|disegno|zeichnung|watercolour|watercolor|sketch|poster|postcard|book|manuscript|letter|newspaper|document|pamphlet|charter|map|sheet music|portrait of)\b/i;

const JUNK_DESC_RE =
  /^(\d{4}\.\d+(\.\d+)?(\.[A-Z0-9]+)?|\[ocr\]|.*\[ocr\].*)$/i;

const NON_ENGLISH_HINT_RE =
  /[åäöÅÄÖéèêëàâîïôùûüçñßğışöü]|\b(skulptur|kärl|skål|kruka|dolk|svärd|hjälm|rustning|halsband|armband|amulett|smycke|bonad|seinavaip|tikandiga|miroir|poignée|disque|bol\[aliments\]|cloche|avers)\b/i;

function licenceLabel(rightsUrl) {
  const r = String(rightsUrl || '').toLowerCase();
  if (r.includes('publicdomain/zero') || r.includes('cc0')) return 'CC0 1.0 (Public Domain)';
  if (r.includes('publicdomain/mark') || r.includes('pdm')) return 'Public Domain Mark';
  if (r.includes('by-sa')) return 'CC BY-SA (Attribution-ShareAlike)';
  if (r.includes('licenses/by')) return 'CC BY (Attribution)';
  return '';
}

function isOpenLicence(rightsUrl) {
  const r = String(rightsUrl || '').toLowerCase();
  return (
    r.includes('publicdomain/zero') ||
    r.includes('publicdomain/mark') ||
    r.includes('creativecommons.org/licenses/by')
  );
}

function cleanCountryName(value) {
  const s = cleanText(value);
  if (!s) return 'Not recorded';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function extractPeriod(item) {
  if (Array.isArray(item.year) && item.year[0]) {
    const y = cleanText(String(item.year[0]));
    if (y) return y;
  }
  const timespan = item.edmTimespanLabelLangAware?.en?.[0];
  if (timespan) return cleanText(timespan);
  return 'Not recorded';
}

function extractDescription(item) {
  const enDesc = Array.isArray(item.dcDescriptionLangAware?.en)
    ? item.dcDescriptionLangAware.en[0]
    : '';
  const desc = enDesc || (Array.isArray(item.dcDescription) ? item.dcDescription[0] : '');
  const cleaned = cleanText(desc).replace(/@eng\b/gi, '').trim();
  if (!cleaned || JUNK_DESC_RE.test(cleaned)) return 'Not recorded';
  return cleaned;
}

function extractTitle(item) {
  const enTitle = Array.isArray(item.dcTitleLangAware?.en)
    ? item.dcTitleLangAware.en[0]
    : '';
  const raw = enTitle || (Array.isArray(item.title) ? item.title[0] : item.title) || '';
  return cleanText(raw);
}

export async function fetchEuropeanaItems({ maxTotal = 100 } = {}) {
  const apiKey = await loadEnvKey('EUROPEANA_API_KEY');

  if (!apiKey || apiKey === 'your_free_europeana_api_key_here') {
    console.log('\n[Europeana] Skipped — no EUROPEANA_API_KEY found in .env.');
    return [];
  }

  console.log(`\n[Europeana] Fetching up to ${maxTotal} free-to-reuse historical objects...`);
  const seenIds = new Set();
  const seenKeys = new Set();
  const results = [];

  for (const { q, defaultType, target } of QUERIES) {
    if (results.length >= maxTotal) break;

    const url =
      `${BASE}?wskey=${encodeURIComponent(apiKey)}` +
      `&query=${encodeURIComponent(q)}` +
      `&qf=TYPE:IMAGE` +
      `&reusability=open` +
      `&media=true` +
      `&rows=80`;

    let payload;
    try {
      const res = await fetch(url);
      if (!res.ok) {
        console.warn(`  ! Query "${q}" returned HTTP ${res.status}.`);
        continue;
      }
      payload = await res.json();
    } catch {
      console.warn(`  ! Network error while querying "${q}".`);
      continue;
    }

    let addedForQuery = 0;
    for (const item of payload.items || []) {
      if (addedForQuery >= target || results.length >= maxTotal) break;

      const rawId = String(item.id || '');
      if (!rawId || seenIds.has(rawId)) continue;

      const rightsUrl = Array.isArray(item.rights) ? item.rights[0] : item.rights || '';
      if (!isOpenLicence(rightsUrl)) continue;
      const licence = licenceLabel(rightsUrl);
      if (!licence) continue;

      const imageUrl =
        (Array.isArray(item.edmPreview) && item.edmPreview[0]) ||
        (Array.isArray(item.edmIsShownBy) && item.edmIsShownBy[0]) ||
        '';
      if (!imageUrl || !/^https?:\/\//i.test(imageUrl)) continue;

      const title = extractTitle(item);
      if (!title || title.length < 3) continue;

      const rawDesc = extractDescription(item);
      const rawConcepts = Array.isArray(item.edmConceptPrefLabelLangAware?.en)
        ? item.edmConceptPrefLabelLangAware.en.join(' ')
        : '';

      if (
        EXCLUDED_TEXT.test(title) ||
        EXCLUDED_TEXT.test(rawConcepts) ||
        (rawDesc !== 'Not recorded' && EXCLUDED_TEXT.test(rawDesc.slice(0, 120)))
      ) {
        continue;
      }

      const provider = cleanText(
        (Array.isArray(item.dataProvider) && item.dataProvider[0]) ||
          (Array.isArray(item.provider) && item.provider[0]) ||
          ''
      );
      if (!provider) continue;

      const dedupKey = `${title.toLowerCase()}::${provider.toLowerCase()}`;
      if (seenKeys.has(dedupKey)) continue;

      const sourceUrl =
        (Array.isArray(item.guid) && item.guid[0]) ||
        (typeof item.guid === 'string' && item.guid) ||
        (Array.isArray(item.edmIsShownAt) && item.edmIsShownAt[0]) ||
        '';
      if (!sourceUrl) continue;

      const ok = await checkImageLoads(imageUrl, 6000);
      if (!ok) continue;

      seenIds.add(rawId);
      seenKeys.add(dedupKey);

      const museumCountry = cleanCountryName(
        Array.isArray(item.country) ? item.country[0] : ''
      );

      // NEVER fall back to museumCountry — origin comes only from the record itself.
      const detectedOrigin = detectCountry(
        Array.isArray(item.edmPlaceLabelLangAware?.en)
          ? item.edmPlaceLabelLangAware.en.join(' ')
          : '',
        rawDesc !== 'Not recorded' ? rawDesc : '',
        title
      );

      const originalType =
        (Array.isArray(item.edmConceptPrefLabelLangAware?.en) &&
          item.edmConceptPrefLabelLangAware.en[0]) ||
        defaultType;

      results.push(
        normalizeItem({
          id: `eur-${rawId.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/^-+/, '')}`,
          name: title,
          type: defaultType,
          originalType: cleanText(originalType),
          country: detectedOrigin,
          period: extractPeriod(item),
          image: imageUrl,
          imageCredit: `${provider} via Europeana`,
          licence,
          museum: provider,
          museumCountry,
          findSpot: 'Not recorded',
          howFound: 'Not recorded',
          journey: [],
          history: rawDesc,
          sourceUrl,
        })
      );

      addedForQuery++;
    }

    console.log(`  - "${q}": kept ${addedForQuery}`);
    await sleep(250);
  }

  console.log(`[Europeana] Total verified items: ${results.length}`);
  const needsTranslation = results.filter(
    (item) =>
      NON_ENGLISH_HINT_RE.test(item.name) ||
      NON_ENGLISH_HINT_RE.test(item.originalType) ||
      (item.history !== 'Not recorded' && NON_ENGLISH_HINT_RE.test(item.history))
  );
  if (needsTranslation.length > 0) {
    console.log(`\n[Europeana] ${needsTranslation.length} record(s) still appear to contain non-English text:`);
    for (const item of needsTranslation) {
      console.log(`  - ${item.id}: "${item.name}"`);
    }
  }
  return results;
}

if (
  import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('fetch-europeana.mjs')
) {
  const items = await fetchEuropeanaItems({ maxTotal: 100 });
  await writeFile('src/data/europeana-items.json', JSON.stringify(items, null, 2));
  console.log(`Saved ${items.length} items to src/data/europeana-items.json`);
}
