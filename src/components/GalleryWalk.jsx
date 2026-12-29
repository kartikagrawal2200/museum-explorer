import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  getCardImageUrl,
  getLargeImageUrl,
  handleImageFallback,
  parseMetadata,
  shortCategoryLabel,
} from '../utils/formatItem.js';

// 6 curated real records with short titles and clear images
const FEATURED_IDS = [
  'met-552816', // Winged Scarab Amulet
  'met-22020',  // Armor (Gusoku)
  'met-251050', // Bronze horse
  'met-310257', // Warrior Figure
  'met-22251',  // Half Armor
  'met-16818',  // Belt Buckle
];

// 6 x 4 cells = 48 jittered triangular shards
const GRID_COLS = 6;
const GRID_ROWS = 4;

// Non-overlapping readability timing (ms):
// Cracks: 0-240 | Old fall & fade out: 240-720 | New fly in & land: 680-1380
const CRACK_MS = 240;
const FALL_START_MS = 240;
const FALL_END_MS = 720;
const REFORM_START_MS = 680;
const REFORM_END_MS = 1380;

function getShortMaterial(item) {
  const raw =
    (item.material && item.material !== 'Not recorded' && item.material) ||
    parseMetadata(item.history).material ||
    '';
  if (!raw || raw === 'Not recorded') return '';
  return raw.split(/[,;/]/)[0].trim();
}

function getMetaLine(item) {
  const material = getShortMaterial(item);
  return [item.country, material, item.museum]
    .filter((v) => v && v !== 'Not recorded')
    .join(' · ');
}

function buildCrackPaths(originX, originY, width, height) {
  const rays = 12;
  const maxR = Math.hypot(
    Math.max(originX, width - originX),
    Math.max(originY, height - originY)
  );
  const paths = [];

  for (let i = 0; i < rays; i += 1) {
    const baseAngle = (i / rays) * Math.PI * 2 + (Math.random() - 0.5) * 0.24;
    let d = `M ${originX.toFixed(1)} ${originY.toFixed(1)}`;
    const segs = 3;
    for (let s = 1; s <= segs; s += 1) {
      const dist = (s / segs) * maxR * (0.74 + Math.random() * 0.3);
      const jitterA = baseAngle + (Math.random() - 0.5) * 0.16;
      d += ` L ${(originX + Math.cos(jitterA) * dist).toFixed(1)} ${(
        originY +
        Math.sin(jitterA) * dist
      ).toFixed(1)}`;
    }
    paths.push(d);
  }

  const ringRadii = [0.16, 0.34];
  for (const frac of ringRadii) {
    const rBase = Math.min(width, height) * frac;
    let d = '';
    for (let i = 0; i < rays; i += 1) {
      const a = (i / rays) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
      const r = rBase * (0.84 + Math.random() * 0.32);
      const px = originX + Math.cos(a) * r;
      const py = originY + Math.sin(a) * r;
      d += i === 0 ? `M ${px.toFixed(1)} ${py.toFixed(1)}` : ` L ${px.toFixed(1)} ${py.toFixed(1)}`;
    }
    d += ' Z';
    paths.push(d);
  }

  return paths;
}

function buildJitteredTriangles(cols, rows) {
  const grid = [];
  for (let r = 0; r <= rows; r += 1) {
    const rowPts = [];
    for (let c = 0; c <= cols; c += 1) {
      const edgeX = c === 0 || c === cols;
      const edgeY = r === 0 || r === rows;
      const bx = (c / cols) * 100;
      const by = (r / rows) * 100;
      const jx = edgeX ? 0 : (Math.random() - 0.5) * (100 / cols) * 0.42;
      const jy = edgeY ? 0 : (Math.random() - 0.5) * (100 / rows) * 0.42;
      rowPts.push([
        Math.max(0, Math.min(100, bx + jx)),
        Math.max(0, Math.min(100, by + jy)),
      ]);
    }
    grid.push(rowPts);
  }

  const tris = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const tl = grid[r][c];
      const tr = grid[r][c + 1];
      const bl = grid[r + 1][c];
      const br = grid[r + 1][c + 1];
      if ((r + c) % 2 === 0) {
        tris.push([tl, tr, br], [tl, br, bl]);
      } else {
        tris.push([tl, tr, bl], [tr, br, bl]);
      }
    }
  }
  return tris;
}

