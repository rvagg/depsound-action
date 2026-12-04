'use strict';

// Resolve the pull request a run reviews from the trusted event alone, never
// from an artifact. Both the review and post jobs call this independently.
//
// Returns { number, headSha, baseSha } for a reviewable PR; { shared, headSha }
// when several open PRs share the triggering head, since the base to compare
// against is then ambiguous; { skip } when the event names no open PR at that
// head (a non-PR run, or a head that has since moved); and throws on API
// failure.
async function resolvePull({ github, context }) {
  const payload = context.payload || {};
  if (payload.pull_request) {
    const pull = payload.pull_request;
    return { number: pull.number, headSha: pull.head && pull.head.sha, baseSha: pull.base && pull.base.sha };
  }
  const run = payload.workflow_run;
  if (!run) return { skip: `event ${context.eventName} carries no pull request` };
  if (run.event !== 'pull_request') return { skip: `triggering run came from ${run.event}, not pull_request` };
  const source = run.head_repository;
  if (!run.head_sha || !run.head_branch || !source || !source.owner || !source.owner.login) {
    return { skip: 'triggering run carries no head repository and branch' };
  }
  // workflow_run.pull_requests is empty for fork PRs, so look the PR up by its
  // head label and keep only PRs whose head is the triggering commit.
  const { owner, repo } = context.repo;
  const pulls = await github.paginate(github.rest.pulls.list, {
    owner, repo, state: 'open', head: `${source.owner.login}:${run.head_branch}`, per_page: 100,
  });
  const matches = pulls.filter(candidate => candidate.head && candidate.head.sha === run.head_sha &&
    candidate.head.repo && candidate.head.repo.id === source.id);
  if (matches.length === 0) return { skip: 'no open pull request has the triggering head' };
  if (matches.length > 1) return { shared: matches.map(pull => pull.number), headSha: run.head_sha };
  const [pull] = matches;
  return { number: pull.number, headSha: pull.head.sha, baseSha: pull.base && pull.base.sha };
}

module.exports = { resolvePull };
