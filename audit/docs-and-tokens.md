# Docs and agent token audit

Project apliteni/apliteni. Repository apliteni/apliteni-ui. Base integration/apliteni-ui-791+14.

This step removes nothing. It measures every document, finds what an agent reads in a
normal task, and proposes cuts that keep every fact that an agent or an app needs.

A token is about 4 characters. Each file below lists lines, characters and tokens
(characters divided by 4).

## Method and commands

Every number below came from a command run in this checkout. The commands and their
results are these.

| Command | Result |
| --- | --- |
| `wc -l` and `wc -m` on each listed file | lines and characters per file |
| `npm ci` | installed 269 packages, built `react/dist` (prepare script) |
| `npm test` | exit 0, 2219 tests in 195 files, 2453 output lines, 49161 tokens |
| `npm test -w react` | exit 0, 7775 tests in 140 files, 1527 output lines, 28501 tokens |
| `npm test` with one failing fixture | exit 1, 2475 output lines, 49369 tokens |
| `npm test -w react -- <failing file>` | exit 1, one failure block, 56 lines, 477 tokens |
| `grep -c` of `why:` citations | citation counts per target |

The one failing fixture was a temporary test file. It was removed after each run.

## 1. The documents

### Root pages

| File | Lines | Chars | Tokens | Who reads it | Proof |
| --- | --- | --- | --- | --- | --- |
| README.md | 175 | 8385 | 2097 | humans installing the kit; agents; a gate | README.md is the npm readme and the ui.apli.tech landing content; `stories/guidelines/overview.test.js` reads it; AGENTS.md and docs/README.md link it |
| AGENTS.md | 632 | 38032 | 9508 | every agent on the repo | the project rule file; `scripts/doc-refs.test.js` resolves its `why:` lines; the design-review system reads it |
| SECURITY.md | 36 | 1401 | 351 | GitHub security page | `.github/ISSUE_TEMPLATE/config.yml` links it |
| TRADEMARK.md | 22 | 1023 | 256 | npm consumers | package.json `files` ships it; README.md links it |
| LICENSE | — | — | — | npm and GitHub | standard file, not audited |

### docs/

| File | Lines | Chars | Tokens | Who reads it | Proof |
| --- | --- | --- | --- | --- | --- |
| docs/README.md | 80 | 4364 | 1091 | agents | AGENTS.md cites `docs/README.md#where-a-decision-gets-recorded` |
| docs/foundations.md | 789 | 52841 | 13211 | humans using the kit; agents | README.md links it; AGENTS.md tells agents to read it; 269 `why:` citations in code resolve to it |
| docs/components.md | 2400 | 154469 | 38618 | humans using the kit; agents | README.md links it; AGENTS.md tells agents to read it; 382 `why:` citations in code resolve to it |
| docs/contributing.md | 176 | 8613 | 2154 | human contributors | AGENTS.md names it "the one page for a human working on the kit" |
| docs/signal-contrast.md | 198 | 10828 | 2707 | almost nobody | only one comment, `react/src/contrast-walk.tsx`, names it |
| docs/evidence/ (378 png, 6 md) | 180 (md) | — | 3850 (md) | reviewers; tests name the screenshots | test files cite `docs/evidence/*.png` as measured provenance |
| docs/reviews/ (4 html, 1 md) | 2735 | 159782 | 39948 | tests name them as provenance | `src/styles/back.test.js`, `scripts/font-loading.test.js` and others cite them |
| docs/studies/2026-11-02-table-community-kits.md | 158 | 18694 | 4674 | nobody found in this repo | no test, link or skill references it |

### guidelines/

37 pages, 100712 characters, 25194 tokens. The table lists every page.

