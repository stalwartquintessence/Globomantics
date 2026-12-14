import Logo from "../brand/Logo";

const Header = ({ subtitle }) => (
  <header className="row">
    <div className="col-md-5 py-3">
      <Logo />
    </div>
    <div className="col-md-7 mt-md-4 subtitle">{subtitle}</div>
  </header>
);

export default Header;
