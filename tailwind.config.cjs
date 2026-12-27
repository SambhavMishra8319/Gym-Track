const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;
module.exports = {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        bg: token("bg"), surface: token("surface"), raised: token("raised"), line: token("line"),
        ink: token("ink"), muted: token("muted"), accent: token("accent"), onaccent: token("onaccent"),
        accenttext: token("accenttext"), flood: token("flood"), onflood: token("onflood"),
        clay: "#dda98c", sand: "#d9c3a0", coal: "#16130f", cream: "#f7f2e8", steel: "var(--steel)", good: token("good"), bad: token("bad"),
      },
      borderRadius: { card: "20px", "2xl": "14px", xl: "11px", lg: "8px" },
    },
  },
  plugins: [],
};
