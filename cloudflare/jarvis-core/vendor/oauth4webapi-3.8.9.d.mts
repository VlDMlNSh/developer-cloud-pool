export interface AuthorizationServer {
  issuer: string;
  authorization_endpoint?: string;
  token_endpoint?: string;
}
export interface Client {
  client_id: string;
}
export type ClientAuth = (
  authorizationServer: AuthorizationServer,
  client: Client,
  body: URLSearchParams,
  headers: Headers
) => void | Promise<void>;
export interface TokenEndpointResponse {
  readonly access_token: string;
  readonly token_type: string;
  readonly scope?: string;
  readonly [parameter: string]: unknown;
}
export function generateRandomState(): string;
export function generateRandomCodeVerifier(): string;
export function calculatePKCECodeChallenge(codeVerifier: string): Promise<string>;
export function validateAuthResponse(
  authorizationServer: AuthorizationServer,
  client: Client,
  parameters: URLSearchParams | URL,
  expectedState?: string
): URLSearchParams;
export function ClientSecretPost(clientSecret: string): ClientAuth;
export function authorizationCodeGrantRequest(
  authorizationServer: AuthorizationServer,
  client: Client,
  clientAuthentication: ClientAuth,
  callbackParameters: URLSearchParams,
  redirectUri: string,
  codeVerifier: string
): Promise<Response>;
export function processAuthorizationCodeResponse(
  authorizationServer: AuthorizationServer,
  client: Client,
  response: Response
): Promise<TokenEndpointResponse>;
export function protectedResourceRequest(
  accessToken: string,
  method: string,
  url: URL,
  headers?: Headers,
  body?: URLSearchParams
): Promise<Response>;
