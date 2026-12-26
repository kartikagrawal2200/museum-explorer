import metItems from '../data/met-items.json';
import cmaItems from '../data/cma-items.json';
import aicItems from '../data/aic-items.json';
import europeanaItems from '../data/europeana-items.json';
import indiaItems from '../data/india-items.json';
import manualItems from '../data/manual-items.json';

function cleanValue(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : 'Not recorded';
}

export function getAllItems() {
  const combined = [
    ...(Array.isArray(metItems) ? metItems : []),
    ...(Array.isArray(cmaItems) ? cmaItems : []),
    ...(Array.isArray(aicItems) ? aicItems : []),
    ...(Array.isArray(europeanaItems) ? europeanaItems : []),
    ...(Array.isArray(indiaItems) ? indiaItems : []),
    ...(Array.isArray(manualItems) ? manualItems : []),
  ];

  const seen = new Set();
  const items = [];

  for (const raw of combined) {
    if (!raw || !raw.id || seen.has(raw.id)) continue;
    seen.add(raw.id);
    items.push({
      id: raw.id,
      name: cleanValue(raw.name),
      originalName: typeof raw.originalName === 'string' ? raw.originalName.trim() : '',
      type: cleanValue(raw.type),
      originalType: cleanValue(raw.originalType || raw.type),
      originalTypeRaw: typeof raw.originalTypeRaw === 'string' ? raw.originalTypeRaw.trim() : '',
      country: cleanValue(raw.country),
      period: cleanValue(raw.period),
      image: typeof raw.image === 'string' ? raw.image.trim() : '',
      localCardImage: typeof raw.localCardImage === 'string' ? raw.localCardImage.trim() : '',
      localLargeImage: typeof raw.localLargeImage === 'string' ? raw.localLargeImage.trim() : '',
      imageCredit: cleanValue(raw.imageCredit),
      licence: cleanValue(raw.licence),
      licenceUrl: typeof raw.licenceUrl === 'string' ? raw.licenceUrl.trim() : '',
      museum: cleanValue(raw.museum),
      museumCountry: cleanValue(raw.museumCountry),
      museumCity: cleanValue(raw.museumCity),
      material: cleanValue(raw.material),
      findSpot: cleanValue(raw.findSpot),
      howFound: cleanValue(raw.howFound),
      journey: Array.isArray(raw.journey) ? raw.journey : [],
      history: cleanValue(raw.history),
      originalHistory: typeof raw.originalHistory === 'string' ? raw.originalHistory.trim() : '',
      isMachineTranslated: Boolean(raw.isMachineTranslated),
      aboutSource: typeof raw.aboutSource === 'string' ? raw.aboutSource.trim() : '',
      aboutSourceUrl: typeof raw.aboutSourceUrl === 'string' ? raw.aboutSourceUrl.trim() : '',
      aboutLicence: typeof raw.aboutLicence === 'string' ? raw.aboutLicence.trim() : '',
      aboutLicenceUrl: typeof raw.aboutLicenceUrl === 'string' ? raw.aboutLicenceUrl.trim() : '',
      relatedLinks: Array.isArray(raw.relatedLinks) ? raw.relatedLinks : [],
      sourceUrl: typeof raw.sourceUrl === 'string' ? raw.sourceUrl.trim() : '',
    });
  }

  return items;
}

/**
 * Builds country profile cards directly from the loaded dataset (no invented facts).
 * Picks the top countries with the most objects first.
 */
export function getCountryProfiles(items, limit = 8) {
  const map = new Map();

  for (const item of items) {
    if (!item.country || item.country === 'Not recorded') continue;
    if (!map.has(item.country)) {
      map.set(item.country, {
        country: item.country,
        count: 0,
        types: new Set(),
        museums: new Set(),
        image: item.image,
        sampleTitle: item.name,
      });
    }
    const entry = map.get(item.country);
    entry.count += 1;
    if (item.type && item.type !== 'Not recorded') entry.types.add(item.type);
    if (item.museum && item.museum !== 'Not recorded') entry.museums.add(item.museum);
    if (!entry.image && item.image) {
      entry.image = item.image;
      entry.sampleTitle = item.name;
    }
  }

  return [...map.values()]
    .sort((a, b) => b.count - a.count || a.country.localeCompare(b.country))
    .slice(0, limit)
    .map((entry) => {
      const typeList = [...entry.types].slice(0, 3).join(', ');
      return {
        country: entry.country,
        count: entry.count,
        image: entry.image,
        sampleTitle: entry.sampleTitle,
        museumSummary: `${entry.museums.size} ${entry.museums.size === 1 ? 'museum' : 'museums'} represented`,
        description: `${entry.count} catalogued historical ${entry.count === 1 ? 'object' : 'objects'} from ${entry.country}${typeList ? `, including ${typeList.toLowerCase()}` : ''}.`,
      };
    });
}
