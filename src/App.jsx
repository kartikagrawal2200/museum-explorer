import { BrowserRouter, NavLink, Route, Routes, Link } from 'react-router-dom';
import Home from './pages/Home.jsx';
import ItemPage from './pages/ItemPage.jsx';
import CountryPage from './pages/CountryPage.jsx';
import MuseumPage from './pages/MuseumPage.jsx';
import About from './pages/About.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <header className="site-header">
        <div className="site-header-inner">
          <Link to="/" className="brand">
            <span className="brand-title">Museum Explorer</span>
            <span className="brand-subtitle">Open-access historical objects worldwide</span>
          </Link>
          <nav className="site-nav" aria-label="Main navigation">
            <NavLink to="/" end>
              Explore
            </NavLink>
            <NavLink to="/about">About</NavLink>
          </nav>
        </div>
      </header>

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/item/:id" element={<ItemPage />} />
        <Route path="/country/:name" element={<CountryPage />} />
        <Route path="/museum/:name" element={<MuseumPage />} />
        <Route path="/about" element={<About />} />
      </Routes>
    </BrowserRouter>
  );
}
