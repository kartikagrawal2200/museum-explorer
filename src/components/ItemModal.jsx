import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

import {
  getCardImageUrl,
  getLicenceUrl,
  handleImageFallback,
  shortCategoryLabel,
} from '../utils/formatItem.js';

export default function ItemModal({ item, onClose }) {
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!item) return undefined;

    const previousActive = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Focus close button for keyboard accessibility
    closeBtnRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousActive && typeof previousActive.focus === 'function') {
        previousActive.focus();
      }
    };
  }, [item, onClose]);

  if (!item) return null;

  const label = `${shortCategoryLabel(item.type).toUpperCase()} · ${item.country.toUpperCase()}`;

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-square"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-object-title"
      >
        <button
          ref={closeBtnRef}
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label="Close popup"
        >
          ×
        </button>

        <div className="modal-image-wrap">
          <img
            src={getCardImageUrl(item)}
            alt={item.name}
            className="modal-image"
            decoding="async"
            onError={(e) => handleImageFallback(e, item.image)}
          />
        </div>

        <div className="modal-body">
          <div className="card-meta">
            <span className="card-label" title={label}>
              {label}
            </span>
            <span className="card-period" title={item.period}>
              {item.period}
            </span>
          </div>

          <h2 id="modal-object-title" className="modal-title">
            {item.name}
          </h2>

          <dl className="modal-facts">
            <div>
              <dt>Museum</dt>
              <dd>{item.museum}</dd>
            </div>
            <div>
              <dt>Origin</dt>
              <dd>{item.country}</dd>
            </div>
            <div>
              <dt>Find spot</dt>
              <dd>{item.findSpot}</dd>
            </div>
            <div>
              <dt>Credit</dt>
              <dd className="notranslate" title={item.imageCredit}>{item.imageCredit}</dd>
            </div>
            <div>
              <dt>Licence</dt>
              <dd className="notranslate">
                {(item.licenceUrl || getLicenceUrl(item.licence)) ? (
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

          <div className="modal-actions">
            <Link
              to={`/item/${encodeURIComponent(item.id)}`}
              className="modal-open-link"
              onClick={onClose}
            >
              Open full page <span className="plain-arrow" aria-hidden="true">{'\u2197\uFE0E'}</span>
            </Link>
            {item.sourceUrl && (
              <a
                href={item.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="modal-source-btn"
              >
                Source <span className="plain-arrow" aria-hidden="true">{'\u2197\uFE0E'}</span>
              </a>
            )}
            <button type="button" className="modal-cancel-btn" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
