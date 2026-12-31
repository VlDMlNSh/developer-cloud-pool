const SHA = /^[a-f0-9]{40}$/;
const ALLOWED_PULL_REQUEST_ACTIONS = new Set(["opened", "synchronize", "reopened"]);

function reject(code) {
  throw new Error(code);
}

export function evaluatePass419EventPolicy({ eventName, event, repository, githubSha, githubRef }) {
  if (typeof repository !== "string" || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository)) {
    reject("PASS419_REPOSITORY_INVALID");
  }
  if (!event || typeof event !== "object" || Array.isArray(event)) {
    reject("PASS419_EVENT_ENVELOPE_INVALID");
  }

  if (eventName === "pull_request") {
    const pr = event.pull_request;
    if (!pr || typeof pr !== "object" || Array.isArray(pr) ||
        !ALLOWED_PULL_REQUEST_ACTIONS.has(event.action) ||
        pr.base?.repo?.full_name !== repository ||
        pr.head?.repo?.full_name !== repository ||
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
    if (event.repository?.full_name !== repository ||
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
