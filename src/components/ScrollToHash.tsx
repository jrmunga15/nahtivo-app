"use client";

import { useEffect } from "react";

// Links like /es#guias are followed while the loading screen is still up,
// before that section exists. This finishes the trip once the page is in.
export default function ScrollToHash() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);
  return null;
}
