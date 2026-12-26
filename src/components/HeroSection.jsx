import { useEffect, useMemo, useRef, useState } from 'react';
import { getCardImageUrl, handleImageFallback, shortCategoryLabel } from '../utils/formatItem.js';

const FLOAT_SLOTS = [
  { className: 'float-slot-1', depth: 1.15, blur: false, duration: '7.6s', delay: '0s', baseRot: -6 },
  { className: 'float-slot-2', depth: 0.55, blur: false, duration: '8.9s', delay: '-1.8s', baseRot: 5 },
  { className: 'float-slot-3', depth: 1.25, blur: false, duration: '7.2s', delay: '-3.1s', baseRot: 7 },
  { className: 'float-slot-4', depth: 0.6, blur: false, duration: '9.4s', delay: '-0.9s', baseRot: -4 },
  { className: 'float-slot-5', depth: 0.9, blur: false, duration: '8.1s', delay: '-2.4s', baseRot: -5 },
  { className: 'float-slot-6', depth: 0.52, blur: false, duration: '9.0s', delay: '-4.2s', baseRot: 6 },
  { className: 'float-slot-7', depth: 1.18, blur: false, duration: '7.8s', delay: '-1.2s', baseRot: 4 },
  { className: 'float-slot-8', depth: 0.68, blur: false, duration: '8.5s', delay: '-3.6s', baseRot: -7 },
];

const HEADLINE_WORDS = ['Every', 'object', 'has', 'travelled', 'a', 'long', 'way'];

