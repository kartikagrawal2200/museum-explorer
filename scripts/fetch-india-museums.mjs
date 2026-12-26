import { writeFile } from 'node:fs/promises';
import {
  cleanText,
  normalizeItem,
  checkImageLoads,
  sleep,
} from './normalize.mjs';

/**
 * Fetches 70–80 real historical objects kept in museums across India using:
 * 1. Official Wikidata SPARQL API
 * 2. Official Wikimedia Commons API (free-licence images only)
 * 3. Official English Wikipedia REST Summary API (ONLY when an exact
 *    Wikipedia sitelink exists for that Wikidata item)
 *
 * Rules:
 * - Zero scraping of museum, news, or media websites
 * - Zero invented facts (empty fields stay "Not recorded")
 * - Caps objects per museum for wide geographic diversity across India
 */
const WD_ENDPOINT = 'https://query.wikidata.org/sparql';
const COMMONS_API = 'https://commons.wikimedia.org/w/api.php';
const WIKI_SUMMARY_API = 'https://en.wikipedia.org/api/rest_v1/page/summary/';
const USER_AGENT = 'MuseumExplorer/1.0 (https://museum-explorer-two.vercel.app/; educational project)';

const MAX_TOTAL = 80;
const MAX_PER_MUSEUM = 12;

const SPARQL_QUERY = `
SELECT DISTINCT ?item ?itemLabel ?itemDescription ?museumLabel ?cityLabel ?findSpotLabel ?image ?inception ?materialLabel ?typeLabel ?enwiki WHERE {
  ?item wdt:P195 ?museum ;
        wdt:P18 ?image .
  ?museum wdt:P17 wd:Q668 .
  ?museum wdt:P31/wdt:P279* wd:Q33506 .
  OPTIONAL { ?museum wdt:P131 ?city . }
  OPTIONAL { ?item wdt:P189 ?findSpot . }
  OPTIONAL { ?item wdt:P571 ?inception . }
  OPTIONAL { ?item wdt:P186 ?material . }
  OPTIONAL { ?item wdt:P31 ?type . }
  OPTIONAL {
    ?enwiki schema:about ?item ;
            schema:isPartOf <https://en.wikipedia.org/> .
  }
  FILTER(NOT EXISTS { ?item wdt:P31/wdt:P279* wd:Q3305213 }) # paintings
  FILTER(NOT EXISTS { ?item wdt:P31/wdt:P279* wd:Q93184 })   # drawings
  FILTER(NOT EXISTS { ?item wdt:P31/wdt:P279* wd:Q87167 })   # manuscripts
  FILTER(NOT EXISTS { ?item wdt:P31/wdt:P279* wd:Q125191 })  # photographs
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
ORDER BY DESC(BOUND(?enwiki)) ?museumLabel
LIMIT 450
`;

const EXCLUDED_PATTERN =
  /\b(painting|miniature|folio|watercolor|watercolour|gouache|fresco|mural|photograph|photo|print|drawing|book|manuscript|illustration|edition|translation|album|stamp|portrait|sketch|engraving|lithograph|scroll|paper)\b/i;

function isFreeLicence(shortName = '') {
  const s = shortName.toLowerCase();
  return (
    s.includes('cc0') ||
    s.includes('public domain') ||
    s === 'pd' ||
    s.startsWith('pd-') ||
    s.includes('cc by') ||
    s.includes('cc-by')
  );
}

function formatYear(dateValue) {
  if (!dateValue) return 'Not recorded';
  const match = String(dateValue).match(/^(-?\d{1,4})/);
  if (!match) return 'Not recorded';
  const year = parseInt(match[1], 10);
  if (year < 0) return `${Math.abs(year)} BCE`;
  return `${year} CE`;
}

function fileNameFromCommonsUrl(url) {
  try {
    const parts = url.split('/');
    return decodeURIComponent(parts[parts.length - 1]);
  } catch {
    return '';
  }
}

function shortenSummary(text, maxChars = 320) {
  const cleaned = cleanText(text);
  if (!cleaned) return '';
  const sentences = cleaned.match(/[^.!?]+[.!?]+/g) || [cleaned];
  let out = '';
  for (const s of sentences) {
    if ((out + s).trim().length > maxChars && out) break;
    out += (out ? ' ' : '') + s.trim();
    if (out.length >= 160) break;
  }
  if (out.length > maxChars) {
    return out.slice(0, maxChars - 1).trimEnd() + '…';
  }
  return out;
}

