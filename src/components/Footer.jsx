import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-brand">
          <Logo />
          <p className="footer-note">
            Exploring open-access historical objects worldwide. Missing facts are shown as
            &ldquo;Not recorded&rdquo; — never invented.
          </p>
          <p className="footer-note">
            An independent project. Not affiliated with Europeana or any museum shown here.
          </p>
        </div>

        <div className="footer-links">
          <h3 className="footer-heading">Explore &amp; Sources</h3>
          <div className="footer-link-row">
            <Link to="/about">About</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/terms">Terms of Service</Link>
            <a
              href="https://metmuseum.github.io/"
              target="_blank"
              rel="noopener noreferrer"
            >
              The Met Open Access ↗
            </a>
            <a
              href="https://openaccess-api.clevelandart.org/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Cleveland Museum of Art ↗
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
