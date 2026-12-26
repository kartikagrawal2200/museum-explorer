/**
 * Short display labels for cards so labels never truncate or crowd the period.
 */
export function shortCategoryLabel(type) {
  switch (type) {
    case 'Sculpture':
      return 'Sculpture';
    case 'Vessels':
    case 'Pottery and Vessels':
      return 'Vessels';
    case 'Coins, Jewellery and Amulets':
      return 'Jewellery & Coins';
    case 'Weapons and Armour':
      return 'Weapons';
    case 'Textiles':
      return 'Textiles';
    case 'Other':
      return 'Other';
    default:
      return type && type !== 'Not recorded' ? type : 'Other';
  }
}

/**
 * Extracts labeled metadata fields (Medium, Dimensions, Department, etc.)
 * from The Met's combined metadata string without inventing any facts.
 */
export function parseMetadata(history) {
  if (!history || history === 'Not recorded') {
    return {
      isStructuredMetadata: false,
      material: 'Not recorded',
      dimensions: 'Not recorded',
      department: 'Not recorded',
      maker: 'Not recorded',
      dynasty: 'Not recorded',
      reign: 'Not recorded',
      description: 'Not recorded',
    };
  }

  const isStructured = /^(Medium|Dimensions|Department|Maker\/Artist|Dynasty|Reign):/.test(
    history.trim()
  );

  if (!isStructured) {
    return {
      isStructuredMetadata: false,
      material: 'Not recorded',
      dimensions: 'Not recorded',
      department: 'Not recorded',
      maker: 'Not recorded',
      dynasty: 'Not recorded',
      reign: 'Not recorded',
      description: history,
    };
  }

  const extract = (label) => {
    const regex = new RegExp(
      `${label}:\\s*(.+?)(?=\\.\\s*(?:Medium|Dimensions|Department|Maker\\/Artist|Dynasty|Reign):|\\.$|$)`
    );
    const match = history.match(regex);
    return match ? match[1].trim() : 'Not recorded';
  };

  return {
    isStructuredMetadata: true,
    material: extract('Medium'),
    dimensions: extract('Dimensions'),
    department: extract('Department'),
    maker: extract('Maker/Artist'),
    dynasty: extract('Dynasty'),
    reign: extract('Reign'),
    description: 'Not recorded',
  };
}

/**
 * Returns what should appear as the card's description:
 * - The museum's own description if the source provides one.
 * - Otherwise ONLY material and country (never dimensions or department,
 *   and never invented history).
 */
export function getCardDescription(item) {
  const parsed = parseMetadata(item.history);
  if (!parsed.isStructuredMetadata && parsed.description !== 'Not recorded') {
    return parsed.description;
  }

  const parts = [];
  if (parsed.material && parsed.material !== 'Not recorded') {
    parts.push(parsed.material);
  }
  if (item.country && item.country !== 'Not recorded') {
    parts.push(item.country);
  }
  return parts.length ? parts.join(' · ') : 'Not recorded';
}

/**
 * Classifies a free-text period string into a broad historical era bucket
 * so the Period filter stays clean and easy to use.
 * Returns "Not recorded" if empty or unrecognized.
 */
export function getPeriodBucket(period) {
  if (!period || period === 'Not recorded') return 'Not recorded';
  const p = period.toLowerCase();

  if (/\bb\.?c\.?e?\b|\bb\.?c\b/.test(p)) {
    return 'BCE (Ancient)';
  }

  // Extract first 3-4 digit year if present
  const yearMatch = p.match(/\b(\d{3,4})\b/);
  if (yearMatch) {
    const year = parseInt(yearMatch[1], 10);
    if (year < 1000) return '1st – 10th century CE';
    if (year < 1500) return '11th – 15th century CE';
    if (year < 1800) return '16th – 18th century CE';
    return '19th century & later';
  }

  // Extract century if written like "7th century"
  const centuryMatch = p.match(/\b(\d{1,2})(?:st|nd|rd|th)\s*century/);
  if (centuryMatch) {
    const c = parseInt(centuryMatch[1], 10);
    if (c <= 10) return '1st – 10th century CE';
    if (c <= 15) return '11th – 15th century CE';
    if (c <= 18) return '16th – 18th century CE';
    return '19th century & later';
  }

  return 'Other / Unspecified';
}

/**
 * Returns the official Creative Commons licence URL for a licence label.
 */
export function getLicenceUrl(licence) {
  const l = String(licence || '').toLowerCase();
  if (l.includes('cc0')) return 'https://creativecommons.org/publicdomain/zero/1.0/';
  if (l.includes('public domain mark') || l.includes('pdm')) {
    return 'https://creativecommons.org/publicdomain/mark/1.0/';
  }
  if (l.includes('by-sa')) return 'https://creativecommons.org/licenses/by-sa/4.0/';
  if (l.includes('cc by')) return 'https://creativecommons.org/licenses/by/4.0/';
  return '';
}
