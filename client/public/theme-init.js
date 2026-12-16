// Pre-paint initialization loaded before the React bundle. Keeping this as an
// external same-origin file lets the server omit 'unsafe-inline' from
// script-src.
(function () {
  // Apply the saved language direction before first paint so Arabic does not
  // flash left-to-right while React boots.
  try {
    // eslint-disable-next-line no-undef
    var language = window.localStorage.getItem("ga_language");
    var supported = ["en", "de", "ar"];
    if (supported.indexOf(language) === -1) language = "en";
    // eslint-disable-next-line no-undef
    document.documentElement.lang = language;
    // eslint-disable-next-line no-undef
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  } catch (error) {
    // Storage can be unavailable; English LTR is the safe default.
  }

  // Resolve the saved theme (or the system preference) before first paint so
  // the page never flashes light and then switches. React reads the same
  // `ga_theme` key and keeps <html> in sync on every change.
  (function () {
    var stored = null;
    try {
      // eslint-disable-next-line no-undef
      stored = window.localStorage.getItem("ga_theme");
    } catch (error) {
      // Storage can be unavailable; fall back to the system preference.
    }
    var prefersDark = false;
    try {
      // eslint-disable-next-line no-undef
      prefersDark = Boolean(
        window.matchMedia &&
          window.matchMedia("(prefers-color-scheme: dark)").matches,
      );
    } catch (error) {
      prefersDark = false;
    }
    var resolved =
      stored === "dark" || stored === "light"
        ? stored
        : prefersDark
          ? "dark"
          : "light";
    // eslint-disable-next-line no-undef
    var root = document.documentElement;
    root.classList.toggle("dark", resolved === "dark");
    root.dataset.theme = resolved;
    root.style.colorScheme = resolved;
    // eslint-disable-next-line no-undef
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute(
        "content",
        resolved === "dark" ? "#000000" : "#DCE6D7",
      );
    }
  })();
})();
