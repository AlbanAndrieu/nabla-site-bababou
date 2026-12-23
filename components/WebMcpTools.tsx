"use client";

import { usePathname } from "next/navigation";
import { useLocale } from "next-intl";
import { useEffect } from "react";
import type { AppLocale } from "@/i18n/routing";
import { startPublicTools, type ToolManager } from "@/lib/webmcp/lifecycle";

/** Aucun module d'outils chargé hors Preview, sans API ou sur une route de revue. */
export default function WebMcpTools({ enabled }: { enabled: boolean }) {
  const pathname = usePathname();
  const locale = useLocale() as AppLocale;
  useEffect(
    () =>
      startPublicTools({
        enabled,
        pathname,
        locale,
        manager: (window as Window & { toolManager?: ToolManager }).toolManager,
        load: () => import("@/lib/webmcp/publicTools"),
      }),
    [enabled, pathname, locale],
  );
  return null;
}
