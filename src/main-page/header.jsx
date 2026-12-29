import { useLocation } from "react-router-dom";
import Logo from "../brand/Logo";
import CountryFilter from "./country-filter";

// On /admin the inbox is a tool, not part of browsing homes, so the header
// keeps only the logo (a way back to the site).
const Header = ({ allHouses }) => {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith("/admin");
  return (
    <header className={`site-header${isAdmin ? " site-header--admin" : ""}`}>
      <div className="site-header__inner">
        <Logo />
        {!isAdmin && <CountryFilter allHouses={allHouses} />}
      </div>
    </header>
  );
};

export default Header;
