import { Link } from 'react-router-dom';

export default function Terms() {
  return (
    <main className="page-container">
      <div className="centered-page-wrap">
        <div className="breadcrumb-row">
          <Link to="/" className="back-link">
            ← Back to all objects
          </Link>
        </div>

        <article className="centered-article">
          <section className="profile-header centered-card">
            <span className="card-label">TERMS OF SERVICE</span>
            <h1 className="profile-title">Terms of Service</h1>
            <p className="profile-intro">
              Please read these simple terms before using Museum Explorer.
            </p>
            <p className="terms-updated">Last updated: 26 December 2026</p>
          </section>

          <section className="detail-section centered-card">
            <h2 className="detail-heading">Free for learning and exploring</h2>
            <p className="detail-description">
              Museum Explorer is a free website created for learning, curiosity, and exploring
              world heritage. You are welcome to browse and enjoy the site without creating an
              account.
            </p>
          </section>

          <section className="detail-section centered-card">
            <h2 className="detail-heading">Accuracy of museum information</h2>
            <p className="detail-description">
              Object details, dates, materials, and provenance notes come from museum records.
              They may occasionally contain errors, updates, or missing information. When a
              detail is not available, Museum Explorer shows{' '}
              <strong>&ldquo;Not recorded&rdquo;</strong>.
            </p>
          </section>

          <section className="detail-section centered-card">
            <h2 className="detail-heading">Licences and reuse</h2>
            <p className="detail-description">
              All images and object records keep the licences set by their original museums.
              Before reusing any image or text in your own project, please open the official
              museum source page linked on that object&apos;s page to confirm its current terms.
            </p>
          </section>

          <section className="detail-section centered-card">
            <h2 className="detail-heading">No official affiliation</h2>
            <p className="detail-description">
              Museum Explorer is an independent project. It is not affiliated with, sponsored
              by, or endorsed by The Metropolitan Museum of Art or the Cleveland Museum of Art.
            </p>
          </section>

          <section className="detail-section centered-card">
            <h2 className="detail-heading">External links &amp; availability</h2>
            <p className="detail-description">
              Links to museum websites and other external pages take you off Museum Explorer.
              Those websites have their own terms and privacy policies. Museum Explorer may be
              updated, changed, or temporarily unavailable at any time.
            </p>
          </section>

          <section className="detail-section centered-card">
            <h2 className="detail-heading">Privacy</h2>
            <p className="detail-description">
              Museum Explorer has no accounts, no login forms, no cookies, no ads, and no
              analytics tracking in its code. We do not collect or store personal information.
            </p>
            <p className="detail-description">
              This site is hosted on Vercel, loads fonts from Google Fonts, and loads object
              images directly from The Metropolitan Museum of Art and the Cleveland Museum of
              Art. Like any website, those services may receive standard technical request data
              (such as your IP address) under their own privacy policies.
            </p>
          </section>

          <section className="detail-section centered-card">
            <h2 className="detail-heading">Contact</h2>
            <p className="detail-description">
              Questions or corrections? Email{' '}
              <a
                href="mailto:kapex.support@gmail.com"
                className="inline-accent-link"
              >
                kapex.support@gmail.com
              </a>
              .
            </p>
          </section>
        </article>
      </div>
    </main>
  );
}
