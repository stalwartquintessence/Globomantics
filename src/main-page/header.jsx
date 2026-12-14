import Logo from "../brand/Logo";
import CountryFilter from "./country-filter";

const Header = ({ allHouses }) => (
  <header className="site-header">
    <div className="site-header__inner">
      <Logo />
      <CountryFilter allHouses={allHouses} />
    </div>
  </header>
);

export default Header;
