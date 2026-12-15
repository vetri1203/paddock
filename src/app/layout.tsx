import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/shell";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "PADDOCK | Motorsport Intelligence",
    template: "%s | PADDOCK"
  },
  description:
    "PADDOCK turns Formula 1 race data into sourced, interactive engineering insight: results, drivers, constructors, sessions, telemetry, strategy and deterministic simulation.",
  applicationName: "PADDOCK",
  icons: { icon: "/favicon.svg" },
  authors: [{ name: "PADDOCK" }],
  robots: { index: false, follow: false }
};

export const viewport: Viewport = {
  themeColor: "#0b0f14",
  width: "device-width",
  initialScale: 1
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${grotesk.variable} ${mono.variable}`}>
      <body className="font-sans">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