async function decodeImageUrl(src, fallbackSrc) {
  const tryDecode = (url) =>
    new Promise((resolve) => {
      if (!url) {
        resolve(false);
        return;
      }
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      if (typeof img.decode === 'function') {
        img
          .decode()
          .then(() => resolve(true))
          .catch(() => resolve(Boolean(img.complete && img.naturalWidth > 0)));
      } else if (img.complete && img.naturalWidth > 0) {
        resolve(true);
      } else {
        img.addEventListener('load', () => resolve(true), { once: true });
        img.addEventListener('error', () => resolve(false), { once: true });
      }
    });

  const ok = await tryDecode(src);
  if (!ok && fallbackSrc && fallbackSrc !== src) {
    await tryDecode(fallbackSrc);
  }
}

/**
 * Builds a single static snapshot of the unified Gallery Walk card
 * so every shard shows the exact photo + details together with zero animation.
 */
function buildCardSnapshot(slide, slideIdx, totalSlides) {
  const { category, item } = slide;
  const card = document.createElement('div');
  card.className = 'gw-card gw-snapshot';

  const photo = document.createElement('div');
  photo.className = 'gw-photo';
  const img = document.createElement('img');
  img.className = 'gw-image';
  img.src = getLargeImageUrl(item);
  img.alt = '';
  img.decoding = 'sync';
  photo.appendChild(img);

  const details = document.createElement('div');
  details.className = 'gw-details';

  const eyebrow = document.createElement('span');
  eyebrow.className = 'story-eyebrow gw-eyebrow';
  eyebrow.textContent = `GALLERY WALK · ${String(slideIdx + 1).padStart(2, '0')} / ${String(
    totalSlides
  ).padStart(2, '0')}`;

  const catEl = document.createElement('p');
  catEl.className = 'gw-category';
  catEl.textContent = category.toUpperCase();

  const titleEl = document.createElement('h2');
  titleEl.className = 'gw-title';
  titleEl.textContent = item.name;

  const metaEl = document.createElement('p');
  metaEl.className = 'gw-meta';
  metaEl.textContent = getMetaLine(item);

  const actions = document.createElement('div');
  actions.className = 'gw-actions';
  const b1 = document.createElement('span');
  b1.className = 'story-btn-gold';
  b1.textContent = 'Quick view ↗';
  const b2 = document.createElement('span');
  b2.className = 'story-btn-outline';
  b2.textContent = 'Open full page';
  actions.append(b1, b2);

  const dots = document.createElement('div');
  dots.className = 'gw-progress-dots';
  for (let i = 0; i < totalSlides; i += 1) {
    const dot = document.createElement('span');
    dot.className = i === slideIdx ? 'gw-dot is-active' : 'gw-dot';
    dots.appendChild(dot);
  }

  const hint = document.createElement('p');
  hint.className = 'gw-scroll-hint';
  hint.textContent = 'CLICK TO SHATTER & ADVANCE';

  details.append(eyebrow, catEl, titleEl, metaEl, actions, dots, hint);
  card.append(photo, details);
  return card;
}

