import type { MetadataRoute } from "next";

/** Name and large icons for phones, home screen shortcuts and browsers' app lists. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Trimestra",
    short_name: "Trimestra",
    description: "Facturas, gastos e impuestos para autónomos en España.",
    lang: "es",
    start_url: "/",
    // Opens as a normal tab: there is no offline mode or in-app back button.
    display: "browser",
    background_color: "#05070d",
    theme_color: "#05070d",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
