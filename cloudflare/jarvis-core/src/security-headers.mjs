const SECURITY_POLICY = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "script-src 'self' https://challenges.cloudflare.com",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "frame-src https://challenges.cloudflare.com",
  "worker-src 'self' blob:"
];

export function applySecurityHeaders(response, configuredOrigin) {
  // A Cloudflare Workers WebSocket upgrade must be returned untouched.
  if (response.status === 101) return response;

  const headers = new Headers(response.headers);
  let websocketOrigin = null;
  let isSecureConfiguredOrigin = false;

  try {
    const origin = new URL(configuredOrigin);
    isSecureConfiguredOrigin = origin.protocol === "https:" && origin.origin === configuredOrigin;
    if (isSecureConfiguredOrigin) websocketOrigin = `wss://${origin.host}`;
  } catch {
    // Invalid/missing origin is handled by the authentication gate. Do not infer a host.
  }

  const connectSources = [
    "'self'",
    "https://challenges.cloudflare.com",
    ...(websocketOrigin ? [websocketOrigin] : [])
  ];
  const contentSecurityPolicy = [
    ...SECURITY_POLICY,
    `connect-src ${connectSources.join(" ")}`
  ].join("; ");

  headers.set("Content-Security-Policy", contentSecurityPolicy);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
  );

  if (isSecureConfiguredOrigin) {
    // HSTS is scoped to the configured HTTPS host; no includeSubDomains/preload assumption.
    headers.set("Strict-Transport-Security", "max-age=31536000");
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}
