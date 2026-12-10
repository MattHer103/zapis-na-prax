import type { Metadata, Viewport } from "next";
import { AppProvider } from "@/components/AppProvider";
import { Behaviors } from "@/components/Behaviors";
import { SheetProvider } from "@/components/Sheet";
import { asset } from "@/lib/asset";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Zápis na prax · UVLF", template: "%s · Zápis na prax" },
  description: "Testovacia verzia aplikácie na zápis klinickej praxe (UVLF).",
  robots: { index: false, follow: false },
  manifest: asset("/manifest.webmanifest"),
  icons: { icon: asset("/img/icon.svg"), apple: asset("/img/icon-180.png") },
  appleWebApp: { capable: true, title: "Zápis na prax", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#eef1f7",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sk">
      <body>
        <AppProvider>
          <SheetProvider>
            {children}
            <Behaviors />
          </SheetProvider>
        </AppProvider>
      </body>
    </html>
  );
}
