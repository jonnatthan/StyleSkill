import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Syne } from "next/font/google";
import "./globals.css";

const syne = Syne({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "StyleSkill | Agenda y Carta QR para Salones",
  description:
    "Plataforma dual de gestión privada y carta digital QR sin fricción para salones de belleza, barberías y estudios de estilo.",
  applicationName: "StyleSkill",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "StyleSkill",
  },
};

export const viewport: Viewport = {
  themeColor: "#09090B",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${syne.variable} ${plusJakarta.variable}`}>
      <body className="min-h-dvh bg-[#09090B] text-[#F6F4F0] antialiased">
        {children}
      </body>
    </html>
  );
}
