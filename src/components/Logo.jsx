import { Link } from 'react-router-dom';

const ARCH_PATH = 'M8 43V22a16 16 0 0132 0v21M16 43V24a8 8 0 0116 0v19M4 43h40';

export default function Logo() {
  return (
    <Link to="/" className="museum-logo notranslate" aria-label="Museum Explorer Home">
      <svg
        className="museum-logo-icon"
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d={ARCH_PATH}
          stroke="#5674C9"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="museum-logo-text">Museum Explorer</span>
    </Link>
  );
}
