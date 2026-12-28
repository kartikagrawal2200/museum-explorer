import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ScrollToTop from './components/ScrollToTop.jsx';

const Home = lazy(() => import('./pages/Home.jsx'));
const ItemPage = lazy(() => import('./pages/ItemPage.jsx'));
const CountryPage = lazy(() => import('./pages/CountryPage.jsx'));
const MuseumPage = lazy(() => import('./pages/MuseumPage.jsx'));
const MuseumsPage = lazy(() => import('./pages/MuseumsPage.jsx'));
const About = lazy(() => import('./pages/About.jsx'));
const Terms = lazy(() => import('./pages/Terms.jsx'));
const Contact = lazy(() => import('./pages/Contact.jsx'));

function PageLoader() {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <div className="page-loader-pulse" />
      <span>Loading gallery…</span>
    </div>
  );
}

function ReadySignal() {
  useEffect(() => {
    window.__meHideLoader?.();
  }, []);
  return null;
}

function AppLayout() {
  const location = useLocation();
  const isItemPage = location.pathname.startsWith('/item/');

  return (
    <>
      <ScrollToTop />
      <Navbar />

      <div key={location.pathname} className="page-fade">
        <Suspense fallback={<PageLoader />}>
          <ReadySignal />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/item/:id" element={<ItemPage />} />
            <Route path="/country/:name" element={<CountryPage />} />
            <Route path="/museums" element={<MuseumsPage />} />
            <Route path="/museum/:name" element={<MuseumPage />} />
            <Route path="/about" element={<About />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/contact" element={<Contact />} />
          </Routes>
        </Suspense>
      </div>

      {/* ItemPage renders Footer inside its right scroll column on desktop */}
      {!isItemPage && <Footer />}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}
