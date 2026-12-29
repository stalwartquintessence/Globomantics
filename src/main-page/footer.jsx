import { useLocation } from "react-router-dom";

// Not on /admin, where the inbox fills the screen like a mail app.
const Footer = () => {
  const { pathname } = useLocation();
  if (pathname.startsWith("/admin")) return null;
  return (
    <footer className="site-footer">
      <div className="page stack">
        <p>
          <strong>Globomantics is a demo site.</strong> The listings, addresses,
          prices and descriptions are fictional and nothing is for sale. Photos
          come from Wikimedia Commons under free licenses; each listing credits
          its photographer.
        </p>
        <p>© {new Date().getFullYear()} Globomantics · Homes all over the world</p>
      </div>
    </footer>
  );
};

export default Footer;
