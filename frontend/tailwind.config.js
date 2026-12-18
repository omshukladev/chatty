/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: {
          DEFAULT: "#F3EDE2",
          raised: "#FAF6EE",
          sunken: "#E9E0D0",
        },
        ink: {
          DEFAULT: "#191714",
          soft: "#4A443B",
          muted: "#6E6557",
        },
        rule: {
          DEFAULT: "#D8CEBD",
          strong: "#B9AC96",
        },
        clay: {
          DEFAULT: "#A94424",
          deep: "#8B371C",
          light: "#D07A54",
          wash: "#F1DFD4",
        },
        moss: {
          DEFAULT: "#456B4E",
          wash: "#E1E8DF",
        },
      },
      fontFamily: {
        display: [
          '"Iowan Old Style"',
          '"Palatino Linotype"',
          "Palatino",
          '"Book Antiqua"',
          "Georgia",
          "ui-serif",
          "serif",
        ],
        sans: [
          '"Avenir Next"',
          "Avenir",
          '"Segoe UI"',
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
        mono: [
          '"SF Mono"',
          "SFMono-Regular",
          "Menlo",
          "Consolas",
          "ui-monospace",
          "monospace",
        ],
      },
      borderRadius: {
        sm: "2px",
        md: "3px",
      },
      letterSpacing: {
        label: "0.14em",
      },
      maxWidth: {
        prose: "68ch",
      },
    },
  },
  plugins: [],
};
