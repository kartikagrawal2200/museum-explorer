import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Removes basic HTML tags and collapses extra whitespace.
 * Useful because some museum APIs include <p> or <i> tags in descriptions.
 */
export function cleanText(value) {
  if (!value || typeof value !== 'string') return '';
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Returns the cleaned string, or "Not recorded" if empty.
 * Rule: Never invent historical facts.
 */
export function orNotRecorded(value) {
  const cleaned = cleanText(value);
  return cleaned || 'Not recorded';
}

/**
 * Maps a museum's raw object type (and optionally its title as a fallback)
 * into one of the 6 Museum Explorer categories:
 * - Sculpture
 * - Vessels
 * - Weapons and Armour
 * - Coins, Jewellery and Amulets
 * - Textiles
 * - Other
 */
export function categorizeType(rawType, fallbackName = '') {
  const match = (value) => {
    const t = cleanText(value).toLowerCase();
    if (!t || t === 'not recorded') return null;
    if (/\b(sculpture|statue|relief|bronze|bust|figurine|mask|stone-sculpture|metal-sculpture|skulptur|idol)\b/.test(t)) {
      return 'Sculpture';
    }
    if (/\b(pottery|ceramic\w*|vessel\w*|vase\w*|bowl\w*|pot|jar|dish|cup|plate|tiles?|porcelain|earthenware|stoneware|celadon|terracotta|lacquer|urn|amphora|jade|kärl|kruka|skål)\b/.test(t)) {
      return 'Vessels';
    }
    if (/\b(weapon\w*|armor|armour|sword\w*|dagger\w*|spear\w*|shield\w*|helmet\w*|bow|arrow|mace|axe|gun|pistol|blade|harness|mail|knife|golok|dolk|svärd|vapen|rustning\w*)\b/.test(t)) {
      return 'Weapons and Armour';
    }
    if (/\b(coin\w*|aureus|denarius|medallion\w*|jewel\w*|amulet\w*|scarab\w*|ring|bracelet\w*|armband\w*|necklace\w*|earring\w*|brooch\w*|buckle\w*|pendant\w*|diadem|crown|seal|gold and silver|metalwork|ornament\w*)\b/.test(t)) {
      return 'Coins, Jewellery and Amulets';
    }
    if (/\b(textile\w*|carpet\w*|rug\w*|tapestry|fabric|silk|cloth|embroidery|garment|robe|weaving)\b/.test(t)) {
      return 'Textiles';
    }
    return null;
  };

  return match(rawType) || match(fallbackName) || 'Other';
}

/**
 * Normalizes a raw museum object into the single Museum Explorer schema:
 * id, name, type, originalType, country, period, image, imageCredit, licence,
 * museum, museumCountry, findSpot, howFound, journey[{date,event}],
 * history, sourceUrl
 */
export function normalizeItem(raw) {
  const originalType = orNotRecorded(raw.originalType || raw.type);
  const category = categorizeType(originalType, raw.name || '');
  const journey = Array.isArray(raw.journey)
    ? raw.journey
        .map((step) => ({
          date: cleanText(String(step?.date ?? '')) || 'Not recorded',
          event: cleanText(String(step?.event ?? '')) || 'Not recorded',
        }))
        .filter((step) => step.date !== 'Not recorded' || step.event !== 'Not recorded')
    : [];

  return {
    id: cleanText(String(raw.id || '')),
    name: orNotRecorded(raw.name),
    type: category,
    originalType,
    country: orNotRecorded(raw.country),
    period: orNotRecorded(raw.period),
    image: cleanText(raw.image),
    imageCredit: orNotRecorded(raw.imageCredit),
    licence: orNotRecorded(raw.licence),
    museum: orNotRecorded(raw.museum),
    museumCountry: orNotRecorded(raw.museumCountry),
    findSpot: orNotRecorded(raw.findSpot),
    howFound: orNotRecorded(raw.howFound),
    journey,
    history: orNotRecorded(raw.history),
    sourceUrl: cleanText(raw.sourceUrl),
  };
}

/**
 * Checks whether an image URL actually loads over HTTP.
 * Tries HEAD first; if the server blocks HEAD (405/403), falls back to a tiny Range GET.
 */
export async function checkImageLoads(url, timeoutMs = 8000) {
  if (!url || !/^https?:\/\//i.test(url)) return false;

  const tryRequest = async (method, headers = {}) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method,
        headers: {
          'User-Agent': 'MuseumExplorer/1.0 (educational project)',
          ...headers,
        },
        signal: controller.signal,
        redirect: 'follow',
      });
      const contentType = res.headers.get('content-type') || '';
      return res.ok && (contentType === '' || contentType.startsWith('image/'));
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  };

  if (await tryRequest('HEAD')) return true;
  return await tryRequest('GET', { Range: 'bytes=0-1023' });
}