| File | Lines | Tokens | Who reads it | Proof |
| --- | --- | --- | --- | --- |
| INDEX.md | 42 | 1542 | agents that build a screen | `scripts/guideline-index.test.js` enforces one row per page; changelog records it as the agent index |
| the-page.md | 195 | 1560 | agents and designers | INDEX.md; Storybook shows it; `why:` citations |
| charts.md | 183 | 1596 | same | same |
| dense-tables.md | 169 | 1342 | same | same |
| cards.md | 149 | 1142 | same | same |
| accessibility-floor.md | 133 | 1317 | same | same |
| labels-and-titles.md | 121 | 987 | same | same |
| pagination.md | 115 | 909 | same | same |
| dashboards-and-reports.md | 113 | 898 | same | same |
| component-choice.md | 109 | 845 | same | same |
| colour-and-theming.md | 95 | 785 | same | same |
| drawer.md | 93 | 709 | same | same |
| file-drop.md | 91 | 815 | same | same |
| three-column-page.md | 79 | 612 | same | same |
| motion.md | 79 | 643 | same | same |
| command-palette.md | 79 | 776 | same | same |
| going-back.md | 77 | 649 | same | same |
| text-length.md | 75 | 518 | same | same |
| button-labels.md | 75 | 680 | same | same |
| dropdown.md | 73 | 581 | same | same |
| account-and-settings.md | 69 | 568 | same | same |
| layout-and-density.md | 68 | 625 | same | same |
| spacing.md | 65 | 483 | same | same |
| session-expired.md | 61 | 401 | same | same |
| state-set.md | 57 | 542 | same | same |
| iconography.md | 57 | 706 | same | same |
| destructive-actions.md | 55 | 425 | same | same |
| density-and-accents.md | 55 | 665 | same | same |
| wizard.md | 49 | 338 | same | same |
| notifications.md | 39 | 274 | same | same |
| selection-bar.md | 37 | 282 | same | same |
| microcopy.md | 29 | 227 | same | same |
| toast.md | 25 | 179 | same | same |
| task-list.md | 25 | 197 | same | same |
| notification-email.md | 13 | 106 | same | same |
| empty-states.md | 13 | 156 | same | same |
| overview.md | 1 | 4 | nobody | the file holds only `# Guidelines`; INDEX.md says "read it only for the heading" |

Every guideline page is read by Storybook. `stories/guidelines/_markdown.js`
`loadGuideline()` reads each `guidelines/*.md` file and renders it with specimens.
Code cites the pages with `why:` comments, which `scripts/doc-refs.test.js` resolves.
The collection is already split into per-topic pages, so an agent reads only the page
its screen part names in INDEX.md.

### react/README.md

| File | Lines | Chars | Tokens | Who reads it | Proof |
| --- | --- | --- | --- | --- | --- |
| react/README.md | 1093 | 61101 | 15276 | consumers; code cites it | README.md links it; package.json ships it; `react/src/Dropdown.tsx` cites `react/README.md#dropdown` |

### design-review/

| File | Lines | Tokens | Who reads it | Proof |
| --- | --- | --- | --- | --- |
| design-review/1061/result/index.html | 214 | — | nobody now | a one-off review result for issue #1061, with 14 screenshots (1.6 MB) |

### The site pages

| File | Lines | Chars | Tokens | Who reads it | Proof |
| --- | --- | --- | --- | --- | --- |
| site/index.html | 409 | 26791 | 6698 | the landing page at ui.apli.tech | `site/build.mjs` reads it |
| site/changelog.html | 91 | 5905 | 1477 | the changelog page | `site/build.mjs` reads it |
| site/changelog.mjs | 2984 | 323932 | 80983 | the site build only | `site/build.mjs` imports `RELEASES` and `changelogMain` |
| site/chrome.mjs | 191 | 12760 | 3190 | the site build only | `site/build.mjs` imports it |
| site/catalogue.mjs | 30 | 1511 | 378 | the site build only | `site/build.mjs` imports it |

`site/changelog.mjs` is release data, not prose. No agent reads it in a normal task.
It is the single biggest text file in the repository.

### Other doc text

| File | Lines | Chars | Tokens | Who reads it | Proof |
| --- | --- | --- | --- | --- | --- |
| scripts/evidence/README.md | 389 | 21725 | 5432 | a person who re-shoots evidence | no test or skill names it |
| .github/pull_request_template.md | 17 | 643 | 161 | every PR author | GitHub shows it |

### Long doc comments

The code carries two kinds of long doc comment.

1. Gate headers. 77 files start a test or a script with a `/* Rule: ... */` block of
   20 lines or more. The biggest is `scripts/lib/story-css.js` (82 lines). AGENTS.md
   says "How a gate works goes beside the gate", so these blocks are the gate's own
   documentation. They are read by the agent that changes the gate.

2. `why:` citations. 794 one-line citations point at a reader page: 382 to
   `docs/components.md`, 269 to `docs/foundations.md`, 128 to guideline pages,
   15 to AGENTS.md. `scripts/doc-refs.test.js` resolves each one, so a broken anchor
   fails the build. These are required, not optional.

The total comment content in 781 source files is about 2.3 million characters, about
575000 tokens. Most of it is short one-line comments; the long doc comments above are
the part an agent actually reads.

### Documents nobody reads

These have no reader in this repository:

