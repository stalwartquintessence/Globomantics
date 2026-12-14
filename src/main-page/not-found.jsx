import { Link } from "react-router-dom";
import { usePageTitle } from "../usePageTitle";

const NotFound = ({ title = "Page not found", message }) => {
  usePageTitle(title);
  return (
    <div className="page">
      <div className="empty-state">
        <h1>{title}</h1>
        <p>{message ?? "The page you're looking for doesn't exist or has moved."}</p>
        <Link className="button button--secondary" to="/">
          Browse all homes
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
