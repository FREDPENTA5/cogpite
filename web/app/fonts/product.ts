import localFont from "next/font/local";

/** Instrument Sans (SIL Open Font License), used inside the product only. */
export const productFont = localFont({
  src: "./instrument-sans-latin-wght-normal.woff2",
  weight: "400 700",
  variable: "--font-product",
  display: "swap",
});
