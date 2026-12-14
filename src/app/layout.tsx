import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Cinzel, Manrope } from "next/font/google";
import { SvgSprite } from "@/components/art/SvgSprite";
import { Providers } from "@/components/Providers";
import "./globals.css";

const cinzel = Cinzel({
  variable: "--font-cinzel",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const barlow = Barlow_Condensed({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const SITE_URL = "https://nakula.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "NAKULA",
  description: "A fantasy party game platform. Gather your friends around one phone and play Codebreakers, Cipher, The Impostor and Resonance.",
  applicationName: "NAKULA",
  openGraph: {
    title: "NAKULA",
    description: "A fantasy party game platform. One phone, a room full of friends.",
    url: SITE_URL,
    siteName: "NAKULA",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "NAKULA",
    description: "A fantasy party game platform. One phone, a room full of friends.",
  },
  appleWebApp: {
    capable: true,
    title: "NAKULA",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#100B20",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const introScript = `try{if(sessionStorage.getItem('nakula:intro')){document.documentElement.dataset.intro='seen'}}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${cinzel.variable} ${manrope.variable} ${barlow.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introScript }} />
      </head>
      <body className="grain min-h-full">
        <SvgSprite />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
