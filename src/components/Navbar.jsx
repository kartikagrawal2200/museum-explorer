import { useEffect, useRef } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import Logo from './Logo.jsx';
import LanguageSelector from './LanguageSelector.jsx';

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const headerRef = useRef(null);

  // Measure the real rendered navbar height and expose it as --nav-h
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return undefined;

    const updateHeight = () => {
      const h = Math.ceil(header.getBoundingClientRect().height);
      if (h > 0) {
        document.documentElement.style.setProperty('--nav-h', `${h}px`);
        document.documentElement.style.setProperty('--nav-height', `${h}px`);
      }
    };

    updateHeight();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateHeight);
      ro.observe(header);
      window.addEventListener('resize', updateHeight);
      return () => {
        ro.disconnect();
        window.removeEventListener('resize', updateHeight);
      };
    }

    window.addEventListener('resize', updateHeight);
    return () => window.removeEventListener('resize', updateHeight);
  }, []);

  const scrollToSection = (sectionId, focusSearch = false) => {
    const performScroll = () => {
      const target = document.getElementById(sectionId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: focusSearch ? 'center' : 'start' });
      }
      if (focusSearch) {
        setTimeout(() => {
          document.getElementById('object-search')?.focus({ preventScroll: true });
        }, 420);
      }
    };

    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(performScroll, 120);
    } else {
      performScroll();
    }
  };

  return (
    <header ref={headerRef} className="site-header site-header-glass">
      <div className="site-header-inner">
        <Logo />

        <div className="nav-mobile-actions">
          <LanguageSelector />

          <button
            type="button"
            className="nav-search-btn"
            onClick={() => scrollToSection('object-search', true)}
            aria-label="Search the collection"
            title="Search the collection"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
              <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <nav className="site-nav" aria-label="Main navigation">
          <button
            type="button"
            className="nav-btn"
            onClick={() => scrollToSection('objects-section')}
          >
            Explore
          </button>

          <button
            type="button"
            className="nav-btn"
            onClick={() => scrollToSection('countries-section')}
          >
            Countries
          </button>

          <NavLink to="/museums">Museums</NavLink>

          <NavLink to="/about">About</NavLink>

          <NavLink to="/contact">Contact</NavLink>
        </nav>
      </div>

      {/* Thin accent stripe kept hidden by site-header-glass */}
      <div className="header-accent-stripe" aria-hidden="true" />
    </header>
  );
}
