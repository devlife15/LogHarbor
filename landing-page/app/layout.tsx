import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { ui } from "@clerk/ui";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "LogHarbor — Follow every signal",
  description:
    "A focused observability workspace for collecting, processing, and exploring application events.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <ClerkProvider ui={ui}>
      <html
        lang="en"
        className={[
          geistSans.variable,
          geistMono.variable,
          "dark h-full antialiased",
        ].join(" ")}
      >
        <body className="min-h-full">{children}</body>
      </html>
    </ClerkProvider>
  );
}
