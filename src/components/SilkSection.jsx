import { useEffect, useRef } from 'react';

/**
 * Interactive Silk Panel:
 * Warm palette gradient with SVG feTurbulence + feDiffuseLighting (mix-blend-mode: multiply).
 * Tracks pointer with lerp (~0.07) and pauses automatically when off screen.
 */
export default function SilkSection() {
  const sectionRef = useRef(null);
  const lightRef = useRef(null);
  const turbRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    let inView = false;
    let rafId = 0;

    const target = { x: 0.5, y: 0.45 };
    const current = { x: 0.5, y: 0.45 };

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              inView = Boolean(entries[0]?.isIntersecting);
            },
            { threshold: 0.05 }
          )
        : null;
    observer?.observe(section);

    const onMove = (e) => {
      const rect = section.getBoundingClientRect();
      target.x = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
      target.y = Math.min(1, Math.max(0, (e.clientY - rect.top) / Math.max(1, rect.height)));
    };
    section.addEventListener('pointermove', onMove, { passive: true });

    const tick = () => {
      if (inView) {
        current.x += (target.x - current.x) * 0.07;
        current.y += (target.y - current.y) * 0.07;

        const rect = section.getBoundingClientRect();
        if (lightRef.current) {
          lightRef.current.setAttribute('x', (current.x * rect.width).toFixed(1));
          lightRef.current.setAttribute('y', (current.y * rect.height).toFixed(1));
        }
        if (turbRef.current) {
          const fx = 0.008 + current.x * 0.006;
          const fy = 0.014 + current.y * 0.008;
          turbRef.current.setAttribute('baseFrequency', `${fx.toFixed(4)} ${fy.toFixed(4)}`);
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
      section.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="silk-section"
      aria-label="Feel the weave"
    >
      <div className="silk-gradient-base" aria-hidden="true" />

      <svg className="silk-svg-filter" aria-hidden="true">
        <defs>
          <filter id="silk-weave-filter" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence
              ref={turbRef}
              type="fractalNoise"
              baseFrequency="0.011 0.018"
              numOctaves="3"
              seed="7"
              result="noise"
            />
            <feDiffuseLighting
              in="noise"
              lightingColor="#EFEBE2"
              surfaceScale="9"
              result="light"
            >
              <fePointLight ref={lightRef} x="640" y="220" z="190" />
            </feDiffuseLighting>
          </filter>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="#5674C9"
          filter="url(#silk-weave-filter)"
        />
      </svg>

      <div className="silk-overlay-copy">
        <p className="silk-eyebrow">TEXTILES &amp; CRAFTSMANSHIP</p>
        <h2 className="silk-heading">Feel the weave.</h2>
      </div>
    </section>
  );
}
