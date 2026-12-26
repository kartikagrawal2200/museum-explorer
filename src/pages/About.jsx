import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { getAllItems } from '../utils/loadItems.js';

export default function About() {
  const stats = useMemo(() => {
    const items = getAllItems();
    const byMuseum = new Map();
    const countries = new Set();

    for (const item of items) {
      byMuseum.set(item.museum, (byMuseum.get(item.museum) || 0) + 1);
      if (item.country && item.country !== 'Not recorded') {
        countries.add(item.country);
      }
    }

    return {
      total: items.length,
      countries: countries.size,
      museums: [...byMuseum.entries()].sort((a, b) => b[1] - a[1]),
    };
  }, []);

  return (
    <main className="page-container">
      <div className="centered-page-wrap">
        <div className="breadcrumb-row">
          <Link to="/" className="back-link">
            ← Back to all objects
          </Link>
        </div>

        <article className="centered-article">
          <section className="profile-header centered-card">
            <span className="card-label">ABOUT</span>
            <h1 className="profile-title">About Museum Explorer</h1>
            <p className="profile-intro">
              Museum Explorer is a free website for discovering historical objects from around
              the world — including sculptures, vessels, jewellery, coins, weapons, armour, and
              textiles. Explore <strong>{stats.total}</strong> objects from{' '}
              <strong>{stats.countries}</strong> countries in one calm, easy-to-browse place.
            </p>
          </section>

          <section className="detail-section centered-card">
            <h2 className="detail-heading">How to use it</h2>
            <p className="detail-description">
              Browse the featured highlights or pick a category tile to jump straight to objects
              you like. Use the search box and filters to look through the entire collection by
              name, country, museum, category, or time period.
            </p>
            <p className="detail-description">
              Click any card to open a quick summary, or open its full page to zoom in on the
              object, read its recorded details, and follow its journey to the museum. Whenever a
              museum record does not include a detail, the site simply shows{' '}
              <strong>&ldquo;Not recorded&rdquo;</strong>.
            </p>
          </section>

          <section className="detail-section centered-card">
            <h2 className="detail-heading">Where the objects come from</h2>
            <p className="detail-description">
              Every object currently shown on Museum Explorer comes directly from two open-access
              museum collections:
            </p>
            <div className="about-sources-grid">
              {stats.museums.map(([museum, count]) => (
                <div key={museum} className="source-card">
                  <h3>
                    <Link
                      to={`/museum/${encodeURIComponent(museum)}`}
                      className="inline-accent-link"
                    >
                      {museum}
                    </Link>
                  </h3>
                  <p>
                    {count} {count === 1 ? 'object' : 'objects'} currently included
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="detail-section centered-card">
            <h2 className="detail-heading">Image licences &amp; credits</h2>
            <p className="detail-description">
              All images shown on this site are released by their museums under the{' '}
              <strong>Creative Commons Zero (CC0 1.0) Public Domain</strong> dedication, meaning
              they are free to view, share, and reuse. Every object page credits its museum and
              links directly to the official museum record.
            </p>
          </section>

          <p className="made-by-note">
            Made by <strong>Kartik Agrawal</strong>.
          </p>
        </article>
      </div>
    </main>
  );
}