function pickHeroObjects(items) {
  const picked = [];
  const usedCountries = new Set();
  const usedIds = new Set();

  for (const item of items) {
    if (picked.length >= 8) break;
    if (!item.image || usedCountries.has(item.country)) continue;
    picked.push(item);
    usedCountries.add(item.country);
    usedIds.add(item.id);
  }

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
    const isDesktop = window.innerWidth >= 900;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setPointerEnabled(isDesktop && finePointer && !reduceMotion);

    if (!isDesktop || reduceMotion || !heroRef.current) return undefined;

    let ctx;
    let cancelled = false;

    import('gsap').then(({ default: gsap }) => {
      if (cancelled || !heroRef.current) return;
      ctx = gsap.context(() => {
        gsap.from('.hero-word', {
          y: 38,
          opacity: 0,
          duration: 0.8,
          stagger: 0.075,
          delay: 0.12,
          ease: 'power3.out',
        });
        gsap.from(['.hero-eyebrow', '.hero-subtitle', '.hero-cta'], {
          y: 18,
          opacity: 0,
          duration: 0.72,
          stagger: 0.11,
          delay: 0.4,
          ease: 'power2.out',
        });
        gsap.from('.hero-float-enter', {
          opacity: 0,
          duration: 0.9,
          stagger: 0.07,
          delay: 0.2,
          ease: 'power2.out',
          clearProps: 'opacity',
        });
      }, heroRef);
    });

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, []);

  const handlePointerMove = (event) => {
    if (!pointerEnabled || !heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2; // -1..1
    const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2; // -1..1
    const px = ((event.clientX - rect.left) / rect.width) * 100; // 0..100%
    const py = ((event.clientY - rect.top) / rect.height) * 100; // 0..100%

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      if (!heroRef.current) return;
      heroRef.current.style.setProperty('--mx', nx.toFixed(4));
      heroRef.current.style.setProperty('--my', ny.toFixed(4));
      heroRef.current.style.setProperty('--spot-x', `${px.toFixed(1)}%`);
      heroRef.current.style.setProperty('--spot-y', `${py.toFixed(1)}%`);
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
      id="chapter-hero"
      ref={heroRef}
      className="hero-section cinematic-hero"
      aria-label="Welcome to Museum Explorer"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        '--mx': 0,
        '--my': 0,
        '--spot-x': '50%',
        '--spot-y': '42%',
        '--wave-x': '50%',
        '--wave-active': 0,
      }}
    >
      <div className="hero-spotlight-cone" aria-hidden="true" />
      <div className="hero-cursor-spotlight" aria-hidden="true" />
      <div className="hero-ambient-glow" aria-hidden="true" />

      <div className="hero-floating-layer">
        {floatingItems.map((item, idx) => {
          const slot = FLOAT_SLOTS[idx % FLOAT_SLOTS.length];
          return (
            <div
              key={item.id}
              className={`hero-float-enter ${slot.className}`}
            >
              <div
                className={`hero-float-slot ${slot.blur ? 'is-far' : 'is-near'}`}
                style={{
                  '--depth': slot.depth,
                  '--float-duration': slot.duration,
                  '--float-delay': slot.delay,
                  '--base-rot': `${slot.baseRot}deg`,
                }}
              >
                <button
                  type="button"
                  className="hero-float-card cinematic-float-card"
                  onClick={() => onSelectItem(item)}
                  title={`${item.name} (${item.country})`}
                  aria-label={`Inspect ${item.name} from ${item.country}`}
                >
                  <div className="hero-float-img-wrap">
                    <img
                      src={getCardImageUrl(item)}
                      alt={item.name}
                      className="hero-float-img"
                      width="164"
                      height="132"
                      loading={idx < 4 ? 'eager' : 'lazy'}
                      decoding="async"
                      onError={(e) => handleImageFallback(e, item.image)}
                    />
                  </div>
                  <div className="hero-float-caption">
                    <span>{shortCategoryLabel(item.type)}</span>
                    <span className="hero-float-dot" aria-hidden="true">·</span>
                    <span>{item.country}</span>
                  </div>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="hero-content">
        {/* Mobile-only 3 small floating thumbnails ABOVE headline (pure CSS, zero GSAP) */}
        <div className="hero-mobile-floats hero-mobile-floats-top" aria-label="Featured museum objects">
          {floatingItems.slice(0, 3).map((item, idx) => (
            <button
              key={`mob-top-${item.id}`}
              type="button"
              className={`hero-mobile-float hero-mob-delay-${idx}`}
              onClick={() => onSelectItem(item)}
              aria-label={`Inspect ${item.name}`}
            >
              <img
                src={getCardImageUrl(item)}
                alt={item.name}
                width="92"
                height="92"
                loading="eager"
                decoding="async"
                onError={(e) => handleImageFallback(e, item.image)}
              />
            </button>
          ))}
        </div>

        <p className="hero-eyebrow">OPEN-ACCESS WORLD HERITAGE</p>
        <h1 className="hero-headline">
          {HEADLINE_WORDS.map((word, idx) => (
            <span key={`${word}-${idx}`} className="hero-word-wrap">
              <span className="hero-word">{word}</span>
              {idx < HEADLINE_WORDS.length - 1 ? ' ' : ''}
            </span>
          ))}
        </h1>
        <p className="hero-subtitle">
          Explore the sculptures, vessels, coins, weapons, and textiles shaped by cultures around the world.
        </p>
        <button type="button" className="hero-cta hero-cta-shine" onClick={onExploreClick}>
          Begin the gallery walk <span aria-hidden="true">↓</span>
        </button>

        {/* Mobile-only 3 small floating thumbnails BELOW button (pure CSS, zero GSAP) */}
        <div className="hero-mobile-floats hero-mobile-floats-bottom" aria-label="More featured objects">
          {floatingItems.slice(3, 6).map((item, idx) => (
            <button
              key={`mob-bot-${item.id}`}
              type="button"
              className={`hero-mobile-float hero-mob-delay-${idx + 3}`}
              onClick={() => onSelectItem(item)}
              aria-label={`Inspect ${item.name}`}
            >
              <img
                src={getCardImageUrl(item)}
                alt={item.name}
                width="92"
                height="92"
                loading="eager"
                decoding="async"
                onError={(e) => handleImageFallback(e, item.image)}
              />
            </button>
          ))}
        </div>
      </div>

      <div className="hero-waves" aria-hidden="true">
        <div className="wave-cursor-ripple" />
        <svg className="wave-layer wave-layer-back" viewBox="0 0 1440 160" preserveAspectRatio="none">
          <path
            d="M0,70 C180,120 360,20 540,70 C720,120 900,20 1080,70 C1260,120 1350,55 1440,70 L1440,160 L0,160 Z"
            fill="rgba(36, 64, 142, 0.06)"
          />
        </svg>
        <svg className="wave-layer wave-layer-mid" viewBox="0 0 1440 160" preserveAspectRatio="none">
          <path
            d="M0,90 C220,30 420,145 640,85 C860,25 1060,140 1280,85 C1360,65 1410,78 1440,90 L1440,160 L0,160 Z"
            fill="rgba(36, 64, 142, 0.10)"
          />
        </svg>
        <svg className="wave-layer wave-layer-front" viewBox="0 0 1440 160" preserveAspectRatio="none">
          <path
            d="M0,108 C240,148 480,68 720,108 C960,148 1200,68 1440,108 L1440,160 L0,160 Z"
            fill="var(--bg)"
          />
        </svg>
      </div>
    </section>
  );
}
