import { useEffect, useMemo, useRef, useState } from 'react';
import { shortCategoryLabel } from '../utils/formatItem.js';

/**
 * Fixed floating positions & depth layers around the central hero text.
 * Chosen so none of the cards overlap the headline or button on desktop,
 * and stay airy and readable on laptops.
 */
const FLOAT_SLOTS = [
  { className: 'float-slot-1', depth: 0.9, duration: '7.5s', delay: '0s', baseRot: -6 },
  { className: 'float-slot-2', depth: 0.55, duration: '8.8s', delay: '-1.8s', baseRot: 5 },
  { className: 'float-slot-3', depth: 1.05, duration: '7.0s', delay: '-3.1s', baseRot: 7 },
  { className: 'float-slot-4', depth: 0.65, duration: '9.4s', delay: '-0.9s', baseRot: -4 },
  { className: 'float-slot-5', depth: 0.85, duration: '8.1s', delay: '-2.4s', baseRot: -5 },
  { className: 'float-slot-6', depth: 0.5, duration: '9.0s', delay: '-4.2s', baseRot: 6 },
  { className: 'float-slot-7', depth: 0.95, duration: '7.8s', delay: '-1.2s', baseRot: 4 },
  { className: 'float-slot-8', depth: 0.7, duration: '8.5s', delay: '-3.6s', baseRot: -7 },
];

/**
 * Picks 8 diverse real objects from the dataset (trying to spread across
 * different countries and categories so the hero feels truly global).
 */
function pickHeroObjects(items) {
  const picked = [];
  const usedCountries = new Set();
  const usedIds = new Set();

  // First pass: one object per country
  for (const item of items) {
    if (picked.length >= 8) break;
    if (!item.image || usedCountries.has(item.country)) continue;
    picked.push(item);
    usedCountries.add(item.country);
    usedIds.add(item.id);
  }

  // Fallback pass if dataset has fewer than 8 countries
  for (const item of items) {
    if (picked.length >= 8) break;
    if (!item.image || usedIds.has(item.id)) continue;
    picked.push(item);
    usedIds.add(item.id);
  }

  return picked;
}

export default function HeroSection({ items, onSelectItem, onExploreClick }) {
  const heroRef = useRef(null);
  const rafRef = useRef(null);
  const [pointerEnabled, setPointerEnabled] = useState(false);

  const floatingItems = useMemo(() => pickHeroObjects(items), [items]);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setPointerEnabled(finePointer && !reduceMotion);
  }, []);

  const handlePointerMove = (event) => {
    if (!pointerEnabled || !heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2; // -1..1
    const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2; // -1..1
    const px = ((event.clientX - rect.left) / rect.width) * 100; // 0..100%

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      if (!heroRef.current) return;
      heroRef.current.style.setProperty('--mx', nx.toFixed(4));
      heroRef.current.style.setProperty('--my', ny.toFixed(4));
      heroRef.current.style.setProperty('--wave-x', `${px.toFixed(1)}%`);
      heroRef.current.style.setProperty('--wave-active', '1');
    });
  };

  const handlePointerLeave = () => {
    if (!heroRef.current) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      if (!heroRef.current) return;
      heroRef.current.style.setProperty('--mx', '0');
      heroRef.current.style.setProperty('--my', '0');
      heroRef.current.style.setProperty('--wave-active', '0');
    });
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <section
      ref={heroRef}
      className="hero-section"
      aria-label="Welcome to Museum Explorer"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        '--mx': 0,
        '--my': 0,
        '--wave-x': '50%',
        '--wave-active': 0,
      }}
    >
      {/* Ambient subtle glow backdrop */}
      <div className="hero-ambient-glow" aria-hidden="true" />

      {/* 8 real museum objects floating at different 3D depths */}
      <div className="hero-floating-layer" aria-hidden="false">
        {floatingItems.map((item, idx) => {
          const slot = FLOAT_SLOTS[idx % FLOAT_SLOTS.length];
          return (
            <div
              key={item.id}
              className={`hero-float-slot ${slot.className}`}
              style={{
                '--depth': slot.depth,
                '--float-duration': slot.duration,
                '--float-delay': slot.delay,
                '--base-rot': `${slot.baseRot}deg`,
              }}
            >
              <button
                type="button"
                className="hero-float-card"
                onClick={() => onSelectItem(item)}
                title={`${item.name} (${item.country})`}
                aria-label={`Inspect ${item.name} from ${item.country}`}
              >
                <div className="hero-float-img-wrap">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="hero-float-img"
                    loading="eager"
                  />
                </div>
                <div className="hero-float-caption">
                  <span>{shortCategoryLabel(item.type)}</span>
                  <span className="hero-float-dot" aria-hidden="true">·</span>
                  <span>{item.country}</span>
                </div>
              </button>
            </div>
          );
        })}
      </div>

      {/* Central headline & CTA */}
      <div className="hero-content">
        <p className="hero-eyebrow">OPEN-ACCESS WORLD HERITAGE</p>
        <h1 className="hero-headline">
          Every object has travelled a long way
        </h1>
        <p className="hero-subtitle">
          Explore the sculptures, vessels, coins, weapons, and textiles shaped by cultures around the world.
        </p>
        <button
          type="button"
          className="hero-cta"
          onClick={onExploreClick}
        >
          Explore the collection <span aria-hidden="true">↓</span>
        </button>
      </div>

      {/* Slow ocean wave at bottom with soft cursor ripple highlight */}
      <div className="hero-waves" aria-hidden="true">
        <div className="wave-cursor-ripple" />

        <svg
          className="wave-layer wave-layer-back"
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
        >
          <path
            d="M0,70 C180,120 360,20 540,70 C720,120 900,20 1080,70 C1260,120 1350,55 1440,70 L1440,160 L0,160 Z"
            fill="rgba(79, 163, 155, 0.16)"
          />
        </svg>

        <svg
          className="wave-layer wave-layer-mid"
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
        >
          <path
            d="M0,90 C220,30 420,145 640,85 C860,25 1060,140 1280,85 C1360,65 1410,78 1440,90 L1440,160 L0,160 Z"
            fill="rgba(92, 106, 196, 0.15)"
          />
        </svg>

        <svg
          className="wave-layer wave-layer-front"
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
        >
          <path
            d="M0,108 C240,148 480,68 720,108 C960,148 1200,68 1440,108 L1440,160 L0,160 Z"
            fill="#201e1a"
          />
        </svg>
      </div>
    </section>
  );
}
