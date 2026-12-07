import { Inter, Manrope } from "next/font/google";

// Self-hosted at build time by next/font: no runtime request to Google, so the CSP stays font-src 'self'.
export const manrope = Manrope({ subsets: ["latin"], weight: ["600", "700"], display: "swap", variable: "--font-manrope", adjustFontFallback: true });
export const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600"], display: "swap", variable: "--font-inter", adjustFontFallback: true });

export const fontVariables = `${manrope.variable} ${inter.variable}`;