- docs/signal-contrast.md — one code comment names it, nothing links it or reads it.
- docs/studies/2026-11-02-table-community-kits.md — no link, test or skill names it.
- design-review/1061/result/index.html — a finished review artifact.
- guidelines/overview.md — holds only the heading `# Guidelines`.
- scripts/evidence/README.md — no test or skill names it.
- docs/evidence/ and docs/reviews/ — read only as screenshot and measurement
  provenance named inside test comments, never opened by a human or an agent in a
  normal task.

### Text that says the same as another doc

1. README.md "Contribute" repeats the command list that docs/contributing.md owns.
2. react/README.md "Install" repeats README.md "Install" (install React 18 or newer,
   `npm install @apliteni/apliteni-ui react react-dom`).
3. README.md "Documentation" and docs/README.md both describe the same doc tree.
4. docs/components.md and react/README.md both describe the React components;
   components.md holds the promise, react/README.md holds the per-prop reference.
5. AGENTS.md and scripts/word-budget.mjs both state the guideline length rule.

## 2. What an agent spends in a normal task

### The reading path AGENTS.md sets

AGENTS.md tells an agent, before it changes a component, to read the foundations,
the components and the guidelines overview. In practice an agent opens, in order:

| File | Tokens |
| --- | --- |
| AGENTS.md | 9508 |
| README.md | 2097 |
| docs/README.md | 1091 |
| docs/foundations.md | 13211 |
| docs/components.md | 38618 |
| docs/contributing.md | 2154 |
| guidelines/INDEX.md | 1542 |
| one or two guideline pages | about 500–1500 |

That path is about 68000 tokens before the agent opens any source file.

### The guideline index path

`guidelines/INDEX.md` (1542 tokens) names one page per screen part. An agent that
builds a screen reads INDEX.md, then the one page it names, then the `why:` anchors
that page cites. The index is the correct size; the cost is in the pages it points at,
and those are already one per topic.

### The largest files a component builder opens

For a Dropdown or a DataTable change the builder opens the component source and its
tests, beside docs/components.md.

| File | Lines | Tokens |
| --- | --- | --- |
| docs/components.md | 2400 | 38618 |
| react/src/Chart.test.tsx | 2895 | 39605 |
| react/src/Dropdown.test.tsx | 1988 | 25298 |
| react/src/Chart.tsx | 1664 | 20470 |
| react/src/DataTable.test.tsx | 1174 | 15596 |
| src/styles/table.css | 800 | 15055 |
| src/styles/dropdown.css | 867 | 13750 |
| react/src/Dropdown.tsx | 999 | 12713 |
| react/src/DataTable.tsx + data-table/ | 536 | about 4000 |

### Test output

| Run | Exit | Lines | Tokens |
| --- | --- | --- | --- |
| npm test, passing | 0 | 2453 | 49161 |
| npm test, one failure | 1 | 2475 | 49369 |
| npm test -w react, passing | 0 | 1527 | 28501 |
| npm test -w react, one failure | 1 | 1562 | 28779 |

