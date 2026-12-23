import type { AppLocale } from "@/i18n/routing";
import { isPublicToolRoute } from "@/lib/webmcp/catalog";
import type { PublicWebMcpTool } from "@/lib/webmcp/publicTools";

export type ToolManager = {
  registerTool: (
    tool: PublicWebMcpTool,
    options: { signal: AbortSignal },
  ) => void | Promise<void>;
};

type Options = {
  enabled: boolean;
  pathname: string;
  locale: AppLocale;
  manager?: ToolManager;
  load: () => Promise<{
    buildPublicTools: (locale: AppLocale) => PublicWebMcpTool[];
  }>;
};

/** Le contrôleur retire les outils à chaque navigation ou changement de langue. */
export function startPublicTools({
  enabled,
  pathname,
  locale,
  manager,
  load,
}: Options) {
  const controller = new AbortController();
  if (
    enabled &&
    isPublicToolRoute(pathname) &&
    typeof manager?.registerTool === "function"
  ) {
    void Promise.resolve()
      .then(async () => {
        const { buildPublicTools } = await load();
        if (controller.signal.aborted) return;
        for (const tool of buildPublicTools(locale)) {
          await manager.registerTool(tool, { signal: controller.signal });
          if (controller.signal.aborted) return;
        }
      })
      .catch(() => controller.abort());
  }
  return () => controller.abort();
}
