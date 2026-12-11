import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Outfit } from "next/font/google";
import { SITE_URL } from "@/lib/mode";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin"], weight: ["600", "700", "800"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: ["400", "500"] });

const description =
  "Facturas, presupuestos, gastos e impuestos trimestrales para autónomos en España, con soporte de IGIC para Canarias.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Trimestra", template: "%s · Trimestra" },
  description,
  applicationName: "Trimestra",
  openGraph: {
    type: "website",
    siteName: "Trimestra",
    locale: "es_ES",
  },
  twitter: { card: "summary_large_image" },
};

/** Applies the saved theme before the first paint to avoid a flash of the wrong theme. */
const themeScript = `try{var t=localStorage.getItem("trimestra-theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${inter.variable} ${outfit.variable} ${jetbrains.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