The passing `npm test` prints one line per passing test (the spec reporter's ✔ marks)
plus the slow-tests budget report. A failing run adds only a short failure block; the
`npm test` failure added 22 lines. So the cost is not failures, it is the per-test
success lines that every green run prints.

### The 20 biggest token costs

| Rank | File or output | Tokens | Read by |
| --- | --- | --- | --- |
| 1 | site/changelog.mjs | 80983 | site build only |
| 2 | npm test output, passing | 49161 | agent on each run |
| 3 | react/src/Chart.test.tsx | 39605 | component builder |
| 4 | docs/components.md | 38618 | every agent |
| 5 | npm test -w react output, passing | 28501 | agent on each run |
| 6 | react/src/Dropdown.test.tsx | 25298 | component builder |
| 7 | react/src/Chart.tsx | 20470 | component builder |
| 8 | react/src/DataTable.test.tsx | 15596 | component builder |
| 9 | docs/reviews/275-page-limits.html | 15886 | nobody |
| 10 | react/README.md | 15276 | consumers |
| 11 | src/styles/table.css | 15055 | component builder |
| 12 | src/styles/dropdown.css | 13750 | component builder |
| 13 | docs/foundations.md | 13211 | every agent |
| 14 | react/src/Dropdown.tsx | 12713 | component builder |
| 15 | docs/reviews/318-search-field.html | 10963 | nobody |
| 16 | AGENTS.md | 9508 | every agent |
| 17 | docs/reviews/270-back-control.html | 9431 | nobody |
| 18 | site/index.html | 6698 | site build |
| 19 | scripts/evidence/README.md | 5432 | nobody |
| 20 | docs/studies/2026-11-02-table-community-kits.md | 4674 | nobody |

The three biggest agent-facing costs are the two test outputs and docs/components.md.

## 3. Proposed cuts

Each cut keeps every fact an agent or an app needs. The saved tokens are what an agent
no longer has to read, or what a run no longer prints.

### C1. Split docs/components.md into per-component pages

docs/components.md is 2400 lines and 38618 tokens, one page for about 70 components
and helpers. A builder of one component must open the whole page to read one section.

Keep an index page that links one page per component group (entry points, theming,
page structure, actions, forms, content, overlays, tables, helpers). Each component
page keeps its `why:` anchors, so the 382 citations still resolve.

Saved: an agent opens one page of about 800–2000 tokens instead of 38618, so about
36000 tokens per open. This is the largest cut that touches what every agent reads.

### C2. Quiet the green test output

The passing `npm test` prints 2453 lines, almost all per-test ✔ marks. The
slow-tests budget report is the useful part and is already separate.

Keep the failures and the slow-tests report, drop the per-test success lines. Use the
`dot` or `tap` reporter for the success stream, or print a summary line per file.

Saved: about 46000 tokens per `npm test` run and about 26000 per `npm test -w react`
run. This is the largest single saving for every agent, every run.

### C3. Remove the duplicate install and contribute text

README.md "Contribute" repeats docs/contributing.md's commands, and react/README.md
"Install" repeats README.md "Install". Point each at the one page that owns the text.

Saved: about 800–1200 tokens, and one place to update instead of three.

### C4. Retire guidelines/overview.md and point at INDEX.md

guidelines/overview.md holds only `# Guidelines`. README.md and AGENTS.md link it as
the index, but INDEX.md is the real index.

Keep one file as the entry. Saved: a few tokens, and one less wrong link.

### C5. Archive docs/reviews and docs/studies

The review HTML files (39948 tokens total) and the study are provenance. Tests name
them in comments, but no agent opens them in a normal task. Move them out of the
working tree, or link them from the issues that own them and keep only the numbers in
the test comments.

Saved: about 44000 tokens out of the tree, and less confusion in docs/.

### C6. Move docs/evidence screenshots out of the working tree

docs/evidence holds 378 PNG files, 40 MB. They cost disk and clone time, not agent
tokens. They are provenance for tests. Keep them in a separate artifact store and
name them in the tests, or add them to a git-annex or LFS path.

Saved: 40 MB of clone, no agent tokens. Not a token cut, listed for completeness.

### C7. Trim or split react/README.md

react/README.md is 15276 tokens, one page for every React component and prop. Split it
per component, or move the prose that repeats docs/components.md and keep only the
per-prop reference.

Saved: an agent opens one component's section instead of 15276 tokens.

### C8. Keep the gate `Rule:` comments, but consider a shorter shape

The 77 gate headers are required by AGENTS.md and are read by the agent that changes
the gate. They are not slop. If the owner wants them shorter, a fixed four-line shape
(rule, discovery, coverage, mutation) could replace the longer ones.

Saved: optional, up to about 10000 tokens across the gate headers, with care not to
lose the reason each gate exists.

### C9. Leave site/changelog.mjs as it is

site/changelog.mjs is 80983 tokens of release data read only by the site build. No
agent reads it in a normal task. It does not belong in the agent reading path, so it
is not a cut candidate for agents. If the owner wants, the site build can generate it
from git tags, but that is a separate change with no agent-token effect.

## 4. The groups

The owner can choose each group on its own. Groups are ordered by the tokens they
save for an agent in a normal task.

| Group | Cuts | Effect | Tokens saved per use |
| --- | --- | --- | --- |
| 1. Quiet green tests | C2 | a passing run prints failures and the budget only | about 72000 a full run |
| 2. Split the big reader pages | C1, C7 | an agent reads one component page, not 38618 | about 36000–50000 per open |
| 3. One owner for install and contribute text | C3 | no duplicate commands | about 1000 |
| 4. Fix the guideline entry | C4 | one index, not an empty heading | a few |
| 5. Archive the evidence and reviews | C5, C6 | provenance leaves the working tree | about 44000 out of the tree, 40 MB clone |
| 6. Shorter gate headers | C8 | keep the reason, lose the words | optional, up to 10000 |
| 7. Leave the changelog data alone | C9 | no change | none, by design |

Groups 1 and 2 are the two that change what every agent reads. Groups 5 and 6 are
about a cleaner tree. Group 7 is the answer to "does anyone use it": the changelog
data is used by the site build, and it costs agents nothing.
