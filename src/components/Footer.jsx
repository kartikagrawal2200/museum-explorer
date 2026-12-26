import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-brand">
          <span className="footer-title">Museum Explorer</span>
          <p className="footer-note">
            Exploring open-access historical objects worldwide. Missing facts are shown as
            &ldquo;Not recorded&rdquo; — never invented.
          </p>
        </div>

        <div className="footer-links">
          <h3 className="footer-heading">Explore &amp; Sources</h3>
          <div className="footer-link-row">
            <Link to="/about">About &amp; Licences</Link>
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
            <a
              href="https://pro.europeana.eu/page/apis"
              target="_blank"
              rel="noopener noreferrer"
            >
              Europeana APIs ↗
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
