import { lazy, Suspense, useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Header from "./header";
import Footer from "./footer";
import HomePage from "./home-page";
import NotFound from "./not-found";
import RouteChange from "./route-change";

// The admin inbox (and the Supabase library it uses) only loads on /admin.
const AdminPage = lazy(() => import("../admin/AdminPage"));
import SearchResults from "../searchresults";
import HouseFromQuery from "../house/HouseFromQuery";

// Vite's BASE_URL ends with "/"; React Router wants it without.
const routerBasename = import.meta.env.BASE_URL.replace(/\/$/, "") || "/";

function App() {
  const [allHouses, setAllHouses] = useState([]);
  const [featuredHouse, setFeaturedHouse] = useState();
  const [status, setStatus] = useState("loading"); // loading | ready | error

  useEffect(() => {
    let cancelled = false;
    const fetchHouses = async () => {
      try {
        const rsp = await fetch(`${import.meta.env.BASE_URL}houses.json`);
        if (!rsp.ok) throw new Error(`Request failed: ${rsp.status}`);
        const houses = await rsp.json();
        if (cancelled) return;
        setAllHouses(houses);
        // Pick one random featured house per data load.
        if (houses.length) {
          setFeaturedHouse(houses[Math.floor(Math.random() * houses.length)]);
        }
        setStatus("ready");
      } catch (err) {
        console.error("Could not load houses", err);
        if (!cancelled) setStatus("error");
      }
    };
    fetchHouses();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Router basename={routerBasename}>
      <RouteChange />
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header allHouses={allHouses} />
      <main id="main" tabIndex={-1}>
        <Routes>
          <Route
            path="/"
            element={
              <HomePage
                allHouses={allHouses}
                featuredHouse={featuredHouse}
                status={status}
              />
            }
          />
          <Route
            path="/searchresults/:country"
            element={<SearchResults allHouses={allHouses} status={status} />}
          />
          <Route
            path="/house/:id"
            element={<HouseFromQuery allHouses={allHouses} status={status} />}
          />
          <Route
            path="/admin"
            element={
              <Suspense fallback={<div className="page"><p role="status">Loading…</p></div>}>
                <AdminPage />
              </Suspense>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </Router>
  );
}

export default App;
