import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import JourneyTimeline from '../components/JourneyTimeline.jsx';
import Footer from '../components/Footer.jsx';
import { getAllItems } from '../utils/loadItems.js';
import {
  formatKeptIn,
  getLargeImageUrl,
  getLicenceUrl,
  handleImageFallback,
  parseMetadata,
  shortCategoryLabel,
} from '../utils/formatItem.js';

const ZOOM_LEVELS = [1, 1.6, 2.4];

function isOfficialMuseumUrl(url) {
  if (!url) return false;
  return /metmuseum\.org|clevelandart\.org|artic\.edu/i.test(url);
}

export default function ItemPage() {
  const { id } = useParams();
  const decodedId = id ? decodeURIComponent(id) : '';
  const allItems = useMemo(() => getAllItems(), []);
  const item = useMemo(
    () => allItems.find((entry) => entry.id === decodedId),
    [allItems, decodedId]
  );

  const [zoomIndex, setZoomIndex] = useState(0);
  const rightPaneRef = useRef(null);
  const zoom = ZOOM_LEVELS[zoomIndex];

  // Lock window scroll on desktop so only the right column scrolls
  useEffect(() => {
    const syncBodyScroll = () => {
      if (window.innerWidth > 960) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
    };
    syncBodyScroll();
    window.addEventListener('resize', syncBodyScroll);
    return () => {
      window.removeEventListener('resize', syncBodyScroll);
      document.body.style.overflow = '';
    };
  }, []);

  // Reset right pane scroll when switching objects
  useEffect(() => {
    if (rightPaneRef.current) rightPaneRef.current.scrollTop = 0;
    setZoomIndex(0);
  }, [decodedId]);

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
        <Footer />
      </main>
    );
  }

  const meta = parseMetadata(item.history);
  const label = `${shortCategoryLabel(item.type).toUpperCase()} · ${item.country.toUpperCase()}`;

  const cycleZoom = () => {
    setZoomIndex((i) => (i + 1) % ZOOM_LEVELS.length);
  };

  // Forward wheel scroll anywhere on the page to the right column
  // (except when panning inside a zoomed image).
  const handleShellWheel = (event) => {
    if (window.innerWidth <= 960) return;
    const rightPane = rightPaneRef.current;
    if (!rightPane) return;

    // Allow natural scrolling inside the right column itself
    if (rightPane.contains(event.target)) return;

    // Allow natural panning inside a zoomed image viewport
    const inZoomViewport = Boolean(event.target.closest?.('.zoom-viewport'));
    if (inZoomViewport && zoom > 1) return;

    event.preventDefault();
    rightPane.scrollTop += event.deltaY;
  };

  return (
    <main className="item-shell" onWheel={handleShellWheel}>
      {/* Left column: completely still on desktop */}
      <section className="item-left-pane" aria-label="Object image viewer">
        <div className="item-left-top">
          <Link to="/" className="back-link">
            ← Back to all objects
          </Link>

          <div className="zoom-controls">
            <span className="zoom-hint">
              {zoom === 1 ? 'Click image to zoom' : `Zoom: ${zoom}×`}
            </span>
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
            src={getLargeImageUrl(item)}
            alt={item.name}
            className="zoom-image"
            decoding="async"
            style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
            onClick={cycleZoom}
            onError={(e) => handleImageFallback(e, item.image)}
          />
        </div>
      </section>

      {/* Right column: independently scrollable details + footer */}
      <div className="item-right-pane" ref={rightPaneRef}>
        <article className="item-details-panel">
          <div className="card-meta">
            <span className="card-label">{label}</span>
            <span className="card-period">{item.period}</span>
          </div>

          <h1 className="item-page-title">{item.name}</h1>

          <div className="detail-origin-banner">
            <p>
              <strong>Made in:</strong> {item.country}
            </p>
            <p>
              <strong>Now kept in:</strong> {formatKeptIn(item)}
            </p>
          </div>

          {item.isMachineTranslated && (
            <span className="translated-badge">Machine translated</span>
          )}

          {!meta.isStructuredMetadata && meta.description !== 'Not recorded' && (
            <div className="detail-section">
              <h2 className="detail-heading">About this object</h2>
              <p className="detail-description">{meta.description}</p>
              {item.aboutSource && item.aboutSourceUrl && (
                <p className="about-attribution">
                  Source:{' '}
                  <a
                    href={item.aboutSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-accent-link"
                  >
                    {item.aboutSource} ↗
                  </a>
                  {item.aboutLicence && item.aboutLicenceUrl && (
                    <>
                      {' · '}
                      <a
                        href={item.aboutLicenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-accent-link"
                      >
                        {item.aboutLicence} ↗
                      </a>
                    </>
                  )}
                </p>
              )}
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
                  {item.country && item.country !== 'Not recorded' ? (
                    <Link
                      to={`/country/${encodeURIComponent(item.country)}`}
                      className="inline-accent-link"
                    >
                      {item.country}
                    </Link>
                  ) : (
                    'Not recorded'
                  )}
                </dd>
              </div>
              <div>
                <dt>Period</dt>
                <dd>{item.period}</dd>
              </div>
              <div>
                <dt>Material</dt>
                <dd>
                  {item.material && item.material !== 'Not recorded'
                    ? item.material
                    : meta.material}
                </dd>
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
            <h2 className="detail-heading">How it reached the museum</h2>
            <JourneyTimeline journey={item.journey} />
            {item.sourceUrl && (
              <p className="about-attribution">
                Source:{' '}
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-accent-link"
                >
                  {isOfficialMuseumUrl(item.sourceUrl)
                    ? 'Official museum record'
                    : 'Source record'}{' '}
                  ↗
                </a>
              </p>
            )}
          </div>

          {(item.originalName || item.originalHistory || item.originalTypeRaw) && (
            <div className="detail-section original-record-box notranslate">
              <h2 className="detail-heading">Original record</h2>
              <dl className="original-record-list">
                {item.originalName && (
                  <div>
                    <dt>Original title</dt>
                    <dd>{item.originalName}</dd>
                  </div>
                )}
                {item.originalTypeRaw && (
                  <div>
                    <dt>Original type</dt>
                    <dd>{item.originalTypeRaw}</dd>
                  </div>
                )}
                {item.originalHistory && (
                  <div>
                    <dt>Original description</dt>
                    <dd>{item.originalHistory}</dd>
                  </div>
                )}
              </dl>
            </div>
          )}

          <div className="detail-section credits-box">
            <h2 className="detail-heading">Credits &amp; source</h2>
            <dl className="credits-list">
              <div>
                <dt>Image credit</dt>
                <dd className="notranslate">{item.imageCredit}</dd>
              </div>
              <div>
                <dt>Licence</dt>
                <dd className="notranslate">
                  {item.licenceUrl || getLicenceUrl(item.licence) ? (
                    <a
                      href={item.licenceUrl || getLicenceUrl(item.licence)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-accent-link"
                    >
                      {item.licence} ↗
                    </a>
                  ) : (
                    item.licence
                  )}
                </dd>
              </div>
            </dl>
            {item.relatedLinks && item.relatedLinks.length > 0 && (
              <div className="related-links-box">
                <span className="related-links-heading">Related reading</span>
                <ul className="related-links-list">
                  {item.relatedLinks.map((link) => (
                    <li key={link.url}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-accent-link"
                      >
                        {link.label} ↗
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {item.sourceUrl && (
              <a
                href={item.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="modal-open-link"
              >
                {isOfficialMuseumUrl(item.sourceUrl)
                  ? 'View official museum record'
                  : 'View source record'}{' '}
                <span aria-hidden="true">↗</span>
              </a>
            )}
          </div>
        </article>

        <Footer />
      </div>
    </main>
  );
}
