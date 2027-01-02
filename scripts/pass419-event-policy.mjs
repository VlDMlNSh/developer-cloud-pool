const SHA = /^[a-f0-9]{40}$/;
const REPOSITORY_NAME = "VlDMlNSh/developer-cloud-pool";
const REPOSITORY_ID = 1445644538;
const ALLOWED_PULL_REQUEST_ACTIONS = new Set(["opened", "synchronize", "reopened"]);

function reject(code) {
  throw new Error(code);
}

function repositoryIdentityMatches(value) {
  return value !== null && typeof value === "object" &&
    !Array.isArray(value) &&
    value.full_name === REPOSITORY_NAME &&
    value.id === REPOSITORY_ID;
}

export function evaluatePass419EventPolicy({ eventName, event, repository, githubSha, githubRef }) {
  if (repository !== REPOSITORY_NAME) {
    reject("PASS419_REPOSITORY_INVALID");
  }
  if (!event || typeof event !== "object" || Array.isArray(event)) {
    reject("PASS419_EVENT_ENVELOPE_INVALID");
  }

  if (eventName === "pull_request") {
    const pr = event.pull_request;
    if (!repositoryIdentityMatches(event.repository) ||
        !pr || typeof pr !== "object" || Array.isArray(pr) ||
        !ALLOWED_PULL_REQUEST_ACTIONS.has(event.action) ||
        !repositoryIdentityMatches(pr.base?.repo) ||
        !repositoryIdentityMatches(pr.head?.repo) ||
        pr.base?.ref !== "Основной") {
      reject("PASS419_PULL_REQUEST_TRUST_BOUNDARY_REJECTED");
    }
    if (!Number.isSafeInteger(pr.number) || pr.number < 1 ||
        !SHA.test(pr.head?.sha ?? "") || !SHA.test(pr.base?.sha ?? "")) {
      reject("PASS419_PULL_REQUEST_SHA_OR_NUMBER_INVALID");
    }
    return Object.freeze({ targetSha: pr.head.sha, baseSha: pr.base.sha, candidateSha: pr.head.sha });
  }

  if (eventName === "push") {
    if (!repositoryIdentityMatches(event.repository) ||
        githubRef !== "refs/heads/Основной" ||
        event.ref !== githubRef ||
        event.deleted === true ||
        !SHA.test(event.after ?? "") ||
        event.after !== githubSha) {
      reject("PASS419_PUSH_TRUST_BOUNDARY_REJECTED");
    }
    return Object.freeze({ targetSha: event.after, baseSha: "", candidateSha: event.after });
  }

  reject("PASS419_EVENT_TYPE_UNSUPPORTED");
}
