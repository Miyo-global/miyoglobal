import { Instrument_Serif, Manrope, Noto_Sans } from "next/font/google";

// Self-hosted at build time by next/font: no runtime request to Google, so the CSP stays font-src 'self'.
export const manrope = Manrope({ subsets: ["latin"], weight: ["600", "700"], display: "swap", variable: "--font-manrope", adjustFontFallback: true });
export const notoSans = Noto_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], display: "swap", variable: "--font-noto-sans", adjustFontFallback: true });
export const instrumentSerif = Instrument_Serif({ subsets: ["latin"], weight: "400", display: "swap", variable: "--font-instrument-serif", adjustFontFallback: true });

export const fontVariables = `${manrope.variable} ${notoSans.variable} ${instrumentSerif.variable}`;
