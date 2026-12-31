// This same-origin script runs before the stylesheet and the React bundle.
{
  let theme = matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
  try {
    const saved = localStorage.getItem("fluxos.theme");
    if (saved === "light" || saved === "dark") theme = saved;
  } catch {
    // Restricted browsing contexts can deny access to localStorage.
  }
  document.documentElement.dataset.theme = theme;
}
