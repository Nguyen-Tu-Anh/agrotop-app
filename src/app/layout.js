import { Open_Sans, Rajdhani } from "next/font/google";
import "@/assets/css/font-icons.css";
import "@/assets/css/plugins.css";
import "./globals.css";
import "@/assets/css/responsive.css";
import "@/styles/motion.css";
import "@/styles/catalog.css";
import "@/styles/surfaces.css";
import "@/styles/responsive.css";
import "@/styles/content-pages.css";
import Script from "next/script";
import { Suspense } from "react";
import { NavbarProvider } from "@/providers/NavbarContext";
import SiteMotion from "@/components/shared/others/SiteMotion";

const open_sans = Open_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--ltn__body-font",
});
const rajdhani = Rajdhani({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
  variable: "--ltn__heading-font",
});

export const metadata = {
  title: "Agrotop",
  description: "Agrotop",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning={true}
      // className={`${rajdhani.variable} ${open_sans.variable}`}
    >
      <head>
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css"
          integrity="sha512-DTOQO9RWCH3ppGqcWaEA1BIZOC6xxalwEsw9c2QQeAIftl+Vegovlnee1c9QX4TctnWMn13TZye+giMm8e2LwA=="
          crossOrigin="anonymous"
          referrerPolicy="no-referrer"
        />

        {/* Favicon & App Icons */}
        {/* Favicon PNG + ICO for broad browser support */}
        <link rel="icon" type="image/png" sizes="32x32" href="/img/favicon.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/img/favicon.png" />
        <link rel="icon" href="/favicon.ico" />
        <link
          rel="apple-touch-icon"
          sizes="180x180"
          href="/img/favicon.png"
        />
        <link rel="manifest" href="/manifest.json" />

        {/* iOS standalone app config */}
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="AGROTOP" />
      </head>
      <body className={open_sans.className}>
        <SiteMotion />
        <NavbarProvider>
          <Suspense fallback={<div></div>}>
            {children}

            <Script src="/plugins.js" />
            <Script
              src="https://maps.googleapis.com/maps/api/js?key=AIzaSyCeeHDCOXmUMja1CFg96RbtyKgx381yoBU"
              async
            />
          </Suspense>
        </NavbarProvider>
      </body>
    </html>
  );
}
