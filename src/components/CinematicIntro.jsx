import { useEffect, useRef, useState } from 'react';

const INTRO_KEY = 'museum-explorer-intro-shown';

/**
 * Brief (< 1.7s) cinematic opening curtain:
 * a gold line draws outward, the title fades up, and the curtain lifts.
 * Skipped automatically under prefers-reduced-motion or after first play per session.
 */
export default function CinematicIntro() {
  const [visible, setVisible] = useState(() => {
    try {
      if (window.innerWidth < 900) return false;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
      return !sessionStorage.getItem(INTRO_KEY);
    } catch {
      return false;
    }
  });

  const overlayRef = useRef(null);
  const lineRef = useRef(null);
  const titleRef = useRef(null);
  const subRef = useRef(null);

  useEffect(() => {
    if (!visible || !overlayRef.current) return undefined;

    try {
      sessionStorage.setItem(INTRO_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }

    let ctx;
    let cancelled = false;

    import('gsap').then(({ default: gsap }) => {
      if (cancelled || !overlayRef.current) return;
      ctx = gsap.context(() => {
        const tl = gsap.timeline({
          onComplete: () => setVisible(false),
        });

        tl.fromTo(
          lineRef.current,
          { scaleX: 0, opacity: 0.4 },
          { scaleX: 1, opacity: 1, duration: 0.55, ease: 'power3.inOut' }
        )
          .fromTo(
            titleRef.current,
            { y: 18, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.42, ease: 'power2.out' },
            '-=0.18'
          )
          .fromTo(
            subRef.current,
            { opacity: 0 },
            { opacity: 0.72, duration: 0.25, ease: 'power1.out' },
            '-=0.22'
          )
          .to(overlayRef.current, {
            yPercent: -100,
            duration: 0.58,
            ease: 'power3.inOut',
            delay: 0.16,
          });
      }, overlayRef);
    });

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div ref={overlayRef} className="cinematic-intro" aria-hidden="true">
      <div className="cinematic-intro-inner">
        <span ref={titleRef} className="cinematic-intro-title notranslate">
          Museum Explorer
        </span>
        <div ref={lineRef} className="cinematic-intro-line" />
        <span ref={subRef} className="cinematic-intro-sub">
          Open-Access World Heritage
        </span>
      </div>
    </div>
  );
}
