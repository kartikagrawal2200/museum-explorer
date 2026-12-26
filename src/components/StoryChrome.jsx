import { useEffect, useState } from 'react';

const CHAPTERS = [
  { id: 'chapter-hero', label: '01 Hero' },
  { id: 'chapter-intro', label: '02 Intro' },
  { id: 'chapter-gallery-walk', label: '03 Gallery' },
  { id: 'chapter-timeline', label: '04 Time' },
  { id: 'objects-section', label: 'Collection' },
];

export default function StoryChrome() {
  const [progress, setProgress] = useState(0);
  const [showTop, setShowTop] = useState(false);
  const [activeId, setActiveId] = useState('chapter-hero');

  useEffect(() => {
    let ticking = false;

    const update = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      setProgress(pct);
      setShowTop(scrollTop > 480);

      // Highlight current visible chapter
      let current = CHAPTERS[0].id;
      for (const ch of CHAPTERS) {
        const el = document.getElementById(ch.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= window.innerHeight * 0.42) {
          current = ch.id;
        }
      }
      setActiveId(current);
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(update);
        ticking = true;
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const jumpTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      {/* Thin gold reading progress bar */}
      <div className="story-progress-track" aria-hidden="true">
        <div
          className="story-progress-bar"
          style={{ transform: `scaleX(${progress / 100})` }}
        />
      </div>

      {/* Subtle right-edge chapter navigation (desktop only) */}
      <nav className="chapter-nav" aria-label="Story chapters">
        {CHAPTERS.map((ch) => (
          <button
            key={ch.id}
            type="button"
            className={`chapter-nav-btn ${activeId === ch.id ? 'is-active' : ''}`}
            onClick={() => jumpTo(ch.id)}
            aria-label={`Jump to ${ch.label}`}
          >
            <span className="chapter-nav-label">{ch.label}</span>
            <span className="chapter-nav-dot" aria-hidden="true" />
          </button>
        ))}
      </nav>

      {/* Back to top pill */}
      {showTop && (
        <button
          type="button"
          className="back-to-top-btn"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
        >
          ↑ Top
        </button>
      )}
    </>
  );
}
