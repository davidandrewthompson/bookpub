# How this book is assembled and reviewed

## Write and arrange

BookPub reads `book.config.yml` and executes the selected pipeline from the project root. Shared publication values live in `global.meta`. A pipeline may override individual keys. A book’s edition is independent of the package version. The stock EJS entry is [the document shell](manuscript/index.md.ejs). It handles layout, includes [the reading order](manuscript/contents.md.ejs) once and leaves each part’s heading and words in its own file.

Add a chapter by creating a file with one first-level heading, then adding one line such as `<%- include('./bodymatter/crossing.md.ejs') %>`, separated by blank lines from other includes. Reorder the lines to reorder the book. Only the active list selects top-level parts. The outline may propose a future arrangement. Nothing is selected by directory order.

The filename without `.md.ejs` is a stable ID. Start with a lowercase letter and use lowercase letters, digits and internal hyphens. Keep IDs unique across all parts. Retitling keeps the ID but changes the bytes and possibly the rendered anchor. Check links. Record predecessors for intentional splits, merges or ID changes. Never reuse a retired ID for unrelated work. Add front matter, back matter or scene directories only when used.

A format renders a selection. An edition changes the selection or order. For multiple editions, explicitly select one known partial per edition, reject unknown editions and retire any duplicate writable sequence. Preserve source identities. Include a nested scene at an explicit point in its parent. An unplaced draft stays out of the proof. Such extensions require additional review beyond the starter checker.

## Structural check

`node tools/check-book.mjs` reads text without executing EJS. It checks the supplied shell’s limited expression forms, literal ordered includes, allowed areas, stable IDs and targets. Exit 0 means consistent within that scope. Exit 1 identifies a defect. Exit 2 means coverage is incomplete, for example because of a computed include or a nested scene. Review all diagnostics. It cannot verify arbitrary code, rendered text or human consent. BookPub builds independently.

## Find the authority

| Question | Primary evidence |
|---|---|
| What is intended? | [Brief](development/brief.md) for purpose, reader and authority. [Outline](development/outline.md) for objectives by ID. |
| What did the author submit? | [Notes](development/notes.md) with date, source, placement and disposition. Keep original words distinct from a summary. |
| What supports a claim? | [Research](development/research.md) with a locator, evidence type, limits and unanswered questions. |
| What was reviewed? | [Findings](editorial/reviews.md) with target revision, passage, effects, alternatives and disposition. |
| What was approved? | [Decisions](editorial/decisions.md) with explicit human assent, scope, evidence and supersession. A claim index may point here. |
| What is current? | Compare the dated [handoff](development/state.md) with actual files, open notes, decisions and live changes. |
| What will the reader get? | Selected sources and included parts at the stated revision, plus the actual inspected artifacts. |

## Work through a change

1. Record a dated note, its original source and the question it raises. Capture grants no editing authority. Defer, reject or adopt the idea explicitly.
2. Review the exact source against its objective. A developmental review asks what changes for the reader. A line edit asks what an individual sentence implies. A continuity review compares chronology and established claims. A research review tests the evidence. State a plausible alternative interpretation and record omissions. A single reader may perform several reviews.
3. Prepare a candidate only within authorized scope. Retain the old text or its retrievable revision. Compare the actual changes and note affected dependencies. An issue can track the task. A merge or closed issue alone grants no approval.
4. Record each consequential human decision with an ID, person, date, action, subject, scope, evidence of assent, revision and limits. Use an earlier commit plus path, or SHA-256 of exact source bytes plus path. For an assembly, include the ordered identities and hashes of the parts. Reference an earlier ruling explicitly when superseding it. Fictional `DEMO-` records never count.
5. Refresh the handoff with the comparison point, changed files and unresolved work. For a periodic review, compare two named revisions and the available inbox. Report unread sources. Retain unresolved findings even if a different task is complete.

A note alone changes no proof. A changed passage reopens the affected textual decision. Changing a child scene reopens the parent assembly’s coverage. Reordering unchanged chapters preserves scoped text decisions and requires a new review of sequence. A style, renderer or dependency change requires inspection of affected outputs. Resolve conflicting evidence with the responsible human. Keep both witnesses.

## Review a release

A proof can be incomplete. Before calling it ready, the responsible human checks the selected edition and ordered dependencies, exact source revision, open findings and exceptions, relevant working approvals and any separate canon decisions. Inspect each format, its navigation, assets and reader text. Look for material that should remain private. A checked EPUB needs a passing report for that file.

Store the reviewed files outside disposable output directories. Record their digests and the human’s exact release authorization, formats, purpose and distribution limits. A changed artifact cannot inherit a byte-specific approval. Missing, stale, disputed or sample evidence leaves the corresponding decision open. A project needing an enforced release gate can add its own without changing ordinary proofs.

## Extend carefully

Keep one source for each decision. A continuity ledger, specialist role, optional provider adapter, editor task or pull request can link to it. A provider adapter points to [the shared instructions](AGENTS.md). Removing it leaves manual review and publishing intact. Allowlist material before creating any review packet. Identify the revision, changed state and omissions. Sharing needs separate authorization. Inspect executable EJS, local stages, theme files and resource paths before running a new source. Ignore rules alone cannot protect a confidential file.
