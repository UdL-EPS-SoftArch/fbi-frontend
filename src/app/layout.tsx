import type { Metadata } from "next";
import { Press_Start_2P, VT323 } from "next/font/google";
import "./globals.css";
import Navbar from "@/app/components/navbar";
import Footer from "@/app/components/footer";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import {AuthProvider} from "@/app/components/authentication";

// Headings and controls use Press Start 2P, body text uses VT323 (docs/Design-System-FBI.md 2.2).
const pressStart = Press_Start_2P({
  variable: "--font-press-start",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

const vt323 = VT323({
  variable: "--font-vt323",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "FBI",
  description: "Prepare your subjects with tests, track your progress and compete on the leaderboards.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark ${pressStart.variable} ${vt323.variable}`}>
      <body suppressHydrationWarning>
         <AuthProvider>
            <TooltipProvider>
              <Navbar />
              {children}
              <Footer />
            </TooltipProvider>
            <Toaster />
        </AuthProvider>
      </body>
    </html>
  );
}
