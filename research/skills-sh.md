# skills.sh field guide for Claude Code users and maintainers

Researched 2026-12-20 · macOS · Node.js 26.15.1 · skills CLI 1.11.0

[Companion article](../src/posts/skills-sh.mdx) · [Directory](https://skills.sh/) · [CLI source](https://github.com/vercel-labs/skills) · [Claude Code reference](https://code.claude.com/docs/en/skills) · [Portable specification](https://agentskills.io/specification)

## Start with the moving parts

Follow one UI review from discovery to execution. A maintainer publishes a Git repository containing a review procedure and a checklist. The directory helps a developer find it. The CLI retrieves those files and makes them available to the developer's chosen agent. Claude Code reads the procedure in a project, opens the relevant checklist, and inspects the requested source file. The developer checks the findings. Each step has its own failure modes.

| Layer | What it owns | What to inspect |
| --- | --- | --- |
| [Agent Skills format](https://agentskills.io/specification) | A convention for packaging instructions and resources | Folder name, YAML metadata, Markdown body, referenced files |
| [skills.sh](https://skills.sh/docs) | Discovery, install activity, publisher links, packs and audit results | Exact owner, repo, skill and linked source |
| [npm and npx](https://docs.npmjs.com/cli/v11/commands/npx/) | Resolve and execute the installer, optionally from npm's cache | Package name, version and npm's execution prompt |
| [Vercel's skills CLI](https://github.com/vercel-labs/skills/blob/main/docs/commands.md) | Source resolution, selection, placement, updates, restoration and removal | Agent ID, scope, configuration, filesystem and lockfile |
| [Claude Code](https://code.claude.com/docs/en/skills) | Discovery, context, invocation and actual tool use | Slash menu, applicable instructions, permissions and output |

An agent can use a locally authored folder without skills.sh. Installing a folder does not train the model or provision credentials. A procedure can explain how to operate a database tool, but the environment still has to provide that tool and an authorized connection.

## Picking the right mechanism

- **One prompt** works for a one-off request. Save a skill when you keep repeating a procedure or want the same review criteria across a team.
- **[CLAUDE.md](https://code.claude.com/docs/en/memory)** carries persistent project guidance such as the test command. A skill carries a task-specific procedure such as how to investigate a flaky test. Keep the project instructions short enough to apply broadly.
- **[MCP](https://code.claude.com/docs/en/mcp)** connects Claude to tools and data. A skill can describe when to use a connected service, how to interpret the response and when to stop. Check each dependency separately.
- **[Claude Code plugins](https://code.claude.com/docs/en/plugins)** distribute capabilities together, including skills, hooks and servers. A skills.sh pack groups skills. A plugin may have additional runtime behavior.
- **Tests and linters** enforce repeatable checks. A skill helps the agent choose checks and explain results. Keep a deterministic CI gate for rules that must always hold.

## Discover and evaluate

Start with the task, then narrow by publisher. Browse the [homepage](https://skills.sh/), topics, official listings and recent activity. The leaderboard uses CLI installation signals. An install count cannot tell you how often a procedure succeeded, what permissions it used, or whether it works in your stack. Compare two candidates by asking each to review the same fixture.

```bash
npx skills@1.11.0 find web-design-guidelines --owner vercel-labs
npx skills@1.11.0 add vercel-labs/agent-skills --list
```

The first searches the catalog. The second inspects a particular source and can download material for discovery without installing skills. The search returned multiple same-named results even within that owner. Record all three identifiers. In this instance the [listing](https://skills.sh/vercel-labs/agent-skills/web-design-guidelines) links to the repository `vercel-labs/agent-skills` and the skill `web-design-guidelines`.

**Read the implementation.** The listing overview described a network fetch. The [tested SKILL.md](https://github.com/vercel-labs/agent-skills/blob/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/web-design-guidelines/SKILL.md) instead directs the reviewer to a versioned [local rules file](https://github.com/vercel-labs/agent-skills/blob/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/web-design-guidelines/references/command.md). An offline rules file improves reproducibility but requires an update to pick up new guidance. Always compare the listing, selected revision and installed files.

### Trust and privacy

1. Review the repository history, ownership, license and exact revision. Inspect scripts, nested references, dependencies, dynamic shell commands and outbound URLs. An instruction in Markdown can influence a tool-using agent even when there are no executable files.
2. Consult the [audit dashboard](https://skills.sh/audits). Gen Agent Trust Hub, Socket and Snyk report different signals. Look at findings individually, especially when providers disagree. A missing scan leaves uncertainty. Check which revision was evaluated when available.
3. Use a disposable project with synthetic input and minimal credentials for first use. A project-scoped installation limits discovery, **not filesystem or network access**. Review [Claude's permission settings](https://code.claude.com/docs/en/permissions) separately. Leave approval prompts on while evaluating.
4. The [site's CLI page](https://skills.sh/docs/cli) and [CLI telemetry notes](https://github.com/vercel-labs/skills/blob/main/docs/troubleshooting.md#telemetry) describe data collection at different levels of detail. The latter distinguishes confirmed public GitHub sources from other remotes. Treat repository identifiers and file metadata as potentially sensitive. Check the implementation and organizational policy before using private sources.
5. `DISABLE_TELEMETRY=1` or `DO_NOT_TRACK=1` disables telemetry **and CLI audit requests** according to the CLI maintainers. This does not turn the CLI into an offline tool. npm, search and repository downloads can still contact services. If opting out, review the source and available audits independently.

## Reproduce the install

Start in an empty directory with Git, Node.js and npm. Use a shell that supports backslash line continuations. Review the publisher and installer before accepting either prompt. A full commit fixes the skill contents independently of the npm package version.

```bash
git init
npx skills@1.11.0 add vercel-labs/agent-skills@18e8440f8e9eebe072fe1617bf19af957e942a97 \
  --skill web-design-guidelines --agent claude-code --project
npx skills@1.11.0 list --agent claude-code
cat .claude/skills/web-design-guidelines/SKILL.md
cat skills-lock.json
```

| Choice | Effect and trade-off |
| --- | --- |
| `--agent claude-code` or `-a claude-code` | Explicitly select the host. This avoids depending on auto-detection or remembered choices. See the [agent matrix](https://github.com/vercel-labs/skills/blob/main/docs/agents.md) before targeting several hosts. |
| `--project` versus `--global` | Claude reads project skills under `.claude/skills/` and personal skills under `~/.claude/skills/`. Use global scope for personal conventions you want across repositories. |
| `--skill` or `-s` | Select a named skill from a repository. Quote shell globs. Prefer a single explicit name until you understand the collection. |
| `--copy` versus `--symlink` | A copy can work where links are unavailable. Linked agents share a target and therefore share edits. Inspect actual placement after installation. |
| `--yes` | Skips installer confirmations. Reserve it for reviewed, scripted inputs. npm's own prompt is separate. |
| `--no-config` | Isolate a configuration issue. Normal configuration may include `skills.config.yaml` and `~/.config/skills/config.yaml`. Inspect `npx skills@1.11.0 config --help` before changing team defaults. |

The [command reference](https://github.com/vercel-labs/skills/blob/main/docs/commands.md) covers GitHub shorthand, full Git URLs, subdirectories, local paths, other supported hosts and options for discovery. A repository can contain many skills. A tag or commit after the repository selects a revision. A name after `--skill` selects a procedure within it. For a one-off inspection, `npx skills@1.11.0 use vercel-labs/agent-skills@web-design-guidelines` produces prompt material without a persistent install. Read it before passing it to an agent.

## What Claude actually loads

The [format specification](https://agentskills.io/specification) recommends progressive disclosure. Discovery exposes the name and description. Selection loads the full instructions. The agent can then open supporting material when the task requires it. Long reference documents belong in separate files with explicit instructions about when to read them. If a critical rule exists only in an unreferenced appendix, the agent may never see it.

From the project root, start `claude`. Inspect `/skills` and ask for `/web-design-guidelines search.html`. This requests an explicit review. Compare that with a fresh session prompted only to review the same file for accessibility. The second test probes whether the description leads Claude to choose the skill. Confirm the tool trace or ask which files it read. A plausible answer alone cannot establish that a skill ran.

[Claude-specific controls](https://code.claude.com/docs/en/skills) include `disable-model-invocation: true` for procedures only a human should start and `user-invocable: false` for background guidance hidden from the slash menu. Avoid enabling both for a normal review skill. Claude also supports arguments such as `$ARGUMENTS`, tool permissions and delegated execution. Keep these extensions distinct from the portable format when targeting multiple agents.

### A small evaluation with a control

```html
<button type="button">
  <span aria-hidden="true">🔍</span>
</button>
```

- **Positive case.** The icon is hidden from the accessibility tree and the button has no name. Expect a file and line pointing to the button and a concrete naming suggestion.
- **Negative control.** Add `aria-label="Search"` to the button. Run the same review again. The missing-name report should disappear. A different valid finding does not invalidate the test.
- **Routing control.** Ask for a summary of an unrelated text file in a clean session. Check that Claude does not apply the UI checklist.
- **Independent check.** Inspect the accessibility tree. Chrome exposed an unnamed button first and a button named Search after the change. This verifies the example, not an entire accessibility audit. See [MDN's accessible naming guidance](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-label).

For comparisons, record model, CLI and skill revisions, fixture, prompt, observed file reads, correct findings, false positives and unintended edits. Repeat in fresh sessions. Keep the skill only if it improves results enough to justify its extra context and permissions.

## Maintain a team installation

```bash
npx skills@1.11.0 check --project
npx skills@1.11.0 install --dry-run --agent claude-code
npx skills@1.11.0 install --frozen-lockfile --agent claude-code
```

`check` looks for drift and updates. A nonzero exit can also indicate a source that could not be checked. Read the message before treating it as a failed build. `install` with no package restores the project lock. Frozen mode rejects changes to the lockfile. In the tested version, a Git entry recorded the source, skill path, resolved commit and computed content hash. A full revision pin also produced a `ref` field. A content hash helps detect changes but cannot tell you that the selected content is trustworthy.

Choose a sharing policy deliberately. Either review and commit the actual skill files with any link targets, or version the lockfile and document a restore step for fresh clones. Never commit a link that depends on a directory only present on your laptop. Test the chosen flow in a clean checkout and review the resulting Git diff.

```bash
# For a tracked branch, review an update in a working branch.
npx skills@1.11.0 update web-design-guidelines --project
git status --short
git diff -- skills-lock.json

# To remove the project installation for Claude Code
npx skills@1.11.0 remove web-design-guidelines --agent claude-code
```

An intentional commit pin should change through a reviewed revision selection. Restore a known-good lock and corresponding files to roll back. Check for local edits before replacing anything. `update --discover` can introduce additional upstream skills and `--prune` can remove deleted ones. Review those changes separately. `sync` solves a different problem by exposing skills shipped with installed npm dependencies. Re-run it after dependency changes, particularly for copies. [Lifecycle reference](https://github.com/vercel-labs/skills/blob/main/docs/commands.md)

## Author, distribute and automate

Start small with `npx skills@1.11.0 init review-controls`. A minimal reusable procedure could live in `skills/review-controls/SKILL.md`.

```markdown
---
name: review-controls
description: Review HTML buttons and form controls for missing accessible names. Use for accessibility reviews of HTML files.
---

Read the requested files without editing them.
For each control, identify the text or attribute supplying its accessible name.
Report file, line, evidence and one suggested correction.
If a name depends on runtime content, flag it for browser verification.
```

Use a matching folder and name, lowercase letters and digits with single internal hyphens, up to 64 characters. Keep the description within 1,024 characters and include realistic triggers. Use `references/` for longer rules, `assets/` for templates and `scripts/` for repeatable operations. Document dependencies, input, output, failure cases and side effects. See the [specification](https://agentskills.io/specification) and [discovery paths](https://github.com/vercel-labs/skills/blob/main/docs/creating-skills.md).

Test discovery locally with `npx skills@1.11.0 add . --list` from the source repository. Publish reviewed files to an accessible repository and try the remote form from a separate scratch project. Share the precise install command. Direct installs can work before a listing appears. The [leaderboard](https://skills.sh/docs) depends on installation signals. No listing or ranking guarantee follows from pushing a commit. Discovery exclusions such as `metadata.internal` do not make a public file private.

For this portfolio, [agent-skills](https://github.com/johnbuhay/agent-skills) hosts source and the [Skills site](https://johnbuhay.github.io/skills/) consumes a release index. That release workflow is independent of skills.sh. To inspect what the CLI can discover directly, run `npx skills@1.11.0 add johnbuhay/agent-skills --list`. The remote listing returned `api-and-rfc-design`, `crisp-and-lucid` and `personal-brand` in this test.

### Packs

[Skills packs](https://skills.sh/docs/packs) collect skills behind a single install URL. A creator signs in with Vercel and can connect GitHub for imports. Recipients can install using `npx skills add https://skills.sh/p/<pack-id>` after replacing the placeholder. Treat the link as shareable. Anyone with it can access the unlisted pack, so do not upload confidential procedures on the assumption that unlisted means private. Review the whole collection. Check membership again after changes instead of assuming updates remove old entries. A deleted link cannot recall copies already installed.

### Two programming interfaces

The [npm library](https://github.com/vercel-labs/skills/blob/main/docs/api.md) handles local workflows such as agent detection, source resolution and installation. A program using `resolveSource` must clean up temporary resources according to the library contract. Pin the library version, restrict selectable sources and avoid silently installing user-submitted URLs.

The [skills.sh HTTP API](https://skills.sh/docs/api) provides catalog data. The following table maps each documented GET route to its use.

| Path | Typical use |
| --- | --- |
| `/api/v1/skills` | Page through leaderboard data |
| `/api/v1/skills/search` | Search with `q` and optionally narrow by `owner` |
| `/api/v1/skills/curated` | Retrieve the curated set |
| `/api/v1/skills/{source}/{skill}` | Inspect one entry and its files |
| `/api/v1/skills/audit/{source}/{skill}` | Retrieve provider findings |

The API documents Vercel OIDC bearer authentication. A request without credentials to the leaderboard returned `authentication_required` in this test. For a Vercel application, resolve the token inside the server request through `@vercel/oidc`. Never put it in static browser JavaScript. Respect response limits, honor `Retry-After` on 429 responses, and cache only data appropriate to share. A static GitHub Pages site should keep using its generated index unless a server-side integration is justified.

## Troubleshooting by symptom

| Symptom | First check |
| --- | --- |
| CLI search finds a skill but the repository list does not | Compare owner, source revision, discovery path and frontmatter. The index may reflect another revision. |
| CLI list succeeds but Claude cannot see it | Check the working directory, selected agent, scope, name, symlink target and `/skills`. Start a new session to isolate stale context. |
| Explicit invocation works but natural language misses | Test a narrower description with concrete trigger phrases and check invocation settings. |
| Reviewer asks for credentials unexpectedly | Stop the task and inspect referenced files, shell hooks and remote dependencies before granting access. |
| A teammate gets different rules | Compare CLI version, lock entry, installed files, global skills and any live network references. |
| A retired skill keeps influencing responses | Check other scopes, plugins, synced skills and previous session context. Test again in a fresh session. |

## Evidence and limitations

I tested in an isolated temporary home and Git project, with CLI telemetry disabled. I ran search, repository listing, project installation with explicit Claude targeting, a separate commit-pinned install, inventory, project check, dry-run restore, a real frozen restore from a copied lockfile, and removal. The automated test used `-y` for the selected install and removal. The tutorial keeps confirmation prompts. No skill was installed into the portfolio project or the user's personal Claude configuration.

The initial single-agent install created a directory directly under `.claude/skills/`. Frozen restoration into a separate directory created a link to `.agents/skills/`. After removal the initial project retained a version 2 lockfile with an empty skills map. These are observations for CLI 1.11.0. Inspect your own files rather than relying on one layout.

Claude Code was unavailable on this machine. The slash commands and routing behavior follow Anthropic's documentation. No model response is presented as measured. The button names were checked in Chrome. Authenticated HTTP requests, live pack creation, global installation and publication to skills.sh were outside this experiment. Documentation and remote repositories can change independently of the tested binaries.
