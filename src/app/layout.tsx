import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { Providers } from "./Providers";
import PwaInstallPrompt from "@/components/PwaInstallPrompt";
import CookieConsentBanner from "@/components/CookieConsentBanner";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://pedrofigueirabarbearia.com.br";
const GOOGLE_SITE_VERIFICATION = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#050608",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Pedro Figueira Barbearia | 2 Unidades em Cuiabá - MT",
  description:
    "Pedro Figueira Barbearia em Cuiabá - MT. Unidades Campos Elíseos (Av. General Mello, 2602) e Pico do Amor (Av. General Melo, 1527). Cortes modernos, barba, planos mensais e agendamento online.",
  keywords: [
    "Pedro Figueira Barbearia",
    "Barbearia Cuiabá",
    "Barbearia Campos Elíseos Cuiabá",
    "Barbearia Pico do Amor Cuiabá",
    "Corte Masculino Cuiabá",
    "Barboterapia",
    "Agendamento Barbearia Cuiabá",
  ],
  authors: [{ name: "Pedro Figueira Barbearia" }],
  icons: {
    icon: [
      { url: "/icon-48.png?v=pf-2026-v2", sizes: "48x48", type: "image/png" },
      { url: "/icon-96.png?v=pf-2026-v2", sizes: "96x96", type: "image/png" },
      { url: "/icon-192.png?v=pf-2026-v2", sizes: "192x192", type: "image/png" },
      { url: "/icon.png?v=pf-2026-v2", sizes: "192x192", type: "image/png" },
      { url: "/brand/pedro-figueira-square-512.png?v=pf-2026-v2", sizes: "512x512", type: "image/png" },
      { url: "/favicon.ico?v=pf-2026-v2", sizes: "48x48 96x96" },
    ],
    apple: [
      { url: "/apple-icon.png?v=pf-2026-v2", sizes: "180x180", type: "image/png" },
    ],
    shortcut: "/favicon.ico?v=pf-2026-v2",
  },
  manifest: "/manifest.json",
  openGraph: {
    title: "Pedro Figueira Barbearia | Cuiabá - MT",
    description:
      "Duas unidades em Cuiabá para cuidar do seu visual com maestria: Campos Elíseos (Matriz) e Pico do Amor. Agende online na Unidade Matriz.",
    url: SITE_URL,
    siteName: "Pedro Figueira Barbearia",
    images: [
      {
        url: `${SITE_URL}/brand/pedro-figueira-og.png?v=pf-2026-v1`,
        width: 1200,
        height: 630,
        alt: "Pedro Figueira Barbearia Oficial",
      },
      {
        url: `${SITE_URL}/opengraph-image.png?v=pf-2026-v1`,
        width: 1200,
        height: 630,
        alt: "Pedro Figueira Barbearia",
      },
    ],
    locale: "pt_BR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Pedro Figueira Barbearia",
    description:
      "Duas unidades em Cuiabá - MT: Campos Elíseos (Matriz) e Pico do Amor. Agende seu horário online na Unidade Matriz.",
    images: [`${SITE_URL}/brand/pedro-figueira-og.png?v=pf-2026-v1`],
  },
  alternates: {
    canonical: SITE_URL,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  ...(GOOGLE_SITE_VERIFICATION
    ? { verification: { google: GOOGLE_SITE_VERIFICATION } }
    : {}),
};

const SHARED_OPENING_HOURS = [
  {
    "@type": "OpeningHoursSpecification",
    "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    "opens": "08:00",
    "closes": "19:00",
  },
  {
    "@type": "OpeningHoursSpecification",
    "dayOfWeek": "Saturday",
    "opens": "08:00",
    "closes": "18:30",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BarberShop",
      "@id": `${SITE_URL}#matriz`,
      "name": "Pedro Figueira Barbearia — Unidade Matriz (Campos Elíseos)",
      "image": `${SITE_URL}/brand/pedro-figueira-square-512.png`,
      "url": SITE_URL,
      "telephone": "+55-65-99237-8251",
      "priceRange": "$$",
      "sameAs": [
        "https://www.instagram.com/pedrofigueirabarbearia/",
        "https://www.facebook.com/pedrofigueirabarbearia/",
        "https://sites.appbarber.com.br/pedrofigueiraba-1zpn",
      ],
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "Av. General Mello, 2602 - Campos Elíseos",
        "addressLocality": "Cuiabá",
        "addressRegion": "MT",
        "addressCountry": "BR",
      },
      "openingHoursSpecification": SHARED_OPENING_HOURS,
    },
    {
      "@type": "BarberShop",
      "@id": `${SITE_URL}#pico-do-amor`,
      "name": "Pedro Figueira Barbearia — Unidade Pico do Amor",
      "image": `${SITE_URL}/brand/pedro-figueira-square-512.png`,
      "url": SITE_URL,
      "telephone": "+55-65-99944-8021",
      "priceRange": "$$",
      "sameAs": [
        "https://www.instagram.com/pedrofigueirabarbearia/",
        "https://www.facebook.com/pedrofigueirabarbearia/",
      ],
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "Av. General Melo, 1527 - Pico do Amor",
        "addressLocality": "Cuiabá",
        "addressRegion": "MT",
        "addressCountry": "BR",
      },
      "openingHoursSpecification": SHARED_OPENING_HOURS,
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      className={`${inter.variable} ${playfair.variable} min-h-full antialiased dark`}
    >
      <head>
        <meta name="theme-color" content="#050608" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Pedro Figueira" />
        <link rel="icon" type="image/png" sizes="48x48" href="/icon-48.png?v=pf-2026-v2" />
        <link rel="icon" type="image/png" sizes="96x96" href="/icon-96.png?v=pf-2026-v2" />
        <link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png?v=pf-2026-v2" />
        <link rel="icon" type="image/png" sizes="512x512" href="/brand/pedro-figueira-square-512.png?v=pf-2026-v2" />
        <link rel="icon" type="image/x-icon" sizes="48x48 96x96" href="/favicon.ico?v=pf-2026-v2" />
        <link rel="shortcut icon" href="/favicon.ico?v=pf-2026-v2" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-icon.png?v=pf-2026-v2" />
        <meta property="og:image" content={`${SITE_URL}/brand/pedro-figueira-og.png?v=pf-2026-v1`} />
        <meta property="og:image:secure_url" content={`${SITE_URL}/brand/pedro-figueira-og.png?v=pf-2026-v1`} />
        <meta property="og:image:type" content="image/png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:image" content={`${SITE_URL}/brand/pedro-figueira-og.png?v=pf-2026-v1`} />
        <link rel="image_src" href={`${SITE_URL}/brand/pedro-figueira-og.png?v=pf-2026-v1`} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#050608] text-white font-sans selection:bg-[#DFBA73] selection:text-black">
        <Providers>
          {children}
          <PwaInstallPrompt />
          <CookieConsentBanner />
        </Providers>
      </body>
    </html>
  );
}
