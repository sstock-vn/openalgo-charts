---
name: standards-spec-review
description: "Review the changes since a fixed point (commit, branch, tag, or merge-base) along three axes: Standards (does the code follow this repo's documented coding standards?), Spec (does the code match what the originating issue/spec asked for?) and Security (does the change open a vulnerability? via /security-review). Runs the reviews in parallel sub-agents and reports them side by side. Use when the user wants to review a branch, a PR, work-in-progress changes, or asks to \"review since X\"."
---

Three-axis review of the changes since a fixed point the user supplies:

- **Standards**: does the code conform to this repo's documented coding standards?
- **Spec**: does the code faithfully implement the originating issue / spec?
- **Security**: does the change open a vulnerability? Claude Code's built-in `/security-review` answers this one.

The axes run as **parallel sub-agents** so they don't pollute each other's context, then this skill aggregates their findings. Start every sub-agent with a fresh context window.

The review reports and never edits. It does not run the gates either: `CONTRIBUTING.md` (Choose the relevant checks) says which ones a change needs, so name them in the report when the diff calls for them.

## Process

### 1. Pin the fixed point

Whatever the user said is the fixed point (a commit SHA, branch name, tag, `HEAD~5`, etc.). For a PR, use its base. For "this branch" or "my changes", use `origin/sstock`, where feature branches merge before `sstock` goes to `master`, and say so. Otherwise ask.

Run from the repo root. The diff is every tracked change since the merge-base, uncommitted ones included, plus the untracked files:

```bash
git diff --merge-base <fixed-point> -- . ':(exclude)dist' ':(exclude)bun.lock' ':(exclude)package-lock.json' \
  ':(exclude)tests/fixtures/saved-documents' ':(exclude)benchmarks/releases.json'
git ls-files --others --exclude-standard
git log <fixed-point>..HEAD --oneline
```

The exclusions are generated or measured files. `dist` is committed on release branches only.

For a PR that isn't checked out, `git fetch origin pull/<n>/head`, diff `origin/<base>...FETCH_HEAD` with the same exclusions, and have the sub-agents read files with `git show <sha>:<path>`, since the working tree is another branch.

Before going further, confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty. A bad ref or empty diff should fail here, not inside three parallel sub-agents.

### 2. Identify the spec source

Look for the originating spec, in this order:

1. A path or issue number the user passed as an argument.
2. The PR body and its comments, and GitHub issue references in the branch name, the commit messages (`#123`, `Refs #123`) or the PR body. Read them, comments included, with whatever GitHub access the session has: `gh issue view <n> --repo sstock-vn/sstock-charts --comments` (`gh pr view` for a PR), or the GitHub MCP tools. In `address PR #123 review`, the number is a PR, so its review comments are part of the spec.
3. The spec in the host repo: this repo keeps no spec folder, and work done for SStock is specified in `sstock-vn/stockdata` under `_specs/`. When this checkout is the `vendor/openalgo-charts` submodule, that is `../../_specs/` (index: `../../_specs/README.md`). Read `plan.md` beside a spec for what this phase covers.
4. If nothing is found, ask the user where the spec is. If they say there isn't one, the **Spec** sub-agent will skip and report "no spec available".

When a spec and its issue both exist, pass both.

### 3. Identify the standards sources

List the ones that apply to the files in the diff:

- `CLAUDE.md`: always. It holds the writing rules, the UI standard for host chrome, the surfaces a change has to update and the traps already met.
- `CONTRIBUTING.md`: always. Its sections on documentation, API contracts, agent skills and typed errors say what a change has to update with it.
- `ARCHITECTURE.md`: the sections on the modules the diff touches, for the tier boundaries and invariants.
- `COMPATIBILITY.md`: when the diff changes an exported name, a type, a saved document or a default.
- `.github/skills/openalgo-charts/references/`: the pages on the public API the diff changes, which have to describe it as it now is.

On top of whatever the repo documents, the Standards axis always carries the **smell baseline** below: a fixed set of Fowler code smells (_Refactoring_, ch.3) that applies even when a repo documents nothing. Two rules bind it:

- **The repo overrides.** A documented repo standard always wins; where it endorses something the baseline would flag, suppress the smell.
- **Always a judgement call.** Each smell is a labelled heuristic ("possible Feature Envy"), never a hard violation. Like any standard here, skip anything tooling already enforces: ESLint with its tier rules, `tsc`, the cycle, unused-export, compatibility, line, function and size limits, and the skills coverage.

Where this repo already overrides the baseline:

- **Shotgun Surgery** is expected where a public change has to reach its types, tests, `CHANGELOG.md`, the skill references and the website in step. There, the finding is a place that was missed.
- **Duplicated Code** across two tiers can be deliberate: a tier reaches another only through its public entry, and a shared helper goes in `src/helpers/`. Within a tier, look for the existing copy outside the diff too.
- **Primitive Obsession** doesn't cover the string unions of the public options, which are the API's style.

