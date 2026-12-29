import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/layout/theme-provider";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ProjectFolio — Build. Showcase. Get Discovered.",
    template: "%s | ProjectFolio",
  },
  description:
    "A dedicated project showcase, discovery, and contributor recognition platform for engineering and technology students.",
  keywords: [
    "student projects",
    "engineering portfolio",
    "hackathon showcase",
    "contributor recognition",
    "technology students",
    "ProjectFolio",
  ],
  openGraph: {
    title: "ProjectFolio — Build. Showcase. Get Discovered.",
    description:
      "Projects speak louder than profiles. Discover engineering student projects, credit contributors, and share structured technical feedback.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-bg-main text-text-main font-sans antialiased flex flex-col">
        <ThemeProvider
          attribute="class"
          storageKey="projectfolio-theme"
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
