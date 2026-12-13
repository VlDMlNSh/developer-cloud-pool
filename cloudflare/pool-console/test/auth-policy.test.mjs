import test from "node:test";
import assert from "node:assert/strict";
import {
  verifyTurnstileToken,isExactHttpsOrigin,hasExactOAuthScope,buildGitHubAuthorizationUrl,
  getTrustedCloudflareClientIp,evaluateOAuthStartRateLimit
} from "../src/auth-policy.mjs";

const valid={success:true,hostname:"pool-console.test",action:"oauth_start"};
test("Siteverify posts form data to the fixed Cloudflare endpoint",async()=>{
  let request;
  const result=await verifyTurnstileToken({
    secret:"synthetic-secret",token:"synthetic-token",expectedHostname:"pool-console.test",
    fetcher:async(url,init)=>{request={url:String(url),init};return new Response(JSON.stringify(valid),{status:200});}
  });
  assert.deepEqual(result,{valid:true,reason:null});
  assert.equal(request.url,"https://challenges.cloudflare.com/turnstile/v0/siteverify");
  assert.equal(request.init.method,"POST");
  const form=new URLSearchParams(request.init.body);
  assert.equal(form.get("secret"),"synthetic-secret");
  assert.equal(form.get("response"),"synthetic-token");
});
test("Siteverify rejects wrong hostname/action and unavailable provider",async()=>{
  const fetcher=async()=>new Response(JSON.stringify(valid),{status:200});
  assert.deepEqual(await verifyTurnstileToken({secret:"s",token:"t",expectedHostname:"attacker.test",fetcher}),{valid:false,reason:"rejected"});
  assert.deepEqual(await verifyTurnstileToken({secret:"s",token:"t",expectedHostname:"pool-console.test",expectedAction:"other",fetcher}),{valid:false,reason:"rejected"});
  assert.deepEqual(await verifyTurnstileToken({secret:"s",token:"t",expectedHostname:"pool-console.test",fetcher:async()=>{throw new Error("offline");}}),{valid:false,reason:"unavailable"});
});
test("OAuth Origin and scope policies are exact",()=>{
  assert.equal(isExactHttpsOrigin("https://pool-console.test","https://pool-console.test"),true);
  assert.equal(isExactHttpsOrigin("https://attacker.test","https://pool-console.test"),false);
  assert.equal(isExactHttpsOrigin("http://pool-console.test","https://pool-console.test"),false);
  assert.equal(hasExactOAuthScope("read:user"),true);
  assert.equal(hasExactOAuthScope("read:user repo"),false);
  assert.equal(hasExactOAuthScope(""),false);
});
test("OAuth authorization URL fixes read:user and PKCE S256",()=>{
  const opaque="A".repeat(43);
  const url=buildGitHubAuthorizationUrl({clientId:"synthetic-client",redirectUri:"https://pool-console.test/auth/github/callback",state:opaque,codeChallenge:opaque});
  assert.equal(url.origin,"https://github.com");
  assert.equal(url.searchParams.get("scope"),"read:user");
  assert.equal(url.searchParams.get("code_challenge_method"),"S256");
  assert.equal(url.searchParams.get("allow_signup"),"false");
});
test("trusted rate-limit identity accepts only a single Cloudflare edge address",()=>{
  assert.equal(getTrustedCloudflareClientIp(new Headers({"CF-Connecting-IP":"198.51.100.10"})),"198.51.100.10");
  assert.equal(getTrustedCloudflareClientIp(new Headers({"CF-Connecting-IP":"198.51.100.10, 203.0.113.1"})),null);
  assert.equal(getTrustedCloudflareClientIp(new Headers({"X-Forwarded-For":"198.51.100.10"})),null);
});
test("OAuth start limiter enforces per-client and global limits",()=>{
  const now=1000000;
  const perClient=Array.from({length:10},(_,i)=>({client_hash:"owner",created_at:now-i}));
  assert.deepEqual(evaluateOAuthStartRateLimit(perClient,"owner",now).scope,"client");
  const global=Array.from({length:50},(_,i)=>({client_hash:"client-"+i,created_at:now-i}));
  assert.deepEqual(evaluateOAuthStartRateLimit(global,"owner",now).scope,"global");
  assert.equal(evaluateOAuthStartRateLimit([],"owner",now).allowed,true);
});
