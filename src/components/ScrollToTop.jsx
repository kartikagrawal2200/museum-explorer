import { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * Scrolls to the very top whenever a user opens a new page via a link
 * (PUSH / REPLACE). Preserves browser scroll restoration on Back/Forward (POP)
 * and does not interfere with in-page section scrolling.
 */
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    // Allow browser Back/Forward to return to where the user was
    if (navigationType === 'POP') return;

    // Allow hash links to scroll to their target section
    if (hash) return;

    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });

    // Let GSAP ScrollTrigger recalculate after route change
    const timer = setTimeout(() => {
      try {
        ScrollTrigger.refresh();
      } catch {
        // Ignore if ScrollTrigger is not mounted on this page
      }
    }, 60);

    return () => clearTimeout(timer);
  }, [pathname, hash, navigationType]);

  return null;
}
