import { useMemo } from 'react';
import { RevealOnScroll } from './RevealOnScroll.jsx';
import GlassShatterReveal from './GlassShatterReveal.jsx';
import { getCardImageUrl, getPeriodBucket, handleImageFallback, shortCategoryLabel } from '../utils/formatItem.js';

const ERAS = [
  { key: 'BCE (Ancient)', label: 'Ancient Era · BCE' },
  { key: '1st – 10th century CE', label: '1st – 10th Century CE' },
  { key: '11th – 15th century CE', label: '11th – 15th Century CE' },
  { key: '16th – 18th century CE', label: '16th – 18th Century CE' },
  { key: '19th century & later', label: '19th Century & Later' },
];

export default function StoryTimeline({ items, onSelectItem }) {
  const eraEntries = useMemo(() => {
    const grouped = new Map();
    for (const era of ERAS) grouped.set(era.key, []);

    for (const item of items) {
      const bucket = getPeriodBucket(item.period);
      if (grouped.has(bucket)) {
        grouped.get(bucket).push(item);
      }
    }

    return ERAS.map((era) => {
      const list = grouped.get(era.key) || [];
      const sample = list.find((i) => i.image) || list[0] || null;
      return {
        ...era,
        count: list.length,
        sample,
      };
    }).filter((entry) => entry.count > 0 && entry.sample);
  }, [items]);

  return (
    <section
      id="chapter-timeline"
      className="story-chapter story-timeline-section"
      aria-labelledby="timeline-heading"
    >
      <div className="story-inner">
        <GlassShatterReveal>
          <p className="story-eyebrow">CHAPTER 03 · JOURNEY THROUGH TIME</p>
          <h2 id="timeline-heading" className="story-display-heading">
            From ancient bronze to the modern age
          </h2>
          <p className="story-lead">
            Follow the recorded dates across the collection — ordered from the earliest
            surviving pieces to objects crafted in recent centuries.
          </p>
        </GlassShatterReveal>

        <ol className="story-timeline">
          {eraEntries.map((era, index) => {
            const { sample } = era;
            return (
              <li
                key={era.key}
                className={`story-timeline-row ${index % 2 === 1 ? 'is-reversed' : ''}`}
              >
                <span className="story-timeline-node" aria-hidden="true" />
                <RevealOnScroll className="story-timeline-card-wrap">
                  <button
                    type="button"
                    className="story-timeline-card"
                    onClick={() => onSelectItem(sample)}
                    aria-label={`Inspect ${sample.name} from ${era.label}`}
                  >
                    <div className="story-timeline-img-wrap">
                      <img
                        src={getCardImageUrl(sample)}
                        alt={sample.name}
                        className="story-timeline-img"
                        width="150"
                        height="140"
                        loading="lazy"
                        decoding="async"
                        onError={(e) => handleImageFallback(e, sample.image)}
                      />
                    </div>
                    <div className="story-timeline-body">
                      <span className="story-era-tag">{era.label}</span>
                      <span className="story-era-count">
                        {era.count} {era.count === 1 ? 'recorded object' : 'recorded objects'}
                      </span>
                      <h3 className="story-timeline-title">{sample.name}</h3>
                      <p className="story-timeline-meta">
                        {shortCategoryLabel(sample.type)} · {sample.country} · {sample.period}
                      </p>
                      <span className="story-link-gold">Inspect this piece ↗</span>
                    </div>
                  </button>
                </RevealOnScroll>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
