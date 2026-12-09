import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { ui } from "@clerk/ui";
import { ClerkProvider } from "@clerk/nextjs";
import QueryProvider from "./providers/query-provider";
import { ThemeProvider } from "./providers/theme-provider";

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

const themeInitScript = `
(function(){
  try {
    var t = localStorage.getItem('logharbor-theme');
    if (t === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider ui={ui}>
      <html
        lang="en"
        suppressHydrationWarning
        className={`${geistSans.variable} ${geistMono.variable} dark h-full`}
      >
        <head>
          <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        </head>
        <body className="bg-canvas min-h-full font-sans text-foreground antialiased">
          <ThemeProvider>
            <TooltipProvider delayDuration={250}>
              <QueryProvider>
                {children}
                <Toaster />
              </QueryProvider>
            </TooltipProvider>
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
