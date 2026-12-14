import { useParams } from "react-router-dom";
import House from ".";
import LoadError from "../main-page/load-error";
import NotFound from "../main-page/not-found";

const HouseFromQuery = ({ allHouses, status = "ready" }) => {
  const { id } = useParams();

  if (status === "loading") {
    return (
      <div className="page">
        <p role="status">Loading home…</p>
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
