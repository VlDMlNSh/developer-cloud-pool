export const OAUTH_STATE_COOKIE: string;
export const SESSION_COOKIE: string;
export const OAUTH_STATE_TTL_SECONDS: number;
export const SESSION_TTL_SECONDS: number;
export const REQUIRED_GITHUB_SCOPE: string;

export const OAUTH_START_WINDOW_MS: number;
export const OAUTH_START_PER_CLIENT_LIMIT: number;
export const OAUTH_START_GLOBAL_LIMIT: number;
export interface OAuthStartRateLimitEvent {
  client_hash: string;
  created_at: number;
}
export interface OAuthStartRateLimitDecision {
  allowed: boolean;
  scope: "client" | "global" | "clock-skew" | "invalid-state" | null;
  retryAfterSeconds: number;
}
export function getTrustedCloudflareClientIp(headers: Pick<Headers, "get"> | null | undefined): string | null;
export function evaluateOAuthStartRateLimit(
  events: OAuthStartRateLimitEvent[],
  clientHash: string,
  now: number
): OAuthStartRateLimitDecision;
export function isOpaqueToken(value: unknown): value is string;
export function cookieValue(header: string | null, name: string): string | null;
export function makeSecureCookie(name: string, value: string, maxAgeSeconds: number): string;
export function clearSecureCookie(name: string): string;
export function isExactHttpsOrigin(requestOrigin: string | null, configuredOrigin: string): boolean;
export function isCanonicalGitHubId(value: unknown): boolean;
export function isAllowedGitHubOwnerId(value: unknown, allowedId: string): boolean;
export function hasExactOAuthScope(value: unknown, requiredScope?: string): boolean;
export function isValidGitHubLogin(value: unknown): value is string;
export interface ActiveSession {
  ownerId: string;
  ownerLogin: string;
  issuedAt: number;
  expiresAt: number;
  revokedAt: number | null;
}
export function isActiveSession(session: unknown, now: number): boolean;
export function buildGitHubAuthorizationUrl(parameters: {
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
}): URL;

export const TURNSTILE_EXPECTED_ACTION: string;
export const TURNSTILE_TOKEN_TTL_MS: number;
export interface TurnstileVerificationResult {
  valid: boolean;
  reason: "rejected" | "unavailable" | null;
}
export function verifyTurnstileToken(parameters: {
  secret: string;
  token: string;
  expectedHostname: string;
  expectedAction?: string;
  fetcher?: typeof fetch;
}): Promise<TurnstileVerificationResult>;
