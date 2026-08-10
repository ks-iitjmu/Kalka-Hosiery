"use client";

import { Moon, Sun } from "lucide-react";

/**
 * Switches between the warm light theme and the dark one.
 *
 * Holds no React state on purpose. The current theme lives in one place — the
 * `data-theme` attribute on `<html>` — and the button reads it from the DOM
 * when clicked. State here would be a second copy that the server cannot know
 * at render time, which is what produces a hydration mismatch and the
 * flash of the wrong icon on first paint.
 *
 * For the same reason both icons are always rendered and CSS picks one. The
 * server has no idea which theme the visitor prefers, so it must emit markup
 * that is correct either way.
 */
export function ThemeToggle({ className }: { className?: string }) {
  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Private browsing can refuse storage. The theme still switches for this
      // page view; it just will not be remembered.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Switch between light and dark theme"
      title="Switch theme"
      className={className}
    >
      <Sun className="hidden size-4 dark:block" />
      <Moon className="size-4 dark:hidden" />
    </button>
  );
}
