import { useState } from "react";
import { FluxMark } from "./components/FluxMark";
import { SignInPreview } from "./components/SignInPreview";

export function App() {
  const [dark, setDark] = useState(
    () => document.documentElement.dataset.theme === "dark",
  );

  function toggleTheme() {
    const theme = dark ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    setDark(!dark);
    try {
      localStorage.setItem("fluxos.theme", theme);
    } catch {
      // The current page still uses the selected theme when storage is blocked.
    }
  }

  return (
    <div className="flex min-h-svh flex-col">
      <header className="page-bar flex min-h-[73px] items-center justify-between border-b border-line">
        <FluxMark />
        <button
          aria-label="Dark mode"
          aria-pressed={dark}
          title={dark ? "Switch to light mode" : "Switch to dark mode"}
          className="theme-toggle grid size-11 place-items-center rounded-[10px] border border-line"
          type="button"
          onClick={toggleTheme}
        >
          <span aria-hidden="true" className={dark ? "sun" : "moon"} />
        </button>
      </header>

      <main className="preview-layout mx-auto grid flex-1 items-center">
        <SignInPreview />
        <div className="wave-panel" aria-hidden="true" />
      </main>

      <footer className="page-bar flex min-h-[59px] items-center justify-between border-t border-line text-xs text-muted">
        <span>FluxOS</span>
        <span>Development build</span>
      </footer>
    </div>
  );
}
