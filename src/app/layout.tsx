import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import "./globals.css";

const mono = Geist_Mono({ variable: "--font-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Object Scanner",
  description: "실시간 YOLO 객체 탐지 — 브라우저에서 딥러닝",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className={`${mono.variable} h-full`}>
      <body className="h-full bg-[#050510] text-white font-[family-name:var(--font-mono)] overflow-hidden">
        {children}
      </body>
    </html>
  );
}
