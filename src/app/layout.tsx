import type { Metadata, Viewport } from "next";
import "@fontsource/lilita-one/400.css";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/600.css";
import "@fontsource/dm-sans/700.css";
import "./globals.css";
import Nav from "@/components/Nav";

export const metadata: Metadata = { title: "PLAYROOM — One Platform. Many Games. Endless Moments.", description: "Browser party games for friends: same device, online rooms, or phones as controllers. No downloads." };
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
