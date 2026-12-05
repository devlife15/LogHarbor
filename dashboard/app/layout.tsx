import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { ui } from "@clerk/ui";
import { ClerkProvider } from "@clerk/nextjs";
import QueryProvider from "./providers/query-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "LogHarbor — Observability Console",
  description:
    "Structured log ingestion, real-time streaming, and error monitoring console.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider ui={ui}>
      <html
        lang="en"
        className={`${geistSans.variable} ${geistMono.variable} dark h-full`}
      >
        <body className="bg-canvas min-h-full font-sans text-foreground antialiased">
          <TooltipProvider delayDuration={250}>
            <QueryProvider>
              {children}
              <Toaster />
            </QueryProvider>
          </TooltipProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
