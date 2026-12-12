import { useState, useEffect, useMemo } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import "./main-page.css";
import Header from "./header";
import FeaturedHouse from "./featured-house";
import HouseFilter from "./house-filter";
import SearchResults from "../searchresults";
import HouseFromQuery from "../house/HouseFromQuery";

function App() {
  const [allHouses, setAllHouses] = useState([]);

  useEffect(() => {
    let cancelled = false;
    const fetchHouses = async () => {
      try {
        const rsp = await fetch("/houses.json");
        if (!rsp.ok) throw new Error(`Request failed: ${rsp.status}`);
        const houses = await rsp.json();
        if (!cancelled) setAllHouses(houses);
      } catch (err) {
        console.error("Could not load houses", err);
      }
    };
    fetchHouses();
    return () => {
      cancelled = true;
    };
  }, []);

  // Pick one random house per data load, not on every render.
  const featuredHouse = useMemo(() => {
    if (!allHouses.length) return undefined;
    const randomIndex = Math.floor(Math.random() * allHouses.length);
    return allHouses[randomIndex];
  }, [allHouses]);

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
