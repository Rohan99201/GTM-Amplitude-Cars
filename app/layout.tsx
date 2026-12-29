import type { Metadata } from "next";
import "@fontsource/barlow/400.css";
import "@fontsource/barlow/500.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "./globals.css";
import { ConsentBanner } from "@/components/ConsentBanner";
import { EventLog } from "@/components/EventLog";
import { GtmNoScript, GtmScript } from "@/components/Gtm";
import { Footer, Header } from "@/components/Header";
import { StoreProvider } from "@/lib/store";

export const metadata: Metadata = {
  title: { default: "Kerbline car parts", template: "%s | Kerbline" },
  description: "Demo car parts store used to test Amplitude through Google Tag Manager.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <GtmNoScript />
        <GtmScript />
        <a className="skip" href="#main">Skip to content</a>
        <StoreProvider>
          <Header />
          <main id="main">{children}</main>
          <Footer />
          <EventLog />
          <ConsentBanner />
        </StoreProvider>
      </body>
    </html>
  );
}
