import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SvgSprite } from "@/components/art/SvgSprite";
import { Providers } from "@/components/Providers";
import { LANG_BOOT_SCRIPT } from "@/lib/boot";
import "./globals.css";

// The fonts live in the repo with only the latin letters the site uses, so a
// build never waits on the hundreds of Japanese slices these families ship with.
const potta = localFont({ src: "./fonts/potta-one.woff2", variable: "--font-potta", weight: "400", display: "swap" });

const maru = localFont({
  src: [
    { path: "./fonts/zen-maru-500.woff2", weight: "500" },
    { path: "./fonts/zen-maru-700.woff2", weight: "700" },
  ],
  variable: "--font-maru",
  display: "swap",
});

const barlow = localFont({ src: "./fonts/barlow-condensed-700.woff2", variable: "--font-barlow", weight: "700", display: "swap" });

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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${potta.variable} ${maru.variable} ${barlow.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: LANG_BOOT_SCRIPT }} />
      </head>
      <body className="grain min-h-full">
        <SvgSprite />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
