const storageKey = "learningisfun-theme";
const toggle = document.getElementById("theme-toggle");

function currentTheme() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(storageKey, theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", theme === "dark" ? "#1b1530" : "#ff8a5c");
  }
  if (toggle) {
    toggle.setAttribute(
      "aria-label",
      theme === "dark" ? "切換到淺色主題" : "切換到深色主題",
    );
  }
}

applyTheme(currentTheme());

toggle?.addEventListener("click", () => {
  applyTheme(currentTheme() === "dark" ? "light" : "dark");
});
