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
      <div className="breadcrumb-row">
        <Link to="/" className="back-link">
          ← Back to all objects
        </Link>
      </div>

      <article className="about-layout">
        <section className="profile-header">
          <span className="card-label">ABOUT MUSEUM EXPLORER</span>
          <h1 className="profile-title">Data Sources &amp; Licences</h1>
          <p className="profile-intro">
            Museum Explorer brings together <strong>{stats.total}</strong> historical objects from{' '}
            <strong>{stats.countries}</strong> countries using official open-access museum APIs. No
            historical facts are invented — any field not supplied by the museum source is shown
            as <strong>&ldquo;Not recorded&rdquo;</strong>.
          </p>
        </section>

        <section className="detail-section">
          <h2 className="detail-heading">Active collections in this build</h2>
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
                  {count} verified open-access {count === 1 ? 'object' : 'objects'} · Licence:{' '}
                  <strong>CC0 1.0 (Public Domain)</strong>
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="detail-section">
          <h2 className="detail-heading">Official APIs &amp; reusable data</h2>
          <ul className="about-list">
            <li>
              <strong>The Metropolitan Museum of Art Collection API</strong> — CC0 1.0 Public Domain
              images and metadata. Fetched via their current <code>v1.1/search</code> endpoint.{' '}
              <a
                href="https://metmuseum.github.io/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-accent-link"
              >
                API docs ↗
              </a>
            </li>
            <li>
              <strong>Cleveland Museum of Art Open Access API</strong> — CC0 1.0 Public Domain
              records with full provenance timelines and descriptions.{' '}
              <a
                href="https://openaccess-api.clevelandart.org/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-accent-link"
              >
                API docs ↗
              </a>
            </li>
            <li>
              <strong>Art Institute of Chicago API</strong> — Fetch script included in{' '}
              <code>scripts/fetch-aic.mjs</code>. Their metadata API responds normally, while their
              IIIF image host currently blocks automated HTTP checks (403), so no AIC images are
              bundled until direct verification is allowed.{' '}
              <a
                href="https://api.artic.edu/docs/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-accent-link"
              >
                API docs ↗
              </a>
            </li>
            <li>
              <strong>Europeana Search API v2 (optional)</strong> — Script ready in{' '}
              <code>scripts/fetch-europeana.mjs</code> for European museums. Your free API key
              stays in a local <code>.env</code> file (git-ignored) and is never sent to Git or
              embedded in the website bundle.{' '}
              <a
                href="https://pro.europeana.eu/page/get-api"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-accent-link"
              >
                Get free key ↗
              </a>
            </li>
            <li>
              <strong>Manual entries (Indian &amp; non-API museums)</strong> — Stored in{' '}
              <code>src/data/manual-items.json</code> so objects can be added responsibly with
              verified credits and licences, without scraping websites without permission.
            </li>
          </ul>
        </section>
      </article>
    </main>
  );
}
