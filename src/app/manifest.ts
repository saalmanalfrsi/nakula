import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NAKULA",
    short_name: "NAKULA",
    description: "A fantasy party game platform. One phone, a room full of friends.",
    start_url: "/play",
    display: "standalone",
    orientation: "portrait",
    background_color: "#100B20",
    theme_color: "#100B20",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
