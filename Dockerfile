# syntax=docker/dockerfile:1
# Static fallback only. Production remains the Next.js application on Vercel.
# NGINX stable 1.30.7 includes November 2026 HTTP/2/RCE fixes.
# nginxinc/nginx-unprivileged was superseded by the nginx-owned namespace.
# Pin the multi-platform manifest from the official nginx GHCR registry.
FROM ghcr.io/nginx/nginx-unprivileged:1.30.7-alpine3.24-slim@sha256:8432c57ac86f178741af2b89948bd9087cb9df1c415bc1ab4d23735c4f0e3e61

LABEL org.opencontainers.image.title="nabla-site-bababou" \
      org.opencontainers.image.vendor="nabla" \
      org.opencontainers.image.description="Static public/ fallback for nabla-site-bababou"

# Security fixes from the daily Trivy SARIF: BusyBox CVE-2026-140044
# and OpenSSL CVE-2026-107494/CVE-2026-124709 (Dec 2026).
# Explicit version floors fail closed instead of silently accepting stale
# cached Alpine repository indexes or weakening Trivy enforcement.
USER 0
RUN apk upgrade --no-cache \
    && apk add --no-cache \
      'pcre2>=10.49-r0' \
      'musl>=1.2.6-r3' \
      'zlib>=1.3.2-r1' \
      'busybox>=1.37.0-r32' \
      'libcrypto3>=3.5.10-r0' \
      'libssl3>=3.5.10-r0'

COPY public/ /usr/share/nginx/html/

EXPOSE 8080

USER 101

CMD ["nginx", "-g", "daemon off;"]
