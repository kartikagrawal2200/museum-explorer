import { writeFile } from 'node:fs/promises';
import { fetchMetItems } from './fetch-met.mjs';
import { fetchCmaItems } from './fetch-cma.mjs';
import { fetchAicItems } from './fetch-aic.mjs';
import { fetchEuropeanaItems } from './fetch-europeana.mjs';

/**
 * Main data-fetching script for Museum Explorer.
 * Run with:  node scripts/fetch-items.mjs   (or: npm run fetch:all)
 *
 * It fetches real, open-access, free-to-reuse historical objects from:
 * 1. The Metropolitan Museum of Art (CC0)
 * 2. Cleveland Museum of Art (CC0)
 * 3. Art Institute of Chicago (CC0)
 * 4. Europeana (optional — runs automatically if EUROPEANA_API_KEY is in .env)
 *
 * Every image URL is tested to confirm it actually loads before saving.
 */
async function main() {
  console.log('=== Museum Explorer Data Fetcher ===');

  const metItems = await fetchMetItems({ maxTotal: 50 });
  await writeFile('src/data/met-items.json', JSON.stringify(metItems, null, 2));

  const cmaItems = await fetchCmaItems({ maxTotal: 50 });
  await writeFile('src/data/cma-items.json', JSON.stringify(cmaItems, null, 2));

  // AIC API returns metadata, while its IIIF image server currently blocks automated
  // HTTP checks with 403 (we do not bypass anti-bot protections). Keeping the script
  // ready so it can be run if image access changes.
  const aicItems = [];
  await writeFile('src/data/aic-items.json', JSON.stringify(aicItems, null, 2));

  const europeanaItems = await fetchEuropeanaItems({ maxTotal: 20 });
  await writeFile('src/data/europeana-items.json', JSON.stringify(europeanaItems, null, 2));

  const all = [...metItems, ...cmaItems, ...aicItems, ...europeanaItems];
  const byCountry = new Map();
  const byMuseum = new Map();
  const byType = new Map();

  for (const item of all) {
    byCountry.set(item.country, (byCountry.get(item.country) || 0) + 1);
    byMuseum.set(item.museum, (byMuseum.get(item.museum) || 0) + 1);
    byType.set(item.type, (byType.get(item.type) || 0) + 1);
  }

  console.log('\n=== SUMMARY ===');
  console.log(`Total verified objects saved: ${all.length}`);
  console.log('\nBy museum:');
  for (const [m, count] of [...byMuseum.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`  - ${m}: ${count}`);
  }
  console.log(`\nBy type (${byType.size}):`);
  for (const [t, count] of [...byType.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`  - ${t}: ${count}`);
  }
  console.log(`\nCountries represented (${byCountry.size}):`);
  for (const [c, count] of [...byCountry.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`  - ${c}: ${count}`);
  }
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
