import type { MetadataRoute } from "next";

// Makes the site installable as an app on Android ("Add to Home screen" / "Install app").
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Shree Sai Durga Kirana and General Store",
    short_name: "SSD Kirana",
    description: "Order groceries for home delivery",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f7f5",
    theme_color: "#166534",
    orientation: "portrait",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "My orders", url: "/orders" },
      { name: "Shop admin", url: "/admin" },
    ],
  };
}
