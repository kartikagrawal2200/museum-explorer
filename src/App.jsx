import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import Home from './pages/Home.jsx';
import ItemPage from './pages/ItemPage.jsx';
import CountryPage from './pages/CountryPage.jsx';
import MuseumPage from './pages/MuseumPage.jsx';
import About from './pages/About.jsx';
import Terms from './pages/Terms.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/item/:id" element={<ItemPage />} />
        <Route path="/country/:name" element={<CountryPage />} />
        <Route path="/museum/:name" element={<MuseumPage />} />
        <Route path="/about" element={<About />} />
        <Route path="/terms" element={<Terms />} />
      </Routes>

      <Footer />
    </BrowserRouter>
  );
}