Each smell reads *what it is* → *how to fix*; match it against the diff:

- **Mysterious Name**: a function, variable, or type whose name doesn't reveal what it does or holds. → rename it; if no honest name comes, the design's murky.
- **Duplicated Code**: the same logic shape appears in more than one hunk or file in the change. → extract the shared shape, call it from both.
- **Feature Envy**: a method that reaches into another object's data more than its own. → move the method onto the data it envies.
- **Data Clumps**: the same few fields or params keep travelling together (a type wanting to be born). → bundle them into one type, pass that.
- **Primitive Obsession**: a primitive or string standing in for a domain concept that deserves its own type. → give the concept its own small type.
- **Repeated Switches**: the same `switch`/`if`-cascade on the same type recurs across the change. → replace with polymorphism, or one map both sites share.
- **Shotgun Surgery**: one logical change forces scattered edits across many files in the diff. → gather what changes together into one module.
- **Divergent Change**: one file or module is edited for several unrelated reasons. → split so each module changes for one reason.
- **Speculative Generality**: abstraction, parameters, or hooks added for needs the spec doesn't have. → delete it; inline back until a real need shows.
- **Message Chains**: long `a.b().c().d()` navigation the caller shouldn't depend on. → hide the walk behind one method on the first object.
- **Middle Man**: a class or function that mostly just delegates onward. → cut it, call the real target direct.
- **Refused Bequest**: a subclass or implementer that ignores or overrides most of what it inherits. → drop the inheritance, use composition.

### 4. Spawn the sub-agents in parallel

Issue all the sub-agent calls together, in the foreground, and aggregate the reports they return. In Claude Code, use `general-purpose` agents. Tell each to read only, with no edits, commits or GitHub comments.

**Standards sub-agent prompt** should include:

- The diff and untracked-file commands from step 1, exclusions included, and the commit list.
- The list of standards-source files you found in step 3, **plus the smell baseline from step 3** pasted in full (the sub-agent has no other access to it).
- The brief: "Report, per file/hunk where relevant, (a) every place the diff violates a documented standard: cite the standard (file + the rule); and (b) any baseline smell you spot: name it and quote the hunk. Distinguish hard violations from judgement calls: documented-standard breaches can be hard, but baseline smells are always judgement calls, and a documented repo standard overrides the baseline. Skip anything tooling enforces. Read a rule before citing it, and read the code around a hunk, comments included, before flagging it: a comment often records the decision. Give `file:line` for each finding. List findings only, with no preamble or restated diff."

**Spec sub-agent prompt** should include:

- The diff and untracked-file commands from step 1, exclusions included, and the commit list.
- The paths or fetched contents of the spec, issue and plan.
- The brief: "Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong. Quote the spec line and give `file:line` for each finding. A later amendment, status banner or issue comment replaces the text it amends, and work the plan leaves to a later phase is not missing. List findings only, with no preamble or restated diff."

If the spec is missing, skip the Spec sub-agent and note this in the final report.

**Security sub-agent prompt** should include:

- The diff and untracked-file commands from step 1, exclusions included, and the commit list.
- The brief: "Invoke the `security-review` skill with the Skill tool and follow it, keeping its severity and confidence rules. It picks its own diff, the current branch against `origin/HEAD`, so match it to the commands above: drop findings outside that diff, and review by the same rules any part of it the skill didn't cover (uncommitted or untracked files, another base, a PR that isn't checked out). If the skill isn't available, review the diff yourself for exploitable vulnerabilities the change introduces, and say so on the first line. Give `file:line`, severity, the exploit scenario and the fix for each finding. List findings only, with no preamble or restated diff."

If the diff touches only prose (specs, docs), skip the Security sub-agent and note this in the final report.

### 5. Aggregate

Present the reports under `## Standards`, `## Spec` and `## Security` headings, verbatim or lightly cleaned. Do **not** merge or rerank findings, because the axes are deliberately separate (see _Why separate axes_). Write in the language the user is using, and keep code, paths and quotes as they are.

End with a one-line summary: total findings per axis, and the worst issue _within each axis_ (if any). Don't pick a single winner across axes: that's the reranking the separation exists to prevent.

## Why separate axes

A change can pass one axis and fail another:

- Code that follows every standard but implements the wrong thing → **Standards pass, Spec fail.**
- Code that does exactly what the issue asked but breaks the project's conventions → **Spec pass, Standards fail.**
- Code that is clean and does what was asked but puts a host's text into the page as markup → **Standards and Spec pass, Security fail.**

Reporting them separately stops one axis from masking another.
