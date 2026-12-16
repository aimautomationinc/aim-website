import type { Metadata, Viewport } from "next";
import { Outfit, Syne } from "next/font/google";
import { Assistant } from "@/components/Assistant";
import { Cursor } from "@/components/Cursor";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { SoundProvider } from "@/components/Sound";
import { Ticker } from "@/components/Ticker";
import "./globals.css";

const syne = Syne({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-display" });
const outfit = Outfit({ subsets: ["latin"], weight: ["300", "400", "500"], variable: "--font-sans" });

const themeScript = `(function(){try{var q=new URLSearchParams(location.search);var forced=q.get("hour");var now=new Date();var t=forced!=null?Number(forced):now.getHours()+now.getMinutes()/60;if(!isFinite(t))t=13;var light=Math.cos(((t-13)/24)*Math.PI*2)*0.5+0.5;var mode=light>0.62?"day":light>0.38?"dusk":"night";var root=document.documentElement;root.dataset.mode=mode;root.style.setProperty("--light",light.toFixed(3));var bg=mode==="day"?"#f3f1eb":mode==="dusk"?"#221e1a":"#070707";var meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.setAttribute("content",bg);}catch(e){}})();`;

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://aimautomationinc.com"),
  title: { default: "Aim Automation Inc.", template: "%s · Aim Automation" },
  description: "Custom software, apps, websites, and business automations for companies. Monsey, New York.",
  openGraph: {
    title: "Aim Automation Inc.",
    description: "Aim the work. Automate the rest.",
    images: ["/og.png"],
  },
  icons: {
    icon: [{ url: "/favicon.ico" }, { url: "/favicon-32.png", sizes: "32x32", type: "image/png" }],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f3f1eb",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${syne.variable} ${outfit.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <a className="skip-link" href="#content">Skip to content</a>
        <SoundProvider>
          <Header />
          <main id="content">{children}</main>
          <Footer />
          <Cursor />
          <Ticker />
          <Assistant />
        </SoundProvider>
      </body>
    </html>
  );
}
