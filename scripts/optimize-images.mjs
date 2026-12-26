import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import sharp from 'sharp';

/**
 * Downloads each object image from The Met, Cleveland Museum of Art, and
 * Indian museums (Wikidata / Wikimedia Commons) ONCE and saves two WebP copies
 * into public/images/:
 *   - card:  max 480px wide, target <= 40 KB  (no upscale, no crop)
 *   - large: max 1200px wide, target <= 200 KB (no upscale, no crop)
 *
 * Content hash in filenames ensures long immutable caching is always safe.
 * NO Europeana images are touched.
 */
const OUT_DIR = 'public/images';
const DATA_FILES = [
  'src/data/met-items.json',
  'src/data/cma-items.json',
  'src/data/india-items.json',
];
const USER_AGENT =
  'MuseumExplorer/1.0 (https://museum-explorer-two.vercel.app/; educational open-access project)';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function encodeTargetWebp(buffer, maxWidth, targetBytes, startQuality = 80, minQuality = 38) {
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

async function run() {
  if (!existsSync(OUT_DIR)) {
    await mkdir(OUT_DIR, { recursive: true });
  }

  let totalOriginalBytes = 0;
  let totalCardBytes = 0;
  let totalLargeBytes = 0;
  let succeeded = 0;
  const failed = [];
  const sampleStats = [];

  for (const file of DATA_FILES) {
    const items = JSON.parse(await readFile(file, 'utf8'));
    console.log(`\nProcessing ${file} (${items.length} items)...`);

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item.image || !/^https?:\/\//i.test(item.image)) {
        failed.push({ id: item.id, name: item.name, reason: 'Missing remote image URL' });
        continue;
      }

      const safeId = String(item.id).replace(/[^a-zA-Z0-9_-]/g, '-');

      try {
        const res = await fetch(item.image, {
          headers: { 'User-Agent': USER_AGENT },
          redirect: 'follow',
        });
        if (!res.ok) {
          failed.push({ id: item.id, name: item.name, reason: `HTTP ${res.status}` });
          continue;
        }

        const arrayBuf = await res.arrayBuffer();
        const origBuf = Buffer.from(arrayBuf);
        const hash = createHash('sha1').update(origBuf).digest('hex').slice(0, 8);

        const cardName = `${safeId}-card-${hash}.webp`;
        const largeName = `${safeId}-large-${hash}.webp`;
        const cardPath = join(OUT_DIR, cardName);
        const largePath = join(OUT_DIR, largeName);

        const cardBuf = await encodeTargetWebp(origBuf, 480, 40 * 1024, 78, 34);
        const largeBuf = await encodeTargetWebp(origBuf, 1200, 200 * 1024, 82, 42);

        await writeFile(cardPath, cardBuf);
        await writeFile(largePath, largeBuf);

        item.localCardImage = `/images/${cardName}`;
        item.localLargeImage = `/images/${largeName}`;

        totalOriginalBytes += origBuf.length;
        totalCardBytes += cardBuf.length;
        totalLargeBytes += largeBuf.length;
        succeeded++;

        if (sampleStats.length < 6) {
          sampleStats.push({
            id: item.id,
            origKB: (origBuf.length / 1024).toFixed(1),
            cardKB: (cardBuf.length / 1024).toFixed(1),
            largeKB: (largeBuf.length / 1024).toFixed(1),
          });
        }

        if ((i + 1) % 15 === 0 || i + 1 === items.length) {
          console.log(`  ${i + 1}/${items.length} done`);
        }

        // Polite pause between remote image requests
        await sleep(160);
      } catch (err) {
        failed.push({ id: item.id, name: item.name, reason: err.message });
      }
    }

    await writeFile(file, JSON.stringify(items, null, 2));
  }

  const mb = (b) => (b / (1024 * 1024)).toFixed(2);
  console.log('\n=== IMAGE OPTIMIZATION REPORT ===');
  console.log(`Succeeded: ${succeeded}`);
  console.log(`Failed:    ${failed.length}`);
  console.log(`Total original remote size: ${mb(totalOriginalBytes)} MB`);
  console.log(`Total card WebP (480px):    ${mb(totalCardBytes)} MB (avg ${((totalCardBytes / Math.max(1, succeeded)) / 1024).toFixed(1)} KB/image)`);
  console.log(`Total large WebP (1200px):  ${mb(totalLargeBytes)} MB (avg ${((totalLargeBytes / Math.max(1, succeeded)) / 1024).toFixed(1)} KB/image)`);
  console.log('Sample items (KB):', sampleStats);
  if (failed.length > 0) {
    console.log('Failed items:', failed);
  }
}

run().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
