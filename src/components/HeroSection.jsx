import { useCallback, useEffect, useMemo, useRef } from 'react';
import { getCardImageUrl } from '../utils/formatItem.js';

const TOTAL_ITEMS = 60;
const CARD_SLOTS = 17; // Fixed DOM pool (never recreated during animation)
const SCROLL_TOTAL_CARDS = 18; // Consistent linear card travel across 250vh
const SCROLL_LERP = 0.1; // Light smoothing so scroll feels immediate without lag
const RIPPLE_DURATION_MS = 1800; // Soft purple concentric ring fade duration

function buildPool(items) {
  const valid = (Array.isArray(items) ? items : []).filter(
    (item) => item && (item.localCardImage || item.image)
  );
  const byCountry = new Map();
  for (const item of valid) {
    const key = item.country || 'Unknown';
    if (!byCountry.has(key)) byCountry.set(key, []);
    byCountry.get(key).push(item);
  }
  const buckets = [...byCountry.values()];
  const ordered = [];
  let added = true;
  let round = 0;
  while (added) {
    added = false;
    for (const bucket of buckets) {
      if (round < bucket.length) {
        ordered.push(bucket[round]);
        added = true;
      }
    }
    round += 1;
  }
  return ordered;
}

function wrapMod(value, mod) {
  return ((value % mod) + mod) % mod;
}

function cubicBezier(p0, p1, p2, p3, t) {
  const inv = 1 - t;
  return (
    inv * inv * inv * p0 +
    3 * inv * inv * t * p1 +
    3 * inv * t * t * p2 +
    t * t * t * p3
  );
}

