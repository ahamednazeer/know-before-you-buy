import type { Metadata } from "next";
import { Chivo, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter"
});

const chivo = Chivo({
  subsets: ["latin"],
  variable: "--font-chivo"
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono"
});

export const metadata: Metadata = {
  title: "KnowBeforeBuy",
  description: "AI buying assistant with live price comparison"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${chivo.variable} ${mono.variable}`}>{children}</body>
    </html>
  );
}
