import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { RevealOnScroll } from '../components/RevealOnScroll.jsx';
import { getAllItems } from '../utils/loadItems.js';

export default function About() {
  const { stats, showcaseImages } = useMemo(() => {
    const items = getAllItems();
    const byMuseum = new Map();
    const countries = new Set();
    const categories = new Set();

    for (const item of items) {
      byMuseum.set(item.museum, (byMuseum.get(item.museum) || 0) + 1);
      if (item.country && item.country !== 'Not recorded') countries.add(item.country);
      if (item.type && item.type !== 'Not recorded') categories.add(item.type);
    }

    // Pick 3 distinct verified real objects for banner + alternating rows
    const imgs = [];
    const seen = new Set();
    for (const item of items) {
      if (imgs.length >= 3) break;
      if (!item.image || seen.has(item.country)) continue;
      seen.add(item.country);
      imgs.push(item);
    }

    return {
      stats: {
        total: items.length,
        countries: countries.size,
        museumsCount: byMuseum.size,
        categories: categories.size,
        museums: [...byMuseum.entries()].sort((a, b) => b[1] - a[1]),
      },
      showcaseImages: imgs,
    };
  }, []);

  const heroObj = showcaseImages[0];
  const rowObjOne = showcaseImages[1] || heroObj;
  const rowObjTwo = showcaseImages[2] || heroObj;

  return (
    <main className="ed-page">
      {/* Full-width editorial banner */}
      <section className="ed-banner">
        <div className="ed-banner-inner">
          <div className="ed-banner-text">
            <Link to="/" className="back-link ed-back">
              ← Back to all objects
            </Link>
            <p className="story-eyebrow">ABOUT MUSEUM EXPLORER</p>
            <h1 className="ed-display-title">
              A quiet window into world heritage
            </h1>
            <p className="ed-lead">
              Museum Explorer is a free website for discovering historical objects from around
              the world — including sculptures, vessels, jewellery, coins, weapons, armour, and
              textiles. Explore <strong>{stats.total}</strong> objects from{' '}
              <strong>{stats.countries}</strong> countries in one calm, easy-to-browse place.
            </p>
          </div>
          {heroObj && (
            <div className="ed-banner-media">
              <div className="ed-gold-frame">
                <img
                  src={heroObj.image}
                  alt={heroObj.name}
                  className="ed-frame-img"
                />
              </div>
              <p className="ed-caption notranslate">
                {heroObj.name} · {heroObj.museum}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Alternating row 1: Text left, image right */}
      <section className="ed-section">
        <RevealOnScroll className="ed-alt-row">
          <div className="ed-alt-text">
            <p className="story-eyebrow">01 · HOW TO EXPLORE</p>
            <h2 className="ed-row-heading">Browse by story, era, or curiosity</h2>
            <p className="ed-body">
              Browse the featured highlights or pick a category tile to jump straight to objects
              you like. Use the search box and filters to look through the entire collection by
              name, country, museum, category, or time period.
            </p>
            <p className="ed-body">
              Click any card to open a quick summary, or open its full page to zoom in on the
              object, read its recorded details, and follow its journey to the museum. Whenever a
              museum record does not include a detail, the site simply shows{' '}
              <strong>&ldquo;Not recorded&rdquo;</strong>.
            </p>
          </div>
          {rowObjOne && (
            <div className="ed-alt-media">
              <div className="ed-gold-frame">
                <img
                  src={rowObjOne.image}
                  alt={rowObjOne.name}
                  className="ed-frame-img"
                  loading="lazy"
                />
              </div>
            </div>
          )}
        </RevealOnScroll>
      </section>

      {/* Wide strip of real numbers */}
      <section className="ed-stats-band" aria-label="Collection numbers">
        <div className="ed-stats-inner">
          <div className="ed-stat">
            <span className="ed-stat-num">{stats.total}</span>
            <span className="ed-stat-label">Verified Objects</span>
          </div>
          <div className="ed-stat">
            <span className="ed-stat-num">{stats.countries}</span>
            <span className="ed-stat-label">Origin Countries</span>
          </div>
          <div className="ed-stat">
            <span className="ed-stat-num">{stats.museumsCount}</span>
            <span className="ed-stat-label">Museums Represented</span>
          </div>
          <div className="ed-stat">
            <span className="ed-stat-num">{stats.categories}</span>
            <span className="ed-stat-label">Object Categories</span>
          </div>
        </div>
      </section>

      {/* Alternating row 2: Image left, text right */}
      <section className="ed-section">
        <RevealOnScroll className="ed-alt-row is-reversed">
          <div className="ed-alt-text">
            <p className="story-eyebrow">02 · LICENCES &amp; CREDITS</p>
            <h2 className="ed-row-heading">Open-access images with clear attribution</h2>
            <p className="ed-body">
              All images shown on this site are released under open, free-to-reuse licences
              (such as CC0 Public Domain, Public Domain Mark, CC BY, or CC BY-SA). For faster
              loading, copies are resized into lightweight WebP files without cropping or
              altering the objects. Every object page credits its museum or photographer,
              links to the licence, and links directly to the official source record.
            </p>
            <p className="ed-body ed-creator">
              Made by <strong>Kartik Agrawal</strong>.
            </p>
          </div>
          {rowObjTwo && (
            <div className="ed-alt-media">
              <div className="ed-gold-frame">
                <img
                  src={rowObjTwo.image}
                  alt={rowObjTwo.name}
                  className="ed-frame-img"
                  loading="lazy"
                />
              </div>
            </div>
          )}
        </RevealOnScroll>
      </section>

      {/* Museum sources directory strip */}
      <section className="ed-section ed-sources-section">
        <div className="ed-inner">
          <p className="story-eyebrow">03 · MUSEUM SOURCES</p>
          <h2 className="ed-row-heading">Collections included</h2>
          <div className="ed-sources-list">
            {stats.museums.map(([museum, count]) => (
              <Link
                key={museum}
                to={`/museum/${encodeURIComponent(museum)}`}
                className="ed-source-card"
                onPointerMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  e.currentTarget.style.setProperty('--card-x', `${e.clientX - rect.left}px`);
                  e.currentTarget.style.setProperty('--card-y', `${e.clientY - rect.top}px`);
                }}
              >
                <span className="ed-source-name">{museum}</span>
                <span className="ed-source-right">
                  <span className="ed-source-count">
                    {count} {count === 1 ? 'object' : 'objects'}
                  </span>
                  <span className="ed-source-arrow" aria-hidden="true">→</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
