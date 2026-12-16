import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "StyleSkill | App del Salón",
    short_name: "StyleSkill",
    description:
      "App privada de administración para aceptar o rechazar citas, gestionar horarios y compartir la carta QR del salón.",
    start_url: "/admin",
    display: "standalone",
    background_color: "#09090B",
    theme_color: "#09090B",
    lang: "es",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
