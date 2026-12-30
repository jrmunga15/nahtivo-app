import { Bowlby_One } from "next/font/google";

// Apart from fonts.ts, so /admin doesn't download it.
export const displayFont = Bowlby_One({
  variable: "--font-bowlby",
  subsets: ["latin"],
  weight: "400",
});
