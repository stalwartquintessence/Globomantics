import { useParams } from "react-router-dom";
import House from ".";
import LoadError from "../main-page/load-error";
import NotFound from "../main-page/not-found";

const HouseFromQuery = ({ allHouses, status = "ready" }) => {
  const { id } = useParams();

  if (status === "loading") {
    // Shaped like the house page, so the footer doesn't jump down when the
    // home appears.
    return (
      <div className="page house-page house-skeleton">
        <p role="status" className="visually-hidden">
          Loading home…
        </p>
        <div aria-hidden="true" className="stack">
          <div className="skeleton skeleton--line skeleton--short" />
          <div className="skeleton skeleton--title" />
          <div className="skeleton skeleton--line skeleton--short" />
        </div>
        <div className="house-layout" aria-hidden="true">
          <div className="house-figure">
            <div className="skeleton house-photo" />
          </div>
          <div className="house-main stack-lg">
            <div className="skeleton skeleton--line" />
            <div className="skeleton skeleton--line" />
          </div>
          <div className="skeleton contact-card" />
        </div>
      </div>
    );
  }
  if (status === "error") {
    return (
      <div className="page">
        <LoadError />
      </div>
    );
  }

  const house = allHouses.find((h) => h.id === parseInt(id, 10));
  if (!house) {
    return (
      <NotFound
        title="Home not found"
        message="This listing may have been sold or removed."
      />
    );
  }
  return <House house={house} />;
};

export default HouseFromQuery;