async function getCommonsImageInfo(commonsUrl) {
  const fileName = fileNameFromCommonsUrl(commonsUrl);
  if (!fileName) return null;

  const url =
    `${COMMONS_API}?action=query&format=json&origin=*` +
    `&titles=${encodeURIComponent(`File:${fileName}`)}` +
    `&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=960`;

  try {
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (!res.ok) return null;
    const data = await res.json();
    const pages = Object.values(data.query?.pages || {});
    const info = pages[0]?.imageinfo?.[0];
    if (!info) return null;

    const meta = info.extmetadata || {};
    const licenceShort = cleanText(meta.LicenseShortName?.value || '');
    const licenceUrl = cleanText(meta.LicenseUrl?.value || '');
    const artist = cleanText(meta.Artist?.value || '');
    const attribution = cleanText(meta.Attribution?.value || '');

    if (!isFreeLicence(licenceShort)) return null;

    const finalImageUrl = info.thumburl || info.url || '';
    if (!finalImageUrl) return null;

    return {
      image: finalImageUrl,
      imageCredit: `${artist || attribution || 'Wikimedia Commons contributor'} (via Wikimedia Commons)`,
      licence: licenceShort || 'Free licence (see source)',
      licenceUrl: licenceUrl || '',
      commonsPageUrl: info.descriptionurl || '',
    };
  } catch {
    return null;
  }
}

