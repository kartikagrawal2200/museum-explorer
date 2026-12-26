import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import JourneyTimeline from '../components/JourneyTimeline.jsx';
import { getAllItems } from '../utils/loadItems.js';
import { parseMetadata, shortCategoryLabel } from '../utils/formatItem.js';

const ZOOM_LEVELS = [1, 1.6, 2.4];

export default function ItemPage() {
  const { id } = useParams();
  const decodedId = id ? decodeURIComponent(id) : '';
  const allItems = useMemo(() => getAllItems(), []);
  const item = useMemo(
    () => allItems.find((entry) => entry.id === decodedId),
    [allItems, decodedId]
  );

  const [zoomIndex, setZoomIndex] = useState(0);
  const zoom = ZOOM_LEVELS[zoomIndex];

  if (!item) {
    return (
      <main className="page-container">
        <div className="step-placeholder">
          <h1>Object not found</h1>
          <p>We could not find a catalogued object with ID “{decodedId}”.</p>
          <Link to="/" className="card-link">
            ← Back to Home
          </Link>
        </div>
      </main>
    );
  }

  const meta = parseMetadata(item.history);
  const label = `${shortCategoryLabel(item.type).toUpperCase()} · ${item.country.toUpperCase()}`;

  const cycleZoom = () => {
    setZoomIndex((i) => (i + 1) % ZOOM_LEVELS.length);
  };

  return (
    <main className="page-container">
      <div className="breadcrumb-row">
        <Link to="/" className="back-link">
          ← Back to all objects
        </Link>
      </div>

      <article className="item-page-layout">
        {/* Large zoomable image panel */}
        <section className="item-image-panel" aria-label="Object image viewer">
          <div className="zoom-toolbar">
            <span className="zoom-hint">
              {zoom === 1 ? 'Click image to zoom' : `Zoom: ${zoom}×`}
            </span>
            <div className="zoom-controls">
              <button
                type="button"
                className="zoom-btn"
                onClick={() => setZoomIndex((i) => Math.max(0, i - 1))}
                disabled={zoomIndex === 0}
                aria-label="Zoom out"
              >
                −
              </button>
              <button
                type="button"
                className="zoom-btn"
                onClick={() => setZoomIndex((i) => Math.min(ZOOM_LEVELS.length - 1, i + 1))}
                disabled={zoomIndex === ZOOM_LEVELS.length - 1}
                aria-label="Zoom in"
              >
                +
              </button>
              <button
                type="button"
                className="zoom-btn"
                onClick={() => setZoomIndex(0)}
                disabled={zoomIndex === 0}
              >
                Reset
              </button>
            </div>
          </div>

          <div className={`zoom-viewport ${zoom > 1 ? 'is-zoomed' : ''}`}>
            <img
              src={item.image}
              alt={item.name}
              className="zoom-image"
              style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
              onClick={cycleZoom}
            />
          </div>
        </section>

        {/* Details column */}
        <section className="item-details-panel">
          <div className="card-meta">
            <span className="card-label">{label}</span>
            <span className="card-period">{item.period}</span>
          </div>

          <h1 className="item-page-title">{item.name}</h1>

          {!meta.isStructuredMetadata && meta.description !== 'Not recorded' && (
            <div className="detail-section">
              <h2 className="detail-heading">About this object</h2>
              <p className="detail-description">{meta.description}</p>
            </div>
          )}

          <div className="detail-section">
            <h2 className="detail-heading">Object details</h2>
            <dl className="detail-facts-grid">
              <div>
                <dt>Category</dt>
                <dd>{item.type}</dd>
              </div>
              <div>
                <dt>Original type</dt>
                <dd>{item.originalType}</dd>
              </div>
              <div>
                <dt>Country / Origin</dt>
                <dd>
                  <Link
                    to={`/country/${encodeURIComponent(item.country)}`}
                    className="inline-accent-link"
                  >
                    {item.country}
                  </Link>
                </dd>
              </div>
              <div>
                <dt>Period</dt>
                <dd>{item.period}</dd>
              </div>
              <div>
                <dt>Material</dt>
                <dd>{meta.material}</dd>
              </div>
              <div>
                <dt>Dimensions</dt>
                <dd>{meta.dimensions}</dd>
              </div>
              <div>
                <dt>Find spot</dt>
                <dd>{item.findSpot}</dd>
              </div>
              <div>
                <dt>How found</dt>
                <dd>{item.howFound}</dd>
              </div>
              <div>
                <dt>Museum</dt>
                <dd>
                  <Link
                    to={`/museum/${encodeURIComponent(item.museum)}`}
                    className="inline-accent-link"
                  >
                    {item.museum}
                  </Link>
                </dd>
              </div>
              <div>
                <dt>Museum country</dt>
                <dd>{item.museumCountry}</dd>
              </div>
              {meta.department !== 'Not recorded' && (
                <div>
                  <dt>Department</dt>
                  <dd>{meta.department}</dd>
                </div>
              )}
              {meta.maker !== 'Not recorded' && (
                <div>
                  <dt>Maker / Artist</dt>
                  <dd>{meta.maker}</dd>
                </div>
              )}
              {meta.dynasty !== 'Not recorded' && (
                <div>
                  <dt>Dynasty</dt>
                  <dd>{meta.dynasty}</dd>
                </div>
              )}
              {meta.reign !== 'Not recorded' && (
                <div>
                  <dt>Reign</dt>
                  <dd>{meta.reign}</dd>
                </div>
              )}
            </dl>
          </div>

          <div className="detail-section">
            <h2 className="detail-heading">Journey timeline</h2>
            <JourneyTimeline journey={item.journey} />
          </div>

          <div className="detail-section credits-box">
            <h2 className="detail-heading">Credits &amp; source</h2>
            <dl className="credits-list">
              <div>
                <dt>Image credit</dt>
                <dd>{item.imageCredit}</dd>
              </div>
              <div>
                <dt>Licence</dt>
                <dd>{item.licence}</dd>
              </div>
            </dl>
            {item.sourceUrl && (
              <a
                href={item.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="modal-open-link"
              >
                View official museum record <span aria-hidden="true">↗</span>
              </a>
            )}
          </div>
        </section>
      </article>
    </main>
  );
}
