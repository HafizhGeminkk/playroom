import type { Metadata, Viewport } from "next";
import "@fontsource/lilita-one/400.css";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/600.css";
import "@fontsource/dm-sans/700.css";
import "./globals.css";
import Nav from "@/components/Nav";

const description = "Browser party games for friends: same device, online rooms, or phones as controllers. No downloads.";
export const metadata: Metadata = {
  metadataBase: new URL(process.env.PUBLIC_URL || "https://playroom-game.up.railway.app"),
  title: "PLAYROOM — One Platform. Many Games. Endless Moments.",
  description,
  applicationName: "PLAYROOM",
  openGraph: { title: "PLAYROOM", description, siteName: "PLAYROOM", type: "website" },
  twitter: { card: "summary_large_image", title: "PLAYROOM", description },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, maximumScale: 1, themeColor: "#fff6e0" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh antialiased">
        <Nav />
        <main className="mx-auto w-full max-w-6xl px-3 pb-24 pt-4 sm:px-5 sm:pb-10">{children}</main>
      </body>
    </html>
  );
}
