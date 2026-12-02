"use client";

const THEME_BOOTSTRAP = `(() => {
  const storageKey = "site-theme-preference";
  const valid = new Set(["light", "dark", "auto"]);
  let preference = "auto";
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored && valid.has(stored)) preference = stored;
  } catch {
    // Storage can be unavailable in privacy-restricted contexts; system theme remains safe.
  }
  const systemDark =
    typeof matchMedia === "function" &&
    matchMedia("(prefers-color-scheme: dark)").matches;
  const effective =
    preference === "auto" ? (systemDark ? "dark" : "light") : preference;
  document.documentElement.dataset.theme = effective;
})();`;

/**
 * Runs during HTML parsing on hard loads. On client navigations (e.g. locale
 * switch remounting the [locale] root layout) the theme is already on <html>,
 * so the client copy is inert `text/plain`: no React script warning
 * (Next guide "preventing-flash-before-hydration").
 */
export default function ThemeBootstrap() {
  return (
    <script
      id="site-theme-bootstrap"
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      // biome-ignore lint/security/noDangerouslySetInnerHtml: static module constant, no user input; must run before paint.
      dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }}
    />
  );
}
