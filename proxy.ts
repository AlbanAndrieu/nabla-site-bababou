import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { isTrustedHomelabIpv4 } from "@/lib/homelabTrustedCidrs.mjs";

/**
 * Next.js 16+ uses the `proxy` convention (formerly `middleware`).
 *
 * Limité au filtrage IP des chemins privés : exécuté à chaque page vue, le
 * proxy next-intl coûtait ~37 ms de CPU actif Vercel par appel (mesure du
 * 12/12/2026). Le routage des locales et la bascule de l'accueil sont des
 * règles statiques de `next.config.mjs`, résolues au CDN sans fonction.
 */
export default function proxy(request: NextRequest) {
  // Vercel sets x-real-ip at ingress. Do not trust arbitrary forwarding IPs.
  const clientIp = request.headers.get("x-real-ip");
  if (
    process.env.VERCEL !== "1" ||
    !isTrustedHomelabIpv4(clientIp, process.env.HOMELAB_TRUSTED_CIDRS)
  ) {
    return new NextResponse(null, {
      status: 404,
      headers: { "Cache-Control": "private, no-store" },
    });
  }
  return NextResponse.next({
    headers: { "Cache-Control": "private, no-store" },
  });
}

export const config = {
  // `:path*` couvre aussi `/private` et `/api/private` (zéro segment).
  matcher: ["/private/:path*", "/api/private/:path*"],
};
