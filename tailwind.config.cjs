const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;
module.exports = {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        bg: token("bg"), surface: token("surface"), raised: token("raised"), line: token("line"),
        ink: token("ink"), muted: token("muted"), accent: token("accent"), onaccent: token("onaccent"),
        accenttext: token("accenttext"), good: token("good"), bad: token("bad"),
      },
      borderRadius: { card: "20px" },
    },
  },
  plugins: [],
};
