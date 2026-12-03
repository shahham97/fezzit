import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Hammad Saif Corp.",
    short_name: "HS Corp.",
    description:
      "Web development, custom web applications, technical SEO, and business automation for ambitious businesses in Australia, Europe, and worldwide.",
    start_url: "/",
    display: "standalone",
    background_color: "#090B10",
    theme_color: "#090B10",
    icons: [
      {
        src: "/brand/hs-favicon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
