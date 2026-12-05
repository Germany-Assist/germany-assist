/**
 * Design tokens are declared as CSS custom properties in
 * `src/theme-tokens.css` (light in `:root`, dark in `.dark`). Tailwind colours
 * resolve through those variables, so every utility — including ones added to
 * new pages later — follows the active theme without per-component `dark:`
 * classes.
 */
const channel = (name) => `rgb(var(--${name}) / <alpha-value>)`;

const FAMILIES = [
  "slate",
  "gray",
  "zinc",
  "neutral",
  "stone",
  "red",
  "orange",
  "amber",
  "yellow",
  "lime",
  "green",
  "emerald",
  "teal",
  "cyan",
  "sky",
  "blue",
  "indigo",
  "violet",
  "purple",
  "fuchsia",
  "pink",
  "rose",
];

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

const semanticFamilies = Object.fromEntries(
  FAMILIES.map((family) => [
    family,
    Object.fromEntries(
      SHADES.map((shade) => [
        shade,
        `rgb(var(--c-${family}-${shade}) / <alpha-value>)`,
      ]),
    ),
  ]),
);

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
        // Monochrome ink scale. `ink-900` is the primary text/action colour and
        // becomes near-white in dark mode; `ink-50` is a quiet wash and becomes
        // near-black.
        ink: {
          50: channel("ink-50"),
          100: channel("ink-100"),
          200: channel("ink-200"),
          300: channel("ink-300"),
          400: channel("ink-400"),
          500: channel("ink-500"),
          600: channel("ink-600"),
          700: channel("ink-700"),
          800: channel("ink-800"),
          900: channel("ink-900"),
          950: channel("ink-950"),
        },
        // Page and surface yellows. `paper` is the page canvas, `paper-subtle`
        // is a section wash, `paper-muted` is a hover/inset surface and
        // `paper-line` is the 1px hairline.
        paper: {
          DEFAULT: channel("paper"),
          subtle: channel("paper-subtle"),
          muted: channel("paper-muted"),
          line: channel("paper-line"),
        },
        // `white` is the raised surface token: white in light mode, a slightly
        // lighter charcoal in dark mode. `text-white` therefore stays readable
        // on the inverted ink scale.
        white: channel("white"),
        // `black` stays literal on purpose: scrims and image overlays must
        // remain dark in both themes.
        black: "#000000",
        // Literal colours for content that sits on top of photography and must
        // not invert (lightbox chrome, scrims over media).
        fixed: {
          white: "#ffffff",
          black: "#000000",
          brand: "#052e16",
        },
        // Solid brand action tokens. Forest green on white; leaf green on
        // true black in dark mode.
        solid: channel("solid"),
        "solid-hover": channel("solid-hover"),
        "solid-strong": channel("solid-strong"),
        "on-solid": channel("on-solid"),
        // Green brand ramp used for accents, links, active nav and eyebrows.
        brand: {
          DEFAULT: channel("c-green-700"),
          50: channel("c-green-50"),
          100: channel("c-green-100"),
          200: channel("c-green-200"),
          300: channel("c-green-300"),
          400: channel("c-green-400"),
          500: channel("c-green-500"),
          600: channel("c-green-600"),
          700: channel("c-green-700"),
          800: channel("c-green-800"),
          900: channel("c-green-900"),
          950: channel("c-green-950"),
        },
        accent: {
          DEFAULT: channel("accent"), // decoration only
          soft: channel("accent-soft"),
        },
        // Legacy aliases kept so older screens follow the theme instead of
        // pinning a light palette.
        dark: {
          950: channel("paper"),
          900: channel("paper-subtle"),
          800: channel("paper"),
          700: channel("paper-line"),
        },
        light: {
          50: channel("paper-subtle"),
          950: channel("paper"),
          900: channel("paper-subtle"),
          800: channel("paper"),
          700: channel("paper-line"),
          text: channel("ink-800"),
        },
        ...semanticFamilies,
      },
      boxShadow: {
        soft: "0 1px 2px rgb(0 0 0 / 0.04), 0 8px 24px rgb(0 0 0 / 0.04)",
        lift: "0 2px 4px rgb(0 0 0 / 0.04), 0 16px 40px rgb(0 0 0 / 0.08)",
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
