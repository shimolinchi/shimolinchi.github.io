import { useLayoutEffect, useState } from "react";

const system = window.matchMedia("(prefers-color-scheme: dark)");
const storageKey = "workspace.theme";
type Theme = "light" | "dark";

function readPreference(): Theme | null {
  try {
    const value = localStorage.getItem(storageKey);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

export default function useTheme() {
  const [preference, setPreference] = useState(readPreference);
  const [systemDark, setSystemDark] = useState(system.matches);
  const theme = preference ?? (systemDark ? "dark" : "light");
  const next = theme === "dark" ? "light" : "dark";
  const label = next === "dark" ? "切换到深色模式" : "切换到浅色模式";

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useLayoutEffect(() => {
    const sync = () => setSystemDark(system.matches);
    system.addEventListener("change", sync);
    return () => system.removeEventListener("change", sync);
  }, []);

  function toggle() {
    setPreference(next);
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      // Storage may be blocked. Switching still works in this tab.
    }
  }

  return { label, toggle, dark: theme === "dark" };
}
