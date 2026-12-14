import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

// A single-page app keeps the scroll position and focus of the previous
// page. After each navigation (not the first load), go back to the top and
// move focus to <main> so keyboard and screen-reader users start at the new
// content.
const RouteChange = () => {
  const { pathname } = useLocation();
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo(0, 0);
    document.getElementById("main")?.focus({ preventScroll: true });
  }, [pathname]);

  return null;
};

export default RouteChange;
