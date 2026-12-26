import { Link } from 'react-router-dom';

const TERMS_SECTIONS = [
  {
    id: 'free-learning',
    num: '01',
    title: 'Free for learning and exploring',
    paragraphs: [
      'Museum Explorer is a free website created for learning, curiosity, and exploring world heritage. You are welcome to browse and enjoy the site without creating an account.',
    ],
  },
  {
    id: 'accuracy',
    num: '02',
    title: 'Accuracy of museum information',
    paragraphs: [
      'Object details, dates, materials, and provenance notes come from museum records. They may occasionally contain errors, updates, or missing information. When a detail is not available, Museum Explorer shows “Not recorded”.',
    ],
  },
  {
    id: 'licences',
    num: '03',
    title: 'Licences and reuse',
    paragraphs: [
      "All images and object records keep the licences set by their original museums. Before reusing any image or text in your own project, please open the official museum source page linked on that object's page to confirm its current terms.",
    ],
  },
  {
    id: 'affiliation',
    num: '04',
    title: 'No official affiliation',
    paragraphs: [
      'Museum Explorer is an independent project. It is not affiliated with, sponsored by, or endorsed by The Metropolitan Museum of Art, the Cleveland Museum of Art, Wikidata, or Wikimedia Commons.',
    ],
  },
  {
    id: 'external-links',
    num: '05',
    title: 'External links & availability',
    paragraphs: [
      'Links to museum websites and other external pages take you off Museum Explorer. Those websites have their own terms and privacy policies. Museum Explorer may be updated, changed, or temporarily unavailable at any time.',
    ],
  },
  {
    id: 'privacy',
    num: '06',
    title: 'Privacy',
    paragraphs: [
      'Museum Explorer has no accounts, no login forms, no ads, and no analytics tracking in its code. We do not collect or store personal information.',
      "If you use the language selector, the site loads the free GTranslate website widget (powered by Google Translate). It saves your chosen language using a cookie (googtrans) and your browser's local storage (museum-explorer-lang) so your choice is remembered on future visits. When translating a page, GTranslate / Google Translate receives the page text and standard request data (such as your IP address) under their own privacy policies.",
      'This site is hosted on Vercel, loads fonts from Google Fonts, and loads object images directly from the source museums. Those services may receive standard technical request data (such as your IP address) under their own privacy policies.',
    ],
  },
  {
    id: 'contact',
    num: '07',
    title: 'Contact',
    paragraphs: ['contact'],
  },
];

export default function Terms() {
  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <main className="ed-page">
      <header className="ed-terms-header">
        <div className="ed-inner">
          <Link to="/" className="back-link ed-back">
            ← Back to all objects
          </Link>
          <p className="story-eyebrow">LEGAL &amp; PRIVACY</p>
          <h1 className="ed-display-title">Terms of Service</h1>
          <p className="ed-lead">
            Please read these simple terms before using Museum Explorer.
          </p>
          <p className="terms-updated">Last updated: 26 December 2026</p>
        </div>
      </header>

      <div className="ed-inner ed-terms-layout">
        {/* Sticky section list on the left */}
        <aside className="ed-terms-toc" aria-label="Terms sections">
          <p className="ed-toc-heading">Contents</p>
          <ol className="ed-toc-list">
            {TERMS_SECTIONS.map((sec) => (
              <li key={sec.id}>
                <button
                  type="button"
                  className="ed-toc-link ed-toc-grid"
                  onClick={() => scrollTo(sec.id)}
                >
                  <span className="ed-toc-num">{sec.num}</span>
                  <span className="ed-toc-title">{sec.title}</span>
                </button>
              </li>
            ))}
          </ol>
        </aside>

        {/* Left-aligned numbered sections with thin gold dividers */}
        <article className="ed-terms-content">
          {TERMS_SECTIONS.map((sec) => (
            <section key={sec.id} id={sec.id} className="ed-terms-section scroll-anchor">
              <span className="ed-terms-num">{sec.num}</span>
              <h2 className="ed-terms-title">{sec.title}</h2>
              {sec.id === 'contact' ? (
                <p className="ed-body">
                  Questions or corrections? Email{' '}
                  <a
                    href="mailto:kapex.support@gmail.com"
                    className="inline-accent-link"
                  >
                    kapex.support@gmail.com
                  </a>
                  .
                </p>
              ) : (
                sec.paragraphs.map((text, idx) => (
                  <p key={idx} className="ed-body">
                    {text}
                  </p>
                ))
              )}
            </section>
          ))}
        </article>
      </div>
    </main>
  );
}
