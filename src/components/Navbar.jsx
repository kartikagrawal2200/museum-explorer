import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { getAllItems } from '../utils/loadItems.js';

export default function Navbar() {
  const [museumsOpen, setMuseumsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  const museums = useMemo(() => {
    const counts = new Map();
    for (const item of getAllItems()) {
      counts.set(item.museum, (counts.get(item.museum) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setMuseumsOpen(false);
      }
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') setMuseumsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, []);

  const scrollToSection = (sectionId, focusSearch = false) => {
    setMuseumsOpen(false);
    const performScroll = () => {
      const target = document.getElementById(sectionId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: focusSearch ? 'center' : 'start' });
      }
      if (focusSearch) {
        setTimeout(() => {
          const input = document.getElementById('object-search');
          input?.focus({ preventScroll: true });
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
    <header className="site-header">
      <div className="site-header-inner">
        <Link to="/" className="brand" aria-label="Museum Explorer Home">
          <span className="brand-mark" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 19h16M5 19v-7a7 7 0 0 1 14 0v7M9 19v-5a3 3 0 0 1 6 0v5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="brand-title">Museum Explorer</span>
        </Link>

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

          <div className="nav-dropdown" ref={dropdownRef}>
            <button
              type="button"
              className="nav-btn"
              aria-expanded={museumsOpen}
              onClick={() => setMuseumsOpen((open) => !open)}
            >
              Museums <span className="nav-caret" aria-hidden="true">▾</span>
            </button>
            {museumsOpen && (
              <div className="nav-dropdown-menu" role="menu">
                {museums.map(([museum, count]) => (
                  <Link
                    key={museum}
                    to={`/museum/${encodeURIComponent(museum)}`}
                    className="nav-dropdown-item"
                    role="menuitem"
                    onClick={() => setMuseumsOpen(false)}
                  >
                    <span>{museum}</span>
                    <span className="nav-dropdown-count">{count}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <NavLink to="/about">About</NavLink>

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
        </nav>
      </div>

      {/* Thin colourful accent stripe: coral, saffron, teal, indigo */}
      <div className="header-accent-stripe" aria-hidden="true" />
    </header>
  );
}
