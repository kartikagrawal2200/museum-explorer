import { writeFile } from 'node:fs/promises';
import {
  cleanText,
  detectCountry,
  normalizeItem,
  checkImageLoads,
  loadEnvKey,
} from './normalize.mjs';

/**
 * Fetches openly licensed cultural heritage objects from Europeana Search API v2.
 * Docs: https://pro.europeana.eu/page/search
 *
 * SECURITY:
 * Your free Europeana API key MUST stay in a local `.env` file (which is in `.gitignore`)
 * or an environment variable. Never put it in `src/` or commit it to Git.
 */
const BASE = 'https://api.europeana.eu/record/v2/search.json';

function licenceLabel(rightsUrl) {
  const r = String(rightsUrl || '').toLowerCase();
  if (r.includes('publicdomain/zero') || r.includes('cc0')) return 'CC0 1.0 (Public Domain)';
  if (r.includes('publicdomain/mark') || r.includes('pdm')) return 'Public Domain Mark';
  if (r.includes('by-sa')) return 'CC BY-SA (Attribution-ShareAlike)';
  if (r.includes('licenses/by')) return 'CC BY (Attribution)';
  return 'Open / Reusable (see source)';
}

function isOpenLicence(rightsUrl) {
  const r = String(rightsUrl || '').toLowerCase();
  return (
    r.includes('publicdomain/zero') ||
    r.includes('publicdomain/mark') ||
    r.includes('creativecommons.org/licenses/by')
  );
}

export async function fetchEuropeanaItems({ maxTotal = 20 } = {}) {
  const apiKey = await loadEnvKey('EUROPEANA_API_KEY');

  if (!apiKey || apiKey === 'your_free_europeana_api_key_here') {
    console.log('\n[Europeana] Skipped — no EUROPEANA_API_KEY found in .env.');
    console.log('  To add European museum objects later:');
    console.log('  1. Get a free key at https://pro.europeana.eu/page/get-api');
    console.log('  2. Copy .env.example to .env and paste your key.');
    console.log('  3. Run: npm run fetch:europeana');
    return [];
  }

  console.log('\n[Europeana] Searching open-access museum objects...');
  const url =
    `${BASE}?wskey=${encodeURIComponent(apiKey)}` +
    `&query=${encodeURIComponent('sculpture OR vessel OR painting OR manuscript')}` +
    `&reusability=open&media=true&rows=${Math.min(maxTotal * 2, 50)}`;

  let payload;
  try {
    const res = await fetch(url);
    if (!res.ok) {
      console.warn(`  ! Europeana API returned HTTP ${res.status}. Check your API key.`);
      return [];
    }
    payload = await res.json();
  } catch (err) {
    console.warn(`  ! Europeana fetch error: ${err.message}`);
    return [];
  }

  const results = [];
  for (const item of payload.items || []) {
    if (results.length >= maxTotal) break;

    const rightsUrl = Array.isArray(item.rights) ? item.rights[0] : item.rights || '';
    if (!isOpenLicence(rightsUrl)) continue;

    const imageUrl =
      (Array.isArray(item.edmPreview) && item.edmPreview[0]) ||
      (Array.isArray(item.edmIsShownBy) && item.edmIsShownBy[0]) ||
      '';
    if (!imageUrl) continue;

    const ok = await checkImageLoads(imageUrl);
    if (!ok) continue;

    const title = Array.isArray(item.title) ? item.title[0] : item.title || 'Untitled';
    const provider =
      (Array.isArray(item.dataProvider) && item.dataProvider[0]) ||
      (Array.isArray(item.provider) && item.provider[0]) ||
      'European Museum';
    const museumCountry =
      (Array.isArray(item.country) && item.country[0]) || 'Europe';
    const period =
      (Array.isArray(item.year) && item.year[0]) ||
      'Not recorded';
    const description =
      (Array.isArray(item.dcDescription) && item.dcDescription[0]) || '';
    const objectType =
      (Array.isArray(item.type) && item.type[0]) || 'Object';

    const country = detectCountry(
      Array.isArray(item.edmPlaceLabelLangAware?.en) ? item.edmPlaceLabelLangAware.en.join(' ') : '',
      museumCountry
    );

    results.push(
      normalizeItem({
        id: `eur-${String(item.id || results.length).replace(/[^a-zA-Z0-9_-]/g, '-')}`,
        name: cleanText(title),
        type: cleanText(objectType),
        country: country !== 'Not recorded' ? country : museumCountry,
        period: cleanText(String(period)),
        image: imageUrl,
        imageCredit: `${cleanText(provider)} via Europeana`,
        licence: licenceLabel(rightsUrl),
        museum: cleanText(provider),
        museumCountry: cleanText(museumCountry),
        findSpot: 'Not recorded',
        howFound: 'Not recorded',
        journey: [],
        history: cleanText(description) || 'Not recorded',
        sourceUrl:
          (Array.isArray(item.guid) && item.guid) ||
          item.guid ||
          (Array.isArray(item.edmIsShownAt) && item.edmIsShownAt[0]) ||
          '',
      })
    );
  }

  console.log(`[Europeana] Total verified items: ${results.length}`);
  return results;
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('fetch-europeana.mjs')) {
  const items = await fetchEuropeanaItems();
  await writeFile('src/data/europeana-items.json', JSON.stringify(items, null, 2));
  console.log(`Saved ${items.length} items to src/data/europeana-items.json`);
}
