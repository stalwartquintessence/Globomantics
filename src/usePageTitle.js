import { useEffect } from "react";

const SITE = "Globomantics";

// Sets the browser tab title for the current page.
export const usePageTitle = (title) => {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : `${SITE} · Homes all over the world`;
  }, [title]);
};
