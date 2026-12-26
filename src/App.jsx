import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ScrollToTop from './components/ScrollToTop.jsx';
import Home from './pages/Home.jsx';
import ItemPage from './pages/ItemPage.jsx';
import CountryPage from './pages/CountryPage.jsx';
import MuseumPage from './pages/MuseumPage.jsx';
import MuseumsPage from './pages/MuseumsPage.jsx';
import About from './pages/About.jsx';
import Terms from './pages/Terms.jsx';

function AppLayout() {
  const location = useLocation();
  const isItemPage = location.pathname.startsWith('/item/');

  return (
    <>
      <ScrollToTop />
      <Navbar />

      <div key={location.pathname} className="page-fade">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/item/:id" element={<ItemPage />} />
          <Route path="/country/:name" element={<CountryPage />} />
          <Route path="/museums" element={<MuseumsPage />} />
          <Route path="/museum/:name" element={<MuseumPage />} />
          <Route path="/about" element={<About />} />
          <Route path="/terms" element={<Terms />} />
        </Routes>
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
