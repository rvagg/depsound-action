# depsound-action

Runs [depsound](https://github.com/rvagg/depsound) on pull requests that change
a dependency and puts the evidence on the PR for reviewers to weigh. Whether a
change is safe is their call.

## Setup

1. Copy both workflow files into `.github/workflows/`:
   - [`examples/depsound-trigger.yml`](examples/depsound-trigger.yml) runs on
     `pull_request` with `permissions: {}` and a single `echo` step.
   - [`examples/depsound.yml`](examples/depsound.yml) runs when the trigger
     completes, with a read-only `review` job and a write-scoped `post` job.
2. Merge them to the default branch. GitHub only runs `workflow_run` workflows
   from there.
3. Enable Dependabot's `github-actions` updater to keep the pinned SHAs current.

The `workflows:` entry in `depsound.yml` must match the trigger's `name:`.

Optionally, require the `depsound` check in branch protection. GitHub doesn't
create a check when the review doesn't run: the workflow is blocked or
unparseable, a PR edits or deletes the trigger, the head commit message carries
`[skip ci]`, or the PR has merge conflicts. The PR then looks green, and an
older sticky comment may still describe an earlier head. A required check
keeps it pending, at the cost of blocking merges whenever depsound can't run.

## What you get

Every PR that touches a dependency manifest, whoever opened it, gets:

- a **sticky comment**, one per PR and edited in place, with a plain-language
  headline and the signals worth weighing;
- a **check** named `depsound`, always concluding `neutral`;
- a workflow **artifact** `depsound-report` holding the report and the bytes
  reviewed: package archives, integrity metadata, diffs and inert file copies.
  `evidence/manifest.json` lists what was kept, with hashes and omissions.

Detection covers version bumps, added dependencies, off-registry redirects and
pinned `uses:` bumps in workflows and composite actions.

If analysis fails, the comment says **analysis incomplete**, so a failed run
reads as a failure rather than approval. A PR with no dependency changes gets
only the check, plus an update to an existing comment so a revert doesn't leave stale findings.

Large reports stay in the artifact, and the comment links to it with a command
to rerun the review locally. The artifact follows the repository's Actions
access and retention settings; private dependencies can put private code in it.
URL credentials are redacted from metadata, but package bytes are kept as-is.

## Security

The design rule: the job that reads PR bytes has a read-only token, and the
job that can write reads only the artifact.

- **What runs is the default branch's.** `workflow_run` executes the default
  branch's `depsound.yml` and action pins, so a PR's edits to them take effect
  only once merged. The trigger does run from the PR, so a PR can edit or
  delete it; that only decides whether a review starts, which a required
  check exposes.
- **The review job treats the PR as data.** It checks out the default branch,
  fetches the PR head as git objects and reads manifests with `git show`.
  depsound analyses the *published* artifacts those manifests name, as hostile
  data. Its token is read-only.
- **The post job only posts.** It holds the write scopes, downloads the
  review's artifact from the same run and writes the comment and check. It
  edits only a Bot-authored comment carrying the depsound markers.
- **The PR comes from the event.** Both jobs look the PR up from the trigger
  run's head repository, branch and commit; the artifact carries only the
  report. If the head has moved on, the run skips and the newer run posts. If
  several open PRs share the head, each is marked incomplete.
- **The binary is verified.** The action downloads a pinned depsound release,
  checks it against `checksums.txt`, then verifies its build-provenance
  attestation against the release workflow, tag and commit, rejecting
  self-hosted builds. For a release without attestations, supply
  `depsound-sha256`.
- **Pin by SHA.** Every `uses:` here pins a full commit SHA. Tags can be
  re-pointed; SHAs can't.

### Single-workflow alternative

The same two jobs also work in one file on `pull_request_target`. GitHub
blocks that trigger on public repositories by default, so it needs an Actions
policy allowing it for that workflow file.

## Inputs

The compute action, [`rvagg/depsound-action`](action.yml):

| Input | Purpose |
|---|---|
| `manifests` | Newline list of manifest and lockfile base names to watch, at any path. Default: `go.mod`, the npm, pnpm and Cargo lockfiles, and `package.json`, `Cargo.toml`, `pnpm-workspace.yaml` as fallbacks. A changed lockfile wins over the declaration beside it. |
| `deps` | Explicit depsound list (`<eco>:<name> <from> <to>`, `<eco>:<name> <version>`, or `redirect <eco>:<name> <target>`). Skips PR detection. |
| `depsound-version` | depsound release to download (default `v0.37.0`, minimum `v0.36.0`). |
| `depsound-sha256` | sha256 of the platform asset. Overrides attestation; required for releases without one. |
| `cooldown` | Days, passed to depsound `--cooldown`. |
| `github-token` | Defaults to the job token, which needs `contents: read` and `pull-requests: read`. |

Outputs: `markdown` (comment body), `title` (check title), `tripped`.

The post action, [`rvagg/depsound-action/post`](post/action.yml), takes only
`github-token`.

New behaviour arrives through Dependabot SHA bumps. Only a new permission or
trigger needs a workflow edit, and that comes with a major version.

## Limitations

- **No lockfile.** Without a committed lockfile (common for npm and Rust
  libraries), detection reads `package.json` or `Cargo.toml`. Each range is
  resolved to one version at review time, direct dependencies only, and the
  report labels the row. pnpm catalog bumps work the same way. `go.mod` is
  always exact.
- **Retention.** Archives already gone at review time can't be recovered, and
  large files can exceed export limits. Check `evidence/manifest.json`.
- **Redirects.** depsound records off-registry declarations but doesn't fetch
  the replacement URLs; uncollected bytes appear as a coverage gap.
- **Fork approval.** GitHub holds a first-time contributor's `pull_request`
  runs for approval, and the review starts only after the trigger completes.
  Approving it also releases the PR's other workflows.
- **Post failures.** `workflow_run` jobs appear in the Actions tab, not the
  PR's checks. A failed post job leaves the PR without a `depsound` check,
  which a required check exposes.
- **github-actions.** `docker://` images and reusable-workflow calls are
  reported as not analysed. Local `./` actions are part of the PR diff.

Every report also lists what depsound didn't assess: reachability, runtime
behaviour, your tests, and provenance where the lookup failed.

## License

Apache-2.0. Copyright 2026 Rod Vagg. See [LICENSE](LICENSE).
