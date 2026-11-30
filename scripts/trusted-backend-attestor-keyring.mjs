/**
 * Controller-owned trust root for executor backend attestations.
 *
 * Intentionally empty until an owner-approved public key has been verified
 * out of band and added with a reviewed change. Never populate this from task,
 * agent, runner, repository artifact, or API response data.
 */
export const TRUSTED_BACKEND_ATTESTOR_KEYS = Object.freeze({});
