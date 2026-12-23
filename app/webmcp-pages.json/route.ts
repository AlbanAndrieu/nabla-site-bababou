import { publicPageCatalog } from "@/lib/webmcp/catalog";

export const dynamic = "force-static";

/** Preview uniquement : une fusion ne vaut pas GO de publication publique. */
export function GET() {
  if (process.env.VERCEL_ENV !== "preview") {
    return new Response(null, { status: 404 });
  }
  return Response.json({ pages: publicPageCatalog() });
}
