module.exports = {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        // Inter carries the interface, exactly like Resend.
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "sans-serif",
        ],
        // High-contrast editorial serif for hero and page titles.
        display: [
          "Instrument Serif",
          "Iowan Old Style",
          "Georgia",
          "Times New Roman",
          "serif",
        ],
        // Monospace micro-labels, metadata and numeric detail.
        mono: [
          "Geist Mono",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
        // Legacy alias kept so older screens inherit Inter instead of Outfit.
        outfit: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        // Monochrome ink scale derived from the Resend palette.
        ink: {
          50: "#f7f7f7",
          100: "#ebeced",
          200: "#dddddd",
          300: "#c4c4c4",
          400: "#a0a0a0",
          500: "#6c6c6c",
          600: "#535353",
          700: "#3a3a3a",
          800: "#1b1b1b",
          900: "#0a0a0a",
          950: "#000000",
        },
        paper: {
          DEFAULT: "#ffffff",
          subtle: "#fafafa",
          muted: "#f5f5f5",
          line: "#ebecED",
        },
        dark: {
          950: "#ffffff", // legacy alias — the product is light-only
          900: "#fafafa",
          800: "#ffffff",
          700: "#ebecED",
        },
        light: {
          950: "#ffffff", // Page background
          900: "#fafafa", // Section wash
          800: "#ffffff", // Raised surface
          700: "#ebecED", // Borders
          text: "#1b1b1b", // Near-black body ink
        },
        accent: {
          DEFAULT: "#00a3ff", // Resend's single cool accent — decoration only
          soft: "#007ee6",
        },
      },
      boxShadow: {
        soft: "0 1px 2px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.04)",
        lift: "0 2px 4px rgba(0,0,0,0.04), 0 16px 40px rgba(0,0,0,0.08)",
      },
      animation: {
        float: "floating 6s ease-in-out infinite",
        shimmer: "shimmer 2.5s linear infinite",
        marquee: "marquee 20s linear infinite",
        "pulse-ring": "pulseRing 2.5s ease-out infinite",
        "loading-bar": "loading-bar 1.5s infinite ease-in-out",
      },
      keyframes: {
        scan: {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(200%)" },
        },
        marquee: {
          "0%": { transform: "translateX(0%)" },
          "100%": { transform: "translateX(-100%)" },
        },
        floating: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-20px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "loading-bar": {
          "0%": { width: "0%", left: "0%" },
          "50%": { width: "100%", left: "0%" },
          "100%": { width: "0%", left: "100%" },
        },
        pulseRing: {
          "0%": { transform: "scale(0.33)", opacity: "0.7" },
          "80%, 100%": { transform: "scale(4)", opacity: "0" },
        },
      },
      transitionTimingFunction: {
        elegant: "cubic-bezier(0.23, 1, 0.32, 1)",
      },
    },
  },
  plugins: [],
};
