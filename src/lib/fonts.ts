import { DM_Sans, Instrument_Serif, JetBrains_Mono } from "next/font/google";

// Self-hosted at build time by next/font: no runtime request to Google, so the CSP can drop fonts.googleapis.com.
export const display = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], display: "swap", variable: "--font-instrument", adjustFontFallback: true });
export const sans = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], display: "swap", variable: "--font-dm-sans", adjustFontFallback: true });
export const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], display: "swap", variable: "--font-jetbrains", adjustFontFallback: true });

export const fontVariables = `${display.variable} ${sans.variable} ${mono.variable}`;