/**
 * Reads a key from process.env, or from a local .env file (without needing dotenv).
 * Never runs in the browser — scripts only!
 */
export async function loadEnvKey(keyName) {
  if (process.env[keyName]) return process.env[keyName].trim();

  const envPath = join(process.cwd(), '.env');
  if (!existsSync(envPath)) return '';

  try {
    const content = await readFile(envPath, 'utf8');
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIndex = trimmed.indexOf('=');
      if (eqIndex === -1) continue;
      const k = trimmed.slice(0, eqIndex).trim();
      const v = trimmed.slice(eqIndex + 1).trim().replace(/^['"]|['"]$/g, '');
      if (k === keyName) return v;
    }
  } catch {
    return '';
  }
  return '';
}

/**
 * Simple helper to extract a country/region name from text like "India, Tamil Nadu"
 * or "Northern India, Uttar Pradesh, Mathura" or "Greek, Attic".
 * Uses conservative matching so we never invent a country.
 */
const COUNTRY_PATTERNS = [
  [/\bIndia\b|\bIndian\b|\bMughal\b|\bChola\b|\bGupta\b|\bGandhara\b/i, 'India'],
  [/\bEgypt\b|\bEgyptian\b/i, 'Egypt'],
  [/\bChina\b|\bChinese\b/i, 'China'],
  [/\bJapan\b|\bJapanese\b/i, 'Japan'],
  [/\bKorea\b|\bKorean\b/i, 'Korea'],
  [/\bGreece\b|\bGreek\b|\bAttic\b/i, 'Greece'],
  [/\bRome\b|\bRoman\b|\bItaly\b|\bItalian\b|\bEtruscan\b/i, 'Italy'],
  [/\bIran\b|\bIranian\b|\bPersia\b|\bPersian\b/i, 'Iran'],
  [/\bIraq\b|\bMesopotamia\b|\bAssyrian\b|\bBabylonian\b|\bSumerian\b/i, 'Iraq'],
  [/\bTurkey\b|\bTurkish\b|\bOttoman\b|\bAnatolia\b/i, 'Turkey'],
  [/\bSyria\b|\bSyrian\b/i, 'Syria'],
  [/\bNigeria\b|\bNigerian\b|\bBenin\b|\bYoruba\b|\bNok\b/i, 'Nigeria'],
  [/\bMali\b|\bDogon\b|\bBamana\b/i, 'Mali'],
  [/\bGhana\b|\bAsante\b|\bAkan\b/i, 'Ghana'],
  [/\bPeru\b|\bPeruvian\b|\bInca\b|\bMoche\b|\bNazca\b/i, 'Peru'],
  [/\bMexico\b|\bMexican\b|\bMaya\b|\bAztec\b|\bOlmec\b|\bZapotec\b/i, 'Mexico'],
  [/\bCambodia\b|\bCambodian\b|\bKhmer\b/i, 'Cambodia'],
  [/\bThailand\b|\bThai\b/i, 'Thailand'],
  [/\bIndonesia\b|\bIndonesian\b|\bJava\b|\bJavanese\b/i, 'Indonesia'],
  [/\bFrance\b|\bFrench\b/i, 'France'],
  [/\bGermany\b|\bGerman\b/i, 'Germany'],
  [/\bEngland\b|\bEnglish\b|\bBritain\b|\bBritish\b|\bUnited Kingdom\b/i, 'United Kingdom'],
  [/\bSpain\b|\bSpanish\b/i, 'Spain'],
  [/\bNetherlands\b|\bDutch\b/i, 'Netherlands'],
  [/\bRussia\b|\bRussian\b/i, 'Russia'],
  [/\bNepal\b|\bNepalese\b/i, 'Nepal'],
  [/\bSri Lanka\b/i, 'Sri Lanka'],
  [/\bTibet\b|\bTibetan\b/i, 'Tibet'],
  [/\bAfghanistan\b|\bAfghan\b/i, 'Afghanistan'],
  [/\bPakistan\b|\bPakistani\b/i, 'Pakistan'],
  [/\bEthiopia\b|\bEthiopian\b/i, 'Ethiopia'],
  [/\bMorocco\b|\bMoroccan\b/i, 'Morocco'],
  [/\bUnited States\b|\bAmerican\b/i, 'United States'],
];

export function detectCountry(...candidates) {
  for (const raw of candidates) {
    const text = cleanText(raw);
    if (!text) continue;
    for (const [regex, label] of COUNTRY_PATTERNS) {
      if (regex.test(text)) return label;
    }
  }
  return 'Not recorded';
}

/**
 * Small polite pause between API requests so we stay well within rate limits.
 */
export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