export default function GalleryWalk({ items, onSelectItem }) {
  const cardRef = useRef(null);
  const oldFxRef = useRef(null);
  const newFxRef = useRef(null);
  const shatteringRef = useRef(false);
  const timersRef = useRef([]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [crackSvg, setCrackSvg] = useState(null);
  const [hideReal, setHideReal] = useState(false);

  const slides = useMemo(() => {
    const byId = new Map();
    for (const item of items) {
      if (item && item.id && item.image) {
        byId.set(item.id, item);
      }
    }
    const chosen = [];
    for (const id of FEATURED_IDS) {
      const item = byId.get(id);
      if (item) {
        chosen.push({ category: shortCategoryLabel(item.type), item });
      }
    }
    return chosen;
  }, [items]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  // Pre-decode the next slide's image in the background
  useEffect(() => {
    if (slides.length <= 1) return;
    const nextSlide = slides[(activeIndex + 1) % slides.length];
    if (nextSlide?.item) {
      decodeImageUrl(getLargeImageUrl(nextSlide.item), nextSlide.item.image);
    }
  }, [activeIndex, slides]);

  const handleCardClick = useCallback(
    async (e) => {
      if (shatteringRef.current || slides.length <= 1) return;
      if (e.target.closest('a, button')) return;

      const nextIndex = (activeIndex + 1) % slides.length;
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduceMotion) {
        setActiveIndex(nextIndex);
        return;
      }

      const cardEl = cardRef.current;
      const oldFx = oldFxRef.current;
      const newFx = newFxRef.current;
      if (!cardEl || !oldFx || !newFx) return;

      shatteringRef.current = true;

      const currentSlide = slides[activeIndex];
      const nextSlide = slides[nextIndex];

      // 1. Wait until the next image is decoded AND fonts are loaded before building shards
      await Promise.all([
        decodeImageUrl(getLargeImageUrl(nextSlide.item), nextSlide.item.image),
        document.fonts?.ready ?? Promise.resolve(),
      ]);

      const cardRect = cardEl.getBoundingClientRect();
      const clickX = Math.max(0, Math.min(cardRect.width, e.clientX - cardRect.left));
      const clickY = Math.max(0, Math.min(cardRect.height, e.clientY - cardRect.top));

      // 2. Build both shard layers ONCE before moving anything
      const tris = buildJitteredTriangles(GRID_COLS, GRID_ROWS);
      const oldTemplate = buildCardSnapshot(currentSlide, activeIndex, slides.length);
      const newTemplate = buildCardSnapshot(nextSlide, nextIndex, slides.length);

      const oldFrag = document.createDocumentFragment();
      const newFrag = document.createDocumentFragment();
      const oldItems = [];
      const newItems = [];

      for (let i = 0; i < tris.length; i += 1) {
        const tri = tris[i];
        const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3;
        const cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
        const clip = `polygon(${tri
          .map(([px, py]) => `${px.toFixed(1)}% ${py.toFixed(1)}%`)
          .join(', ')})`;

        const oldShard = document.createElement('div');
        oldShard.className = 'gw-shard';
        oldShard.style.clipPath = clip;
        oldShard.appendChild(oldTemplate.cloneNode(true));
        oldFrag.appendChild(oldShard);

        const newShard = document.createElement('div');
        newShard.className = 'gw-shard';
        newShard.style.clipPath = clip;
        newShard.style.opacity = '0';
        newShard.appendChild(newTemplate.cloneNode(true));
        newFrag.appendChild(newShard);

        const fallX = (cx - 50) * 3.1 + (Math.random() - 0.5) * 60;
        const fallY = 120 + Math.random() * 170 + (cy - 30) * 1.5;
        const rot = (Math.random() - 0.5) * 76;
        const stagger = (i % 6) * 10;

        oldItems.push({ el: oldShard, fallX, fallY, rot, stagger });
        newItems.push({ el: newShard, fallX, fallY, rot, stagger });
      }

      oldFx.innerHTML = '';
      newFx.innerHTML = '';
      oldFx.appendChild(oldFrag);
      newFx.appendChild(newFrag);

      // Hide real card immediately so shards sit cleanly on top
      setHideReal(true);

      // 3. Cracks (0–240ms)
      setCrackSvg({
        width: cardRect.width || 1000,
        height: cardRect.height || 460,
        paths: buildCrackPaths(
          clickX,
          clickY,
          cardRect.width || 1000,
          cardRect.height || 460
        ),
      });

      const crackTimer = setTimeout(() => {
        setCrackSvg(null);
      }, CRACK_MS + 30);

      // 4. Old shards fall and fade out BEFORE new shards reach the card
      const oldAnims = oldItems.map(({ el, fallX, fallY, rot, stagger }) =>
        el.animate(
          [
            { transform: 'translate3d(0, 0, 0) rotate(0deg)', opacity: 1 },
            {
              transform: `translate3d(${fallX.toFixed(1)}px, ${fallY.toFixed(
                1
              )}px, 0) rotate(${rot.toFixed(1)}deg)`,
              opacity: 0,
            },
          ],
          {
            delay: FALL_START_MS + stagger,
            duration: FALL_END_MS - FALL_START_MS - stagger,
            easing: 'cubic-bezier(0.55, 0, 0.85, 0.45)',
            fill: 'forwards',
          }
        )
      );

      // Swap the underlying React state ONCE while shards cover the transition
      const swapTimer = setTimeout(() => {
        setActiveIndex(nextIndex);
      }, FALL_END_MS - 60);

      // 5. New shards fly in & form the next card (680–1380ms)
      const newAnims = newItems.map(({ el, fallX, fallY, rot, stagger }) =>
        el.animate(
          [
            {
              transform: `translate3d(${(-fallX * 0.6).toFixed(1)}px, ${(-fallY * 0.55).toFixed(
                1
              )}px, 0) rotate(${(-rot * 0.55).toFixed(1)}deg)`,
              opacity: 0,
            },
            { transform: 'translate3d(0, 0, 0) rotate(0deg)', opacity: 1 },
          ],
          {
            delay: REFORM_START_MS + stagger,
            duration: REFORM_END_MS - REFORM_START_MS - stagger,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'forwards',
          }
        )
      );

      // 6. When the last piece lands, reveal the real card at opacity 1 FIRST,
      //    then clear the shard layers on the next frame (zero flash/blink).
      const finishTimer = setTimeout(() => {
        setHideReal(false);

        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            oldAnims.forEach((a) => a.cancel());
            newAnims.forEach((a) => a.cancel());
            if (oldFxRef.current) oldFxRef.current.innerHTML = '';
            if (newFxRef.current) newFxRef.current.innerHTML = '';
            shatteringRef.current = false;
          });
        });
      }, REFORM_END_MS);

      timersRef.current = [crackTimer, swapTimer, finishTimer];
    },
    [activeIndex, slides]
  );

  if (slides.length === 0) return null;

  const active = slides[activeIndex % slides.length];

  return (
    <section
      id="chapter-gallery-walk"
      className="gallery-walk-section"
      aria-label="Gallery walk through six featured objects"
    >
      <div
        ref={cardRef}
        className="gw-card-host"
        onClick={handleCardClick}
      >
        <div className={`gw-card ${hideReal ? 'is-shattering' : ''}`}>
          {/* Left photo half (no separate inner box) */}
          <div className="gw-photo">
            <img
              src={getLargeImageUrl(active.item)}
              alt={`${active.item.name} (${active.category})`}
              className="gw-image"
              decoding="async"
              onError={(e) => handleImageFallback(e, active.item.image)}
            />
          </div>

          {/* Right details half — NO key remount, NO fade animation */}
          <div className="gw-details">
            <span className="story-eyebrow gw-eyebrow">
              GALLERY WALK · {String(activeIndex + 1).padStart(2, '0')} /{' '}
              {String(slides.length).padStart(2, '0')}
            </span>
            <p className="gw-category">{active.category.toUpperCase()}</p>
            <h2 className="gw-title">{active.item.name}</h2>
            <p className="gw-meta">{getMetaLine(active.item)}</p>

            <div className="gw-actions">
              <button
                type="button"
                className="story-btn-gold"
                onClick={() => onSelectItem(active.item)}
              >
                Quick view ↗
              </button>
              <Link
                to={`/item/${encodeURIComponent(active.item.id)}`}
                className="story-btn-outline"
              >
                Open full page
              </Link>
            </div>

            <div className="gw-progress-dots" aria-hidden="true">
              {slides.map((s, idx) => (
                <span
                  key={s.item.id}
                  className={`gw-dot ${idx === activeIndex ? 'is-active' : ''}`}
                />
              ))}
            </div>
            <p className="gw-scroll-hint">CLICK TO SHATTER &amp; ADVANCE</p>
          </div>
        </div>

        {/* Crack SVG clipped strictly to the single card */}
        {crackSvg && (
          <svg
            className="gw-crack-svg"
            viewBox={`0 0 ${crackSvg.width} ${crackSvg.height}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {crackSvg.paths.map((d, i) => (
              <path
                key={i}
                d={d}
                className="gw-crack-line"
                pathLength="100"
                style={{ animationDelay: `${(i % 4) * 0.015}s` }}
              />
            ))}
          </svg>
        )}

        {/* Pre-built shard FX layers clipped strictly to the single card */}
        <div ref={oldFxRef} className="gw-shard-layer gw-shard-old" aria-hidden="true" />
        <div ref={newFxRef} className="gw-shard-layer gw-shard-new" aria-hidden="true" />
      </div>

      {/* Mobile stacked fallback */}
      <div className="gw-mobile-stack">
        <p className="story-eyebrow">GALLERY WALK · SIX OBJECTS</p>
        {slides.map(({ category, item }, idx) => (
          <article key={item.id} className="gw-mobile-card">
            <div className="gw-mobile-img-wrap">
              <img
                src={getCardImageUrl(item)}
                alt={item.name}
                className="gw-image"
                loading="lazy"
                decoding="async"
                onError={(e) => handleImageFallback(e, item.image)}
              />
            </div>
            <span className="story-eyebrow">
              {String(idx + 1).padStart(2, '0')} · {category.toUpperCase()}
            </span>
            <h3 className="gw-mobile-title">{item.name}</h3>
            <p className="gw-meta">{getMetaLine(item)}</p>
            <div className="gw-actions">
              <button
                type="button"
                className="story-btn-gold"
                onClick={() => onSelectItem(item)}
              >
                Quick view ↗
              </button>
              <Link
                to={`/item/${encodeURIComponent(item.id)}`}
                className="story-btn-outline"
              >
                Open full page
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
