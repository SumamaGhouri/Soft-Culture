import type { Config } from "tailwindcss";

// Brand colors come from CSS variables so the owner can change them in Admin > Settings.
const v = (n: string) => `rgb(var(--c-${n}) / <alpha-value>)`;

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: v("ink"),
        cocoa: v("cocoa"),
        espresso: v("espresso"),
        cream: v("cream"),
        gold: { DEFAULT: v("gold"), light: v("gold-light"), dark: v("gold-dark") },
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
      },
      letterSpacing: { wider2: "0.2em" },
      keyframes: {
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-14px)" } },
        marquee: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
        drift: { "0%": { transform: "translateY(20px)", opacity: "0" }, "30%": { opacity: ".5" }, "100%": { transform: "translateY(-120px)", opacity: "0" } },
      },
      animation: { float: "float 6s ease-in-out infinite", marquee: "marquee 28s linear infinite", drift: "drift 7s ease-in infinite" },
    },
  },
  plugins: [],
};
export default config;
