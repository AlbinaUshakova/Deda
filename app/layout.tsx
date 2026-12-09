import "./globals.css";
import "./product-design.css";
import Link from "next/link";
import type { Metadata, Viewport } from "next";
import AuthStatus from "@/components/AuthStatus";
import BrandToggle from "@/components/BrandToggle";
import GlobalAlphabetOverlay from "@/components/GlobalAlphabetOverlay";
import StandaloneModeSync from "@/components/StandaloneModeSync";
import ThemeSync from "@/components/ThemeSync";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000");

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "Deda",
  title: {
    default: "Deda - учимся читать по-грузински играя",
    template: "%s",
  },
  description: "Учим грузинский алфавит, чтение и базовые слова через карточки, озвучку букв и короткую игру на повторение.",
  keywords: [
    "грузинский алфавит",
    "учить грузинский",
    "читать по-грузински",
    "грузинские буквы",
    "грузинский язык для начинающих",
    "карточки грузинский",
    "изучение грузинского языка",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Deda - учимся читать по-грузински играя",
    description: "Учим грузинский алфавит, чтение и базовые слова через карточки, озвучку букв и короткую игру на повторение.",
    url: "/",
    siteName: "Deda",
    locale: "ru_RU",
    type: "website",
    images: [
      {
        url: "/og-image-v2",
        width: 1200,
        height: 630,
        alt: "Deda - учимся читать по-грузински играя",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Deda - учимся читать по-грузински играя",
    description: "Учим грузинский алфавит, чтение и базовые слова через карточки, озвучку букв и короткую игру на повторение.",
    images: ["/og-image-v2"],
  },
  icons: {
    icon: [{url:"/icons/deda.svg?v=2",type:"image/svg+xml",sizes:"any"},{url:"/icons/deda-32.png?v=2",type:"image/png",sizes:"32x32"},{url:"/icons/deda-16.png?v=2",type:"image/png",sizes:"16x16"}],
    shortcut: "/icons/deda-32.png?v=2",
    apple: "/icons/deda-180.png?v=2",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <body className="flex min-h-screen min-h-[100dvh] flex-col text-[var(--app-text)]">
        <a className="skip-link" href="#main-content">К содержимому</a>
        <ThemeSync />
        <StandaloneModeSync />
        <header className="app-header sticky top-0 z-[260] h-[clamp(48px,7.2vh,66px)] w-full border-b border-[var(--header-border)] bg-[var(--header-bg)] text-[var(--header-text)] backdrop-blur-md">
          <div className="app-header-inner mx-auto grid h-full w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-[clamp(8px,1.8vw,16px)] px-[clamp(12px,2.4vw,24px)] sm:px-[clamp(14px,2.8vw,28px)] lg:w-[78vw] xl:w-[73vw] 2xl:w-[66vw] min-[1900px]:w-[60vw] min-[2100px]:w-[58vw] max-w-[1820px]">
            <div className="justify-self-start">
              <BrandToggle />
            </div>
            <div aria-hidden="true" />
            <div className="justify-self-end">
              <AuthStatus />
            </div>
          </div>
        </header>
        <GlobalAlphabetOverlay />

        <main id="main-content" tabIndex={-1} className="w-full flex-1 bg-[var(--app-bg)]">
          <div className="app-main-inner mx-auto w-full lg:w-[92vw] xl:w-[86vw] 2xl:w-[78vw] min-[1900px]:w-[70vw] min-[2100px]:w-[68vw] max-w-[1820px]">
            {children}
          </div>
        </main>
        <footer className="site-footer shrink-0 border-t border-[var(--header-border)] bg-[var(--header-bg)] text-xs tracking-[0.01em] text-[var(--text-secondary)]">
          <div className="site-footer-inner">
            <span>© 2026 Deda</span>
            <nav className="site-footer-links" aria-label="Информация о сайте"><Link href="/privacy">Конфиденциальность</Link><Link href="/terms">Условия</Link><Link href="/contact">Контакты</Link></nav>
          </div>
        </footer>

      </body>
    </html>
  );
}
