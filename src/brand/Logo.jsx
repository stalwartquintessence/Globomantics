import { Link } from "react-router-dom";

// The Globomantics mark: a house with an arched door. Inline so it inherits
// color and needs no extra request.
export const Mark = ({ size = 32 }) => (
  <svg
    className="logo-mark"
    width={size}
    height={size}
    viewBox="0 0 64 64"
    aria-hidden="true"
    focusable="false"
  >
    <rect width="64" height="64" rx="14" fill="currentColor" />
    <path
      d="M32 12 11 30h7v20h9.5v-8.5a4.5 4.5 0 0 1 9 0V50H46V30h7Z"
      fill="#fff"
      stroke="#fff"
      strokeWidth="3"
      strokeLinejoin="round"
    />
  </svg>
);

const Logo = () => (
  <Link to="/" className="logo" aria-label="Globomantics home">
    <Mark />
    <span className="logo-wordmark" aria-hidden="true">
      globomantics
    </span>
  </Link>
);

export default Logo;
