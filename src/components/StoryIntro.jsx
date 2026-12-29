import { useEffect, useMemo, useRef } from 'react';
import GlassShatterReveal from './GlassShatterReveal.jsx';

export default function StoryIntro({ items }) {
  const sectionRef = useRef(null);

  const stats = useMemo(() => {
    const countries = new Set();
    const museums = new Set();
    const categories = new Set();

    for (const item of items) {
      if (item.country && item.country !== 'Not recorded') countries.add(item.country);
      if (item.museum && item.museum !== 'Not recorded') museums.add(item.museum);
      if (item.type && item.type !== 'Not recorded') categories.add(item.type);
    }

    return [
      { value: items.length, label: 'Verified Objects' },
      { value: countries.size, label: 'Origin Countries' },
      { value: museums.size, label: 'Museums Worldwide' },
      { value: categories.size, label: 'Object Categories' },
    ];
  }, [items]);

  useEffect(() => {
    if (!sectionRef.current || window.innerWidth < 900) return undefined;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return undefined;

    let ctx;
    let cancelled = false;

    Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(
      ([{ default: gsap }, { ScrollTrigger }]) => {
        if (cancelled || !sectionRef.current) return;
        gsap.registerPlugin(ScrollTrigger);
        ctx = gsap.context(() => {
          const counters = gsap.utils.toArray('.story-stat-num', sectionRef.current);
          counters.forEach((el) => {
            const target = parseInt(el.dataset.target || '0', 10);
            const obj = { val: 0 };
            gsap.to(obj, {
              val: target,
              duration: 1.35,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: el,
                start: 'top 86%',
                once: true,
              },
              onUpdate: () => {
                el.textContent = String(Math.round(obj.val));
              },
            });
          });
        }, sectionRef);
      }
    );

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [stats]);

  return (
    <section
      id="chapter-intro"
      ref={sectionRef}
      className="story-chapter story-intro cinematic-intro-band"
      aria-labelledby="intro-heading"
    >
      <div className="story-inner">
        <GlassShatterReveal>
          <p className="story-eyebrow">CHAPTER 02 · THE COLLECTION</p>
          <h2 id="intro-heading" className="story-display-heading">
            Quiet objects that carry centuries across borders
          </h2>
          <p className="story-lead">
            Every entry in Museum Explorer is gathered directly from open-access museum
            records and heritage archives. When a date, find spot, or description is missing
            from the source, it stays honestly marked as <em>&ldquo;Not recorded.&rdquo;</em>
          </p>
        </GlassShatterReveal>

        <div className="story-stats-grid" role="list" aria-label="Collection statistics">
          {stats.map((stat) => (
            <div key={stat.label} className="story-stat" role="listitem">
              <span className="story-stat-num" data-target={stat.value}>
                {stat.value}
              </span>
              <span className="story-stat-label">{stat.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