async function getWikipediaSummary(enwikiUrl) {
  if (!enwikiUrl) return null;
  const parts = enwikiUrl.split('/wiki/');
  if (parts.length < 2) return null;
  const pageTitle = parts[1];

  try {
    const res = await fetch(`${WIKI_SUMMARY_API}${encodeURIComponent(decodeURIComponent(pageTitle))}`, {
      headers: { 'User-Agent': USER_AGENT },
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || data.type === 'disambiguation') return null;

    const extract = shortenSummary(data.extract || '');
    if (!extract || extract.length < 40) return null;

    return {
      summary: extract,
      articleUrl: data.content_urls?.desktop?.page || enwikiUrl,
      title: data.title || '',
    };
  } catch {
    return null;
  }
}

export async function fetchIndiaMuseumItems() {
  console.log('\n[India Museums] Querying Wikidata SPARQL API...');
  const sparqlUrl = `${WD_ENDPOINT}?format=json&query=${encodeURIComponent(SPARQL_QUERY)}`;

  let payload;
  try {
    const res = await fetch(sparqlUrl, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/sparql-results+json',
      },
    });
    if (!res.ok) {
      console.warn(`  ! Wikidata returned HTTP ${res.status}`);
      return { items: [], stats: {} };
    }
    payload = await res.json();
  } catch (err) {
    console.warn(`  ! Wikidata request failed: ${err.message}`);
    return { items: [], stats: {} };
  }

  const rows = payload.results?.bindings || [];
  console.log(`  Found ${rows.length} candidate rows. Checking licences, images & Wikipedia...`);

  const stats = {
    candidates: rows.length,
    excludedTypeOrTitle: 0,
    skippedBadLabel: 0,
    skippedMuseumCap: 0,
    skippedLicenceOrCommons: 0,
    skippedImageFailed: 0,
    withWikipediaSummary: 0,
    withoutWikipediaSummary: 0,
    doubtful: [],
  };

  const seenQids = new Set();
  const perMuseumCount = new Map();
  const results = [];

  for (const row of rows) {
    if (results.length >= MAX_TOTAL) break;

    const itemUri = row.item?.value || '';
    const qid = itemUri.split('/').pop() || '';
    if (!qid || seenQids.has(qid)) continue;

    const title = cleanText(row.itemLabel?.value || '');
    const museum = cleanText(row.museumLabel?.value || '');
    if (!title || /^Q\d+$/.test(title) || !museum || /^Q\d+$/.test(museum)) {
      stats.skippedBadLabel++;
      continue;
    }

    const museumCount = perMuseumCount.get(museum) || 0;
    if (museumCount >= MAX_PER_MUSEUM) {
      stats.skippedMuseumCap++;
      continue;
    }

    const rawType = cleanText(row.typeLabel?.value || '');
    const rawDesc = cleanText(row.itemDescription?.value || '');
    if (EXCLUDED_PATTERN.test(`${rawType} ${title} ${rawDesc}`)) {
      stats.excludedTypeOrTitle++;
      continue;
    }

    const commonsRawUrl = row.image?.value || '';
    if (!commonsRawUrl) {
      stats.skippedLicenceOrCommons++;
      continue;
    }

    const commonsInfo = await getCommonsImageInfo(commonsRawUrl);
    if (!commonsInfo) {
      stats.skippedLicenceOrCommons++;
      continue;
    }

    const loads = await checkImageLoads(commonsInfo.image, 7000);
    if (!loads) {
      stats.skippedImageFailed++;
      continue;
    }

    seenQids.add(qid);
    perMuseumCount.set(museum, museumCount + 1);

    const enwikiUrl = row.enwiki?.value || '';
    let wikiInfo = null;
    if (enwikiUrl) {
      wikiInfo = await getWikipediaSummary(enwikiUrl);
    }

    const material = cleanText(row.materialLabel?.value || '');
    const city = cleanText(row.cityLabel?.value || '');
    const findSpotRaw = cleanText(row.findSpotLabel?.value || '');
    const findSpot =
      findSpotRaw && !/^Q\d+$/.test(findSpotRaw) ? findSpotRaw : 'Not recorded';

    const historyText = wikiInfo
      ? wikiInfo.summary
      : 'Not recorded';

    if (wikiInfo) {
      stats.withWikipediaSummary++;
    } else {
      stats.withoutWikipediaSummary++;
    }

    if (!wikiInfo && (!rawType || rawType === 'Object' || /^Q\d+$/.test(rawType))) {
      stats.doubtful.push({
        id: `wd-${qid}`,
        name: title,
        museum,
        reason: 'Missing both Wikipedia article and specific Wikidata object type',
      });
    }

    const relatedLinks = [];
    if (wikiInfo) {
      relatedLinks.push({ label: `Wikipedia: ${wikiInfo.title || title}`, url: wikiInfo.articleUrl });
    }
    relatedLinks.push({ label: `Wikidata item (${qid})`, url: itemUri });
    if (commonsInfo.commonsPageUrl) {
      relatedLinks.push({ label: 'Wikimedia Commons file page', url: commonsInfo.commonsPageUrl });
    }

    const normalized = normalizeItem({
      id: `wd-${qid}`,
      name: title,
      type: rawType && !/^Q\d+$/.test(rawType) ? rawType : 'Object',
      originalType: rawType && !/^Q\d+$/.test(rawType) ? rawType : 'Not recorded',
      country: 'India',
      period: formatYear(row.inception?.value),
      image: commonsInfo.image,
      imageCredit: commonsInfo.imageCredit,
      licence: commonsInfo.licence,
      museum,
      museumCountry: 'India',
      findSpot,
      howFound: 'Not recorded',
      journey: [],
      history: historyText,
      sourceUrl: wikiInfo?.articleUrl || commonsInfo.commonsPageUrl || itemUri,
    });

    // Optional rich fields verified from official APIs
    if (commonsInfo.licenceUrl) normalized.licenceUrl = commonsInfo.licenceUrl;
    if (city && !/^Q\d+$/.test(city)) normalized.museumCity = city;
    if (material && !/^Q\d+$/.test(material)) normalized.material = material;
    if (wikiInfo) {
      normalized.aboutSource = 'Wikipedia';
      normalized.aboutSourceUrl = wikiInfo.articleUrl;
      normalized.aboutLicence = 'CC BY-SA 4.0';
      normalized.aboutLicenceUrl = 'https://creativecommons.org/licenses/by-sa/4.0/';
    }
    normalized.relatedLinks = relatedLinks;

    results.push(normalized);
    await sleep(100);
  }

  console.log(`[India Museums] Verified total: ${results.length}`);
  console.log('[India Museums] Stats:', JSON.stringify(stats, null, 2));
  return { items: results, stats };
}

if (
  import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('fetch-india-museums.mjs')
) {
  const { items, stats } = await fetchIndiaMuseumItems();
  await writeFile('src/data/india-items.json', JSON.stringify(items, null, 2));
  await writeFile('scripts/india-audit.json', JSON.stringify(stats, null, 2));
  console.log(`Saved ${items.length} items to src/data/india-items.json`);
}
