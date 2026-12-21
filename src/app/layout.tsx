import type { Metadata } from "next";
import { Titan_One, Kanit } from "next/font/google";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import "./globals.css";

const titanOne = Titan_One({
  weight: "400",
  variable: "--font-heading",
  subsets: ["latin"],
});

const kanit = Kanit({
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Biologie met Buffy | Grescollege leerjaar 1",
    template: "%s | Biologie met Buffy",
  },
  description:
    "Oefen biologie voor leerjaar 1 vmbo t - havo: videolessen, samenvattingen, oefenvragen en AI-hulp van Buffy.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="nl"
      className={`${titanOne.variable} ${kanit.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Inline dark mode script prevents flash of white on page load. Content is a static string literal — no user input involved, safe from XSS. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("theme");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme:dark)").matches))document.documentElement.classList.add("dark")}catch(e){}})()`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col font-sans">
        <a
          href="#inhoud"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-2 focus:z-50 focus:rounded-xl focus:bg-gres-blue focus:px-5 focus:py-3 focus:font-semibold focus:text-white"
        >
          Ga naar de inhoud
        </a>
        <Header />
        <main id="inhoud" tabIndex={-1} className="flex-1 outline-none">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