export default function HeroSection({ items, onSelectItem }) {
  const sectionRef = useRef(null);
  const stickyRef = useRef(null);
  const rippleCanvasRef = useRef(null);
  const cardRefs = useRef([]);
  const imgRefs = useRef([]);

  const pool = useMemo(() => buildPool(items), [items]);
  const sequenceLen = Math.min(TOTAL_ITEMS, pool.length);

  const decodedUrlsRef = useRef(new Map());
  const failedIdsRef = useRef(new Set());
  const slotItemRef = useRef(new Array(CARD_SLOTS).fill(null));
  const slotSeqRef = useRef(new Array(CARD_SLOTS).fill(-1));
  const finePointerRef = useRef(false);
  const ripplesRef = useRef([]);

  // Pre-decode images asynchronously before showing them
  useEffect(() => {
    if (sequenceLen === 0) return undefined;
    let cancelled = false;

    const decodeOne = (item) => {
      if (!item || decodedUrlsRef.current.has(item.id) || failedIdsRef.current.has(item.id)) {
        return;
      }
      const primary = getCardImageUrl(item) || item.image;
      const tryUrl = (url, isFallback) => {
        if (cancelled || !url) return;
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
        const onOk = () => {
          if (cancelled) return;
          if (typeof img.decode === 'function') {
            img
              .decode()
              .catch(() => {})
              .finally(() => {
                if (!cancelled) decodedUrlsRef.current.set(item.id, url);
              });
          } else {
            decodedUrlsRef.current.set(item.id, url);
          }
        };
        const onFail = () => {
          if (!isFallback && item.image && item.image !== url) {
            tryUrl(item.image, true);
          } else {
            failedIdsRef.current.add(item.id);
          }
        };
        img.addEventListener('load', onOk, { once: true });
        img.addEventListener('error', onFail, { once: true });
      };
      tryUrl(primary, false);
    };

    for (let i = 0; i < Math.min(28, sequenceLen); i += 1) {
      decodeOne(pool[i]);
    }
    const idleFn = window.requestIdleCallback || ((cb) => setTimeout(cb, 250));
    const cancelIdle = window.cancelIdleCallback || clearTimeout;
    const handle = idleFn(() => {
      for (let i = 28; i < sequenceLen; i += 1) {
        decodeOne(pool[i]);
      }
    });

    return () => {
      cancelled = true;
      cancelIdle(handle);
    };
  }, [pool, sequenceLen]);

  // Spawn concentric expanding ripple strictly inside Section 1
  const spawnRipple = useCallback((clientX, clientY) => {
    const container = stickyRef.current;
    if (!container) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = container.getBoundingClientRect();
    ripplesRef.current.push({
      x: clientX - rect.left,
      y: clientY - rect.top,
      start: performance.now(),
    });
    if (ripplesRef.current.length > 8) {
      ripplesRef.current.shift();
    }
  }, []);

  // Single requestAnimationFrame loop:
  // - Drives scroll-linked cylinder card positions (no timer drift!)
  // - Renders purple-tinted concentric click ripples inside Section 1
  useEffect(() => {
    if (sequenceLen === 0) return undefined;

    const st = {
      targetScrollPos: 0,
      smoothScrollPos: 0,
      isMobile: window.innerWidth < 900,
      reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      vw: window.innerWidth,
      vh: window.innerHeight,
    };
    finePointerRef.current = window.matchMedia('(pointer: fine)').matches && !st.isMobile;

    const resizeRippleCanvas = () => {
      const canvas = rippleCanvasRef.current;
      const box = stickyRef.current;
      if (!canvas || !box) return;
      const rect = box.getBoundingClientRect();
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      const ctx = canvas.getContext('2d');
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onResize = () => {
      st.vw = window.innerWidth;
      st.vh = window.innerHeight;
      st.isMobile = st.vw < 900;
      st.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      finePointerRef.current = window.matchMedia('(pointer: fine)').matches && !st.isMobile;
      resizeRippleCanvas();
    };

    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const prog = Math.min(1, Math.max(0, -rect.top / scrollable));
      st.targetScrollPos = prog * SCROLL_TOTAL_CARDS;
    };

    onResize();
    onScroll();
    st.smoothScrollPos = st.targetScrollPos;
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, { passive: true });

    const pickItemForSeq = (seqIdx) => {
      for (let offset = 0; offset < pool.length; offset += 1) {
        const candidate = pool[wrapMod(seqIdx + offset, pool.length)];
        if (candidate && !failedIdsRef.current.has(candidate.id)) {
          return candidate;
        }
      }
      return pool[0];
    };

    let rafId = 0;

    const tick = (now) => {
      if (!st.reducedMotion) {
        // Direct consistent mapping with light lerp (0.1) — stops promptly when user stops scrolling
        const diff = st.targetScrollPos - st.smoothScrollPos;
        if (Math.abs(diff) < 0.002) {
          st.smoothScrollPos = st.targetScrollPos;
        } else {
          st.smoothScrollPos += diff * SCROLL_LERP;
        }
      }

      const totalPos = st.reducedMotion ? 0 : st.smoothScrollPos;

      // Asymmetrical Bézier curve for X and Y
      const p0x = st.vw * (st.isMobile ? -0.58 : -0.58);
      const p0y = st.vh * (st.isMobile ? -0.34 : -0.38);
      const p1x = st.vw * (st.isMobile ? -0.14 : -0.12);
      const p1y = st.vh * (st.isMobile ? -0.30 : -0.36);
      const p2x = st.vw * (st.isMobile ? 0.24 : 0.28);
      const p2y = st.vh * (st.isMobile ? -0.12 : -0.18);
      const p3x = st.vw * (st.isMobile ? 0.50 : 0.56);
      const p3y = st.vh * (st.isMobile ? 0.34 : 0.48);

      for (let s = 0; s < CARD_SLOTS; s += 1) {
        const el = cardRefs.current[s];
        const imgEl = imgRefs.current[s];
        if (!el || !imgEl) continue;

        const rawSlot = s + totalPos;
        const u = wrapMod(rawSlot, CARD_SLOTS) / CARD_SLOTS;
        const cycle = Math.floor(rawSlot / CARD_SLOTS);
        const seqIdx = wrapMod(s - cycle * CARD_SLOTS, sequenceLen);

        if (slotSeqRef.current[s] !== seqIdx) {
          const item = pickItemForSeq(seqIdx);
          if (item) {
            slotSeqRef.current[s] = seqIdx;
            slotItemRef.current[s] = item;
            const decodedUrl = decodedUrlsRef.current.get(item.id);
            const fallbackUrl = getCardImageUrl(item) || item.image;
            const nextSrc = decodedUrl || fallbackUrl;
            if (imgEl.getAttribute('src') !== nextSrc) {
              imgEl.src = nextSrc;
            }
            imgEl.alt = item.name;
            el.setAttribute('aria-label', `Open ${item.name} from ${item.museum}`);
            el.title = `${item.name} — ${item.museum}`;
          }
        }

        const x = cubicBezier(p0x, p1x, p2x, p3x, u);
        const y = cubicBezier(p0y, p1y, p2y, p3y, u);
        const tzVmin = Math.sin(u * Math.PI) * 18;
        const rzDeg = -50 + u * 180;
        const ryDeg = 65 - u * 40;

        let opacity = 1;
        if (u < 0.08) opacity = u / 0.08;
        else if (u > 0.92) opacity = Math.max(0, (1 - u) / 0.08);

        const zIndex = Math.round(Math.sin(u * Math.PI) * 100) + 10;

        el.style.transform =
          `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${tzVmin.toFixed(2)}vmin) ` +
          `rotateZ(${rzDeg.toFixed(2)}deg) rotateY(${ryDeg.toFixed(2)}deg)`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(zIndex);
      }

      // Draw purple-tinted concentric expanding click ripples inside Section 1
      const canvas = rippleCanvasRef.current;
      const box = stickyRef.current;
      if (canvas && box) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const rect = box.getBoundingClientRect();
          ctx.clearRect(0, 0, rect.width, rect.height);
          const activeRipples = [];

          for (const r of ripplesRef.current) {
            const age = now - r.start;
            if (age < 0 || age > RIPPLE_DURATION_MS) continue;
            activeRipples.push(r);

            const t = age / RIPPLE_DURATION_MS;
            const eased = 1 - Math.pow(1 - t, 2.2);
            const alpha = (1 - t) * (1 - t);

            // 3 soft concentric expanding rings tinted for the espresso hero
            const rings = [
              { maxR: 290, width: 2.6, color: `rgba(237, 232, 223, ${(alpha * 0.48).toFixed(3)})`, delay: 0 },
              { maxR: 235, width: 1.8, color: `rgba(86, 116, 201, ${(alpha * 0.44).toFixed(3)})`, delay: 0.08 },
              { maxR: 180, width: 1.2, color: `rgba(248, 245, 239, ${(alpha * 0.34).toFixed(3)})`, delay: 0.16 },
            ];

            for (const ring of rings) {
              const rt = Math.max(0, Math.min(1, (t - ring.delay) / (1 - ring.delay)));
              if (rt <= 0) continue;
              const radius = (1 - Math.pow(1 - rt, 2.4)) * ring.maxR + 10;
              ctx.beginPath();
              ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
              ctx.strokeStyle = ring.color;
              ctx.lineWidth = ring.width;
              ctx.stroke();
            }

            // Soft radial shimmer at ripple origin
            const glowR = 40 + eased * 130;
            const grad = ctx.createRadialGradient(r.x, r.y, 0, r.x, r.y, glowR);
            grad.addColorStop(0, `rgba(237, 232, 223, ${(alpha * 0.16).toFixed(3)})`);
            grad.addColorStop(0.55, `rgba(86, 116, 201, ${(alpha * 0.08).toFixed(3)})`);
            grad.addColorStop(1, 'rgba(86, 116, 201, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(r.x, r.y, glowR, 0, Math.PI * 2);
            ctx.fill();
          }
          ripplesRef.current = activeRipples;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
    };
  }, [pool, sequenceLen]);

  // Cursor border glow (--mx, --my) without pausing or tilting the card motion
  const handleStagePointerMove = useCallback((event) => {
    if (!finePointerRef.current) return;
    const cx = event.clientX;
    const cy = event.clientY;
    for (let s = 0; s < CARD_SLOTS; s += 1) {
      const card = cardRefs.current[s];
      if (!card) continue;
      const rect = card.getBoundingClientRect();
      const near =
        cx >= rect.left - 80 &&
        cx <= rect.right + 80 &&
        cy >= rect.top - 80 &&
        cy <= rect.bottom + 80;
      if (near) {
        card.style.setProperty('--mx', `${(cx - rect.left).toFixed(1)}px`);
        card.style.setProperty('--my', `${(cy - rect.top).toFixed(1)}px`);
        card.style.setProperty('--glow-o', '1');
      } else {
        card.style.setProperty('--glow-o', '0');
      }
    }
  }, []);

  const handleStagePointerLeave = useCallback(() => {
    for (let s = 0; s < CARD_SLOTS; s += 1) {
      cardRefs.current[s]?.style.setProperty('--glow-o', '0');
    }
  }, []);

  return (
    <section
      id="chapter-hero"
      ref={sectionRef}
      className="moving-fan-section"
      aria-label="Walk through history"
      onPointerMove={handleStagePointerMove}
      onPointerLeave={handleStagePointerLeave}
      onClick={(e) => spawnRipple(e.clientX, e.clientY)}
    >
      <div ref={stickyRef} className="moving-fan-sticky">
        <div className="moving-fan-pivot" aria-label="Historical objects cylinder sweep">
          {Array.from({ length: CARD_SLOTS }, (_, s) => (
            <button
              key={s}
              ref={(el) => {
                cardRefs.current[s] = el;
              }}
              type="button"
              className="moving-fan-card"
              onClick={() => {
                const item = slotItemRef.current[s];
                if (item) onSelectItem(item);
              }}
            >
              <span className="moving-fan-card-inner">
                <img
                  ref={(el) => {
                    imgRefs.current[s] = el;
                  }}
                  src=""
                  alt=""
                  className="moving-fan-img"
                  decoding="async"
                />
              </span>
            </button>
          ))}
        </div>

        {/* Concentric click-ripple canvas strictly inside Section 1 */}
        <canvas ref={rippleCanvasRef} className="hero-ripple-canvas" aria-hidden="true" />

        <div className="moving-fan-scrim" aria-hidden="true" />

        <div className="moving-fan-heading-wrap">
          <h1 className="moving-fan-heading">Walk through history.</h1>
        </div>
      </div>
    </section>
  );
}
