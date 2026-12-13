import * as oauth from "../vendor/oauth4webapi-3.8.9.mjs";
import {
  OAUTH_STATE_COOKIE, SESSION_COOKIE, OAUTH_STATE_TTL_SECONDS, SESSION_TTL_SECONDS,
  REQUIRED_GITHUB_SCOPE, TURNSTILE_EXPECTED_ACTION, TURNSTILE_TOKEN_TTL_MS,
  buildGitHubAuthorizationUrl, clearSecureCookie, cookieValue, getTrustedCloudflareClientIp,
  hasExactOAuthScope, isAllowedGitHubOwnerId, isCanonicalGitHubId, isExactHttpsOrigin,
  isValidGitHubLogin, makeSecureCookie, randomOpaqueToken, sha256Hex, verifyTurnstileToken
} from "./auth-policy.mjs";

const GITHUB_SERVER = {
  issuer: "https://github.com",
  authorization_endpoint: "https://github.com/login/oauth/authorize",
  token_endpoint: "https://github.com/login/oauth/access_token"
};
const SECURITY_HEADERS = {
  "Cache-Control": "no-store",
  "Pragma": "no-cache",
  "Permissions-Policy": "accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()",
  "Content-Security-Policy": [
    "default-src 'none'", "base-uri 'none'", "object-src 'none'", "frame-ancestors 'none'",
    "form-action 'self'", "script-src 'self' https://challenges.cloudflare.com",
    "style-src 'unsafe-inline'", "frame-src https://challenges.cloudflare.com",
    "connect-src 'self' https://challenges.cloudflare.com"
  ].join("; "),
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY"
};

function applySecurityHeaders(response, configuredOrigin) {
  if (response.status === 101) return response;
  const headers = new Headers(response.headers);
  for (const [name,value] of Object.entries(SECURITY_HEADERS)) headers.set(name,value);
  try {
    const origin = new URL(configuredOrigin);
    if (origin.protocol === "https:" && origin.origin === configuredOrigin) {
      headers.set("Strict-Transport-Security","max-age=31536000");
    }
  } catch {
    // Invalid configuration is rejected by the request path.
  }
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}

