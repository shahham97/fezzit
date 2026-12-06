import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Hammad Saif Corp.",
    short_name: "HS Corp.",
    description:
      "Web development, custom web applications, AI automation, and technical SEO for ambitious businesses in Australia, Europe, and worldwide.",
    start_url: "/",
    display: "standalone",
    background_color: "#090B10",
    theme_color: "#090B10",
    icons: [
      {
        src: "/icon-48.png",
        sizes: "48x48",
        type: "image/png",
      },
      {
        src: "/icon-96.png",
        sizes: "96x96",
        type: "image/png",
      },
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/brand/hs-logo-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
