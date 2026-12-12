import { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import "./main-page.css";
import Header from "./header";
import FeaturedHouse from "./featured-house";
import HouseFilter from "./house-filter";
import SearchResults from "../searchresults";
import HouseFromQuery from "../house/HouseFromQuery";

function App() {
  const [allHouses, setAllHouses] = useState([]);
  const [featuredHouse, setFeaturedHouse] = useState();

  useEffect(() => {
    let cancelled = false;
    const fetchHouses = async () => {
      try {
        const rsp = await fetch("/houses.json");
        if (!rsp.ok) throw new Error(`Request failed: ${rsp.status}`);
        const houses = await rsp.json();
        if (cancelled) return;
        setAllHouses(houses);
        // Pick one random featured house per data load.
        if (houses.length) {
          setFeaturedHouse(houses[Math.floor(Math.random() * houses.length)]);
        }
      } catch (err) {
        console.error("Could not load houses", err);
      }
    };
    fetchHouses();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Router>
      <div className="container">
        <Header subtitle="Providing houses all over the world" />
        <HouseFilter allHouses={allHouses} />
        <Routes>
          <Route path="/" element={<FeaturedHouse house={featuredHouse} />} />
          <Route
            path="/searchresults/:country"
            element={<SearchResults allHouses={allHouses} />}
          />
          <Route
            path="/house/:id"
            element={<HouseFromQuery allHouses={allHouses} />}
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