function json(body,status=200,extraHeaders={}) {
  return new Response(JSON.stringify(body),{
    status,
    headers:new Headers({"Content-Type":"application/json; charset=utf-8",...extraHeaders})
  });
}
function jsonError(status,code,cookies=[],extraHeaders={}) {
  const headers = new Headers(extraHeaders);
  for (const cookie of cookies) headers.append("Set-Cookie",cookie);
  return json({error:code},status,Object.fromEntries(headers.entries()));
}
function redirect(location,status=302,cookies=[]) {
  const headers = new Headers({Location:location,"Cache-Control":"no-store","Pragma":"no-cache"});
  for (const cookie of cookies) headers.append("Set-Cookie",cookie);
  return new Response(null,{status,headers});
}
function headOnly(request,response) {
  return request.method === "HEAD"
    ? new Response(null,{status:response.status,statusText:response.statusText,headers:response.headers})
    : response;
}
function escapeHtml(value) {
  return value.replace(/[&<>"']/g,character=>({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[character]);
}
function configuredOrigin(request,env) {
  const expected = env?.PUBLIC_ORIGIN ?? "";
  return isExactHttpsOrigin(new URL(request.url).origin,expected) ? expected : null;
}
function oauthConfig(request,env) {
  const origin = configuredOrigin(request,env);
  const clientId = env?.GITHUB_OAUTH_CLIENT_ID ?? "";
  const clientSecret = env?.GITHUB_OAUTH_CLIENT_SECRET ?? "";
  const ownerId = env?.GITHUB_ALLOWED_USER_ID ?? "";
  const siteKey = env?.TURNSTILE_SITE_KEY ?? "";
  const turnstileSecret = env?.TURNSTILE_SECRET_KEY ?? "";
  if (!origin || !clientId || clientId.length > 256 ||
      typeof clientSecret !== "string" || clientSecret.length === 0 || clientSecret.length > 512 ||
      !isCanonicalGitHubId(ownerId) ||
      !siteKey || siteKey.length > 512 ||
      !turnstileSecret || turnstileSecret.length > 512) return null;
  return {
    origin,clientId,clientSecret,ownerId:String(ownerId),siteKey,turnstileSecret,
    redirectUri:new URL("/auth/github/callback",origin).href
  };
}
function authStore(env) {
  if (!env?.OWNER_AUTH || typeof env.OWNER_AUTH.idFromName !== "function" || typeof env.OWNER_AUTH.get !== "function") return null;
  return env.OWNER_AUTH.get(env.OWNER_AUTH.idFromName("pool-console-owner-auth-v1"));
}
async function readBoundedBody(request,maxBytes) {
  const declared=request.headers.get("Content-Length");
  if (declared!==null && (!/^\d+$/.test(declared)||Number(declared)>maxBytes)) return null;
  const reader=request.body?.getReader();
  if (!reader) return null;
  const decoder=new TextDecoder("utf-8",{fatal:true});
  let bytes=0,text="";
  try {
    while (true) {
      const chunk=await reader.read();
      if (chunk.done) break;
      bytes+=chunk.value.byteLength;
      if (bytes>maxBytes) { await reader.cancel(); return null; }
      text+=decoder.decode(chunk.value,{stream:true});
    }
    return text+decoder.decode();
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}
async function readTurnstileFormToken(request) {
  const contentType=(request.headers.get("Content-Type")??"").split(";")[0]?.trim().toLowerCase();
  if (contentType!=="application/x-www-form-urlencoded") return null;
  const body=await readBoundedBody(request,4096);
  if (body===null) return null;
  const entries=[...new URLSearchParams(body).entries()];
  if (entries.length!==1||entries[0][0]!=="cf-turnstile-response") return null;
  const token=entries[0][1];
  return token.length>0&&token.length<=2048&&/^[\x21-\x7e]+$/.test(token)?token:null;
}
function loginPage(siteKey) {
  const html=[
    "<!doctype html>","<html lang='en'><head><meta charset='utf-8'>",
    "<meta name='viewport' content='width=device-width,initial-scale=1,viewport-fit=cover'>",
    "<meta name='referrer' content='no-referrer'><meta name='theme-color' content='#111111'>",
    "<title>Cloud Development Pool — Owner sign-in</title>",
    "<style>:root{color-scheme:dark;font:16px/1.5 system-ui,sans-serif;--bg:#111111;--surface:#1B1B1B;--border:#414141;--muted:#B0B0B0;--text:#D5D5D5;--bright:#F2F2F2}*{box-sizing:border-box}body{width:min(34rem,calc(100% - 2rem));margin:clamp(2rem,12vh,6rem) auto;background:var(--bg);color:var(--text)}main{padding:clamp(1.25rem,4vw,2rem);border:1px solid var(--border);border-radius:.75rem;background:var(--surface)}h1{margin-top:0;color:var(--bright);font-size:clamp(1.5rem,5vw,2.1rem)}p{color:var(--muted);line-height:1.6}button{min-height:2.75rem;padding:.65rem 1rem;border:1px solid var(--border);border-radius:.45rem;background:var(--bright);color:var(--bg);font:inherit;font-weight:650;cursor:pointer}button:focus-visible{outline:2px solid var(--text);outline-offset:3px}.cf-turnstile{margin:1.25rem 0}</style></head>",
    "<body><main><p>DEVELOPER CLOUD POOL · CONTOUR A</p><h1>Owner sign-in</h1>",
    "<p>Verify this browser before continuing with the owner GitHub account.</p>",
    "<form method='POST' action='/auth/github/start'><div class='cf-turnstile' data-sitekey='",escapeHtml(siteKey),
    "' data-action='",TURNSTILE_EXPECTED_ACTION,"'></div><button type='submit'>Continue with GitHub</button></form>",
    "<noscript>JavaScript is required to complete the browser verification.</noscript></main>",
    "<script src='https://challenges.cloudflare.com/turnstile/v0/api.js' async defer></script></body></html>"
  ].join("");
  return new Response(html,{status:200,headers:{"Content-Type":"text/html; charset=utf-8"}});
}
const consolePage=[
  "<!doctype html>","<html lang='en'><head><meta charset='utf-8'>",
  "<meta name='viewport' content='width=device-width,initial-scale=1,viewport-fit=cover'>",
  "<meta name='referrer' content='no-referrer'><title>Cloud Development Pool</title>",
  "<style>:root{color-scheme:dark;font:16px/1.5 system-ui,sans-serif;--bg:#111111;--surface:#1B1B1B;--panel:#292929;--border:#414141;--secondary:#777777;--muted:#B0B0B0;--text:#D5D5D5;--bright:#F2F2F2}*{box-sizing:border-box}body{width:min(48rem,calc(100% - 2.5rem));margin:clamp(1.5rem,10vh,5rem) auto;background:var(--bg);color:var(--text)}main{padding:clamp(1.25rem,4vw,2rem);border:1px solid var(--border);border-radius:.75rem;background:var(--surface)}h1{margin-top:0;color:var(--bright);font-size:clamp(1.5rem,5vw,2.25rem)}p{color:var(--muted);line-height:1.6}button{min-height:2.5rem;border:1px solid var(--border);border-radius:.4rem;padding:.45rem .8rem;color:var(--text);background:var(--panel);font:inherit;cursor:pointer}button:focus-visible{outline:2px solid var(--text);outline-offset:3px}.state{display:inline-flex;border:1px solid var(--secondary);border-radius:999px;padding:.2rem .65rem;background:var(--panel);font-size:.875rem}a{color:var(--bright);text-underline-offset:.18em}</style></head>",
  "<body><main><p class='state'>Owner session active · execution disabled</p><h1>Cloud Development Pool</h1>",
  "<p>The authenticated Console is online. This slice exposes only process health and a read-only D1 schema probe.</p>",
  "<p>No task submission, provider routing, task payload reads, D1 writes, or executor dispatch are enabled.</p>",
  "<p><a href='/health'>Worker health</a> · <a href='/api/status'>Read-only ledger status</a></p>",
  "<form method='POST' action='/auth/logout'><button type='submit'>Sign out</button></form></main></body></html>"
].join("");

async function currentSession(request,env) {
  const token=cookieValue(request.headers.get("Cookie"),SESSION_COOKIE);
  const store=authStore(env);
  const allowedOwnerId=env?.GITHUB_ALLOWED_USER_ID??"";
  if (!token||!store||!isCanonicalGitHubId(allowedOwnerId)) return null;
  const session=await store.getSession(await sha256Hex(token),Date.now());
  if (!session||!isAllowedGitHubOwnerId(session.owner_id,String(allowedOwnerId))||!isValidGitHubLogin(session.owner_login)) return null;
  return session;
}
function rateLimitedResponse(seconds) {
  return jsonError(429,"OAUTH_START_RATE_LIMITED",[],{"Retry-After":String(Math.max(1,Math.min(600,Math.ceil(seconds))))});
}
async function startGitHubOAuth(request,env) {
  const config=oauthConfig(request,env);
  const store=authStore(env);
  if (!config||!store) return jsonError(503,"AUTHENTICATION_NOT_CONFIGURED");
  if (!isExactHttpsOrigin(request.headers.get("Origin")??"",config.origin)) return jsonError(403,"CSRF_ORIGIN_REJECTED");
  const clientIp=getTrustedCloudflareClientIp(request.headers);
  if (!clientIp) return jsonError(503,"CLIENT_IDENTITY_UNAVAILABLE");
  try {
    const token=await readTurnstileFormToken(request);
    if (!token) return jsonError(400,"TURNSTILE_TOKEN_REQUIRED");
    const verification=await verifyTurnstileToken({
      secret:config.turnstileSecret,token,
      expectedHostname:new URL(config.origin).hostname,expectedAction:TURNSTILE_EXPECTED_ACTION
    });
    if (!verification.valid) return verification.reason==="unavailable"
      ?jsonError(503,"TURNSTILE_UNAVAILABLE")
      :jsonError(403,"TURNSTILE_REJECTED");

    const now=Date.now();
    const state=oauth.generateRandomState();
    const verifier=oauth.generateRandomCodeVerifier();
    const [stateHash,tokenHash]=await Promise.all([sha256Hex(state),sha256Hex(token)]);
    const challenge=await oauth.calculatePKCECodeChallenge(verifier);
    const admission=await store.admitOAuthStartAttempt(
      clientIp,tokenHash,stateHash,verifier,
      now+TURNSTILE_TOKEN_TTL_MS,now+OAUTH_STATE_TTL_SECONDS*1000,now
    );
    if (admission.reason==="replay") return jsonError(403,"TURNSTILE_TOKEN_REPLAYED");
    if (!admission.allowed) {
      if (["rate-limit","capacity","state-capacity"].includes(admission.reason)) return rateLimitedResponse(admission.retryAfterSeconds);
      return jsonError(503,"OAUTH_ADMISSION_FAILED");
    }
    const destination=buildGitHubAuthorizationUrl({
      clientId:config.clientId,redirectUri:config.redirectUri,state,codeChallenge:challenge
    });
    return redirect(destination.href,302,[makeSecureCookie(OAUTH_STATE_COOKIE,state,OAUTH_STATE_TTL_SECONDS)]);
  } catch {
    return jsonError(503,"OAUTH_START_FAILED");
  }
}
async function finishGitHubOAuth(request,env) {
  const clearState=clearSecureCookie(OAUTH_STATE_COOKIE);
  const config=oauthConfig(request,env);
  const store=authStore(env);
  if (!config||!store) return jsonError(503,"AUTHENTICATION_NOT_CONFIGURED",[clearState]);
  try {
    const url=new URL(request.url);
    const state=url.searchParams.get("state")??"";
    const stateCookie=cookieValue(request.headers.get("Cookie"),OAUTH_STATE_COOKIE);
    if (!stateCookie||stateCookie!==state) return jsonError(400,"OAUTH_CALLBACK_INVALID",[clearState]);
    const verifier=await store.consumeOAuthState(await sha256Hex(state),Date.now());
    if (!verifier) return jsonError(400,"OAUTH_STATE_EXPIRED_OR_REPLAYED",[clearState]);

    const client={client_id:config.clientId};
    let params;
    try { params=oauth.validateAuthResponse(GITHUB_SERVER,client,url,state); }
    catch { return jsonError(400,"OAUTH_CALLBACK_INVALID",[clearState]); }
    const code=params.get("code")??"";
    if (!/^[A-Za-z0-9._-]{1,2048}$/.test(code)) return jsonError(400,"OAUTH_CALLBACK_INVALID",[clearState]);

    const tokenResponse=await oauth.authorizationCodeGrantRequest(
      GITHUB_SERVER,client,oauth.ClientSecretPost(config.clientSecret),params,config.redirectUri,verifier
    );
    if (!tokenResponse.ok) return jsonError(502,"GITHUB_TOKEN_EXCHANGE_FAILED",[clearState]);
    const token=await oauth.processAuthorizationCodeResponse(GITHUB_SERVER,client,tokenResponse);
    if (typeof token.access_token!=="string"||!token.access_token||token.access_token.length>4096||
        typeof token.token_type!=="string"||token.token_type.toLowerCase()!=="bearer"||
        !hasExactOAuthScope(token.scope??"",REQUIRED_GITHUB_SCOPE)) {
      return jsonError(403,"GITHUB_OAUTH_SCOPE_REJECTED",[clearState]);
    }

    const profileResponse=await oauth.protectedResourceRequest(
      token.access_token,"GET",new URL("https://api.github.com/user"),
      new Headers({Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","User-Agent":"Cloud-Pool-Console"})
    );
    if (!profileResponse.ok||!hasExactOAuthScope(profileResponse.headers.get("X-OAuth-Scopes")??"",REQUIRED_GITHUB_SCOPE)) {
      return jsonError(403,"GITHUB_IDENTITY_LOOKUP_FAILED",[clearState]);
    }
    const profile=await profileResponse.json();
    if (!isAllowedGitHubOwnerId(profile?.id,config.ownerId)||!isValidGitHubLogin(profile?.login)) {
      return jsonError(403,"GITHUB_OWNER_NOT_ALLOWED",[clearState]);
    }

    const sessionToken=randomOpaqueToken();
    const issuedAt=Date.now();
    const expiresAt=issuedAt+SESSION_TTL_SECONDS*1000;
    const created=await store.createSession(
      await sha256Hex(sessionToken),String(profile.id),profile.login,issuedAt,expiresAt
    );
    if (!created) return jsonError(503,"SESSION_CAPACITY_REACHED",[clearState]);
    return redirect(config.origin+"/",303,[
      clearState,makeSecureCookie(SESSION_COOKIE,sessionToken,SESSION_TTL_SECONDS)
    ]);
  } catch {
    return jsonError(502,"GITHUB_OAUTH_CALLBACK_FAILED",[clearState]);
  }
}
async function logout(request,env) {
  const expectedOrigin=configuredOrigin(request,env);
  const store=authStore(env);
  if (!expectedOrigin||!store) return jsonError(503,"AUTHENTICATION_NOT_CONFIGURED");
  if (!isExactHttpsOrigin(request.headers.get("Origin")??"",expectedOrigin)) {
    return jsonError(403,"CSRF_ORIGIN_REJECTED");
  }
  const token=cookieValue(request.headers.get("Cookie"),SESSION_COOKIE);
  if (token) await store.revokeSession(await sha256Hex(token),Date.now());
  return new Response(null,{
    status:204,
    headers:{"Cache-Control":"no-store","Pragma":"no-cache","Set-Cookie":clearSecureCookie(SESSION_COOKIE)}
  });
}
async function handleRequest(request,env) {
  const url=new URL(request.url);
  if (url.pathname==="/health") {
    if (request.method!=="GET"&&request.method!=="HEAD") return jsonError(405,"METHOD_NOT_ALLOWED");
    return headOnly(request,json({
      status:"ok",service:"cloud-pool-console",authentication:"owner-oauth",
      execution:{dispatchEnabled:false}
    }));
  }
  if (url.pathname==="/auth/github/start") {
    if (request.method!=="POST") return jsonError(405,"METHOD_NOT_ALLOWED");
    return startGitHubOAuth(request,env);
  }
  if (url.pathname==="/auth/github/callback") {
    if (request.method!=="GET") return jsonError(405,"METHOD_NOT_ALLOWED",[clearSecureCookie(OAUTH_STATE_COOKIE)]);
    return finishGitHubOAuth(request,env);
  }
  if (url.pathname==="/auth/logout") {
    if (request.method!=="POST") return jsonError(405,"METHOD_NOT_ALLOWED");
    return logout(request,env);
  }
  if (url.pathname.startsWith("/auth/")) return jsonError(404,"NOT_FOUND");

  const origin=configuredOrigin(request,env);
  const store=authStore(env);
  if (!origin||!store) return jsonError(503,"AUTHENTICATION_NOT_CONFIGURED");
  const session=await currentSession(request,env);
  if (!session) {
    if (url.pathname==="/"||url.pathname==="/index.html") {
      const config=oauthConfig(request,env);
      if (!config) return jsonError(503,"AUTHENTICATION_NOT_CONFIGURED");
      if (request.method!=="GET"&&request.method!=="HEAD") return jsonError(405,"METHOD_NOT_ALLOWED");
      return headOnly(request,loginPage(config.siteKey));
    }
    return jsonError(401,"AUTHENTICATION_REQUIRED");
  }
  if (url.pathname==="/"||url.pathname==="/index.html") {
    if (request.method!=="GET"&&request.method!=="HEAD") return jsonError(405,"METHOD_NOT_ALLOWED");
    return headOnly(request,new Response(consolePage,{status:200,headers:{"Content-Type":"text/html; charset=utf-8"}}));
  }
  if (url.pathname==="/api/status") {
    if (request.method!=="GET"&&request.method!=="HEAD") return jsonError(405,"METHOD_NOT_ALLOWED");
    if (!env?.POOL_DB||typeof env.POOL_DB.prepare!=="function") return jsonError(503,"D1_BINDING_UNAVAILABLE");
    try {
      const result=await env.POOL_DB.prepare("SELECT COUNT(*) AS table_count FROM sqlite_master WHERE type = 'table'").first();
      const count=result?.table_count;
      if (!Number.isSafeInteger(count)||count<0) throw new TypeError("invalid D1 schema count");
      return headOnly(request,json({
        status:"ok",ledger:{connected:true,tableCount:count,access:"read-only"},
        execution:{dispatchEnabled:false}
      }));
    } catch {
      return jsonError(503,"D1_READ_FAILED");
    }
  }
  return jsonError(404,"NOT_FOUND");
}
export default {
  async fetch(request,env) {
    const response=await handleRequest(request,env).catch(()=>jsonError(500,"INTERNAL_SERVER_ERROR"));
    return applySecurityHeaders(response,env?.PUBLIC_ORIGIN??"");
  }
};
