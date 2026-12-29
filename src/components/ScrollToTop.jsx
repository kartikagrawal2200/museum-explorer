import { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/**
 * Scrolls window AND any inner scroll container to the very top whenever a user
 * opens a new page via a link (PUSH / REPLACE). Preserves browser Back/Forward
 * (POP) and anchor links (hash).
 */
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (navigationType === 'POP' || hash) return;

    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;

    // Also reset any inner scrollable panes
    const innerPanes = document.querySelectorAll(
      '.item-right-pane, .zoom-viewport, [data-scroll-container]'
    );
    innerPanes.forEach((pane) => {
      pane.scrollTop = 0;
      pane.scrollLeft = 0;
    });
  }, [pathname, hash, navigationType]);

  return null;
}
