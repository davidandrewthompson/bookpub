# The Clock at Platform Four

How much can a museum label say about a clock that has stopped? This short fictional book gives you two chapters to edit and one editorial decision to examine. You can write and publish proofs entirely by hand.

## Make a first proof

With a compatible BookPub CLI, Node.js and Pandoc 3.1+ installed, run `bookpub build html` from this directory. Open `build/html/index.html`. Change the color of the visitor’s coat in [the second chapter](manuscript/bodymatter/timetable.md.ejs) and rebuild, or use `bookpub dev html`. Notice how even this small edit changes the chapter digest cited by the demonstration decision.

If you prefer a local tool, inspect the pinned dependency in `package.json` and run `npm ci`. Use `./node_modules/.bin/bookpub` for the commands in this guide. Keep the lockfile. Initial installation can need network access. Once provisioned, the example needs no account, key, Git remote or paid service to write, read, review, build HTML or produce a checked EPUB.

| Command | Inspect |
|---|---|
| `node tools/check-book.mjs` | Optional read-only inventory in reading order. See [limits](ARCHITECTURE.md#structural-check). |
| `bookpub build epub` | `build/epub/book.epub` and `build/epub/epubcheck.json`. Follow both links in the navigation. |
| `bookpub build pdf` | `build/pdf/book.pdf`. Requires a working `prince-books` installation. Use `bookpub dev pdf` for the viewer. |

`bookpub build all` includes PDF. Save important proofs outside `build/` and `.bookpub/` before running again.

## Follow one edit

Read [the first chapter](manuscript/bodymatter/platform.md.ejs), then [the second](manuscript/bodymatter/timetable.md.ejs). Follow [the question](development/notes.md) to [the evidence](development/research.md), [the finding](editorial/reviews.md) and [the working decision](editorial/decisions.md). Which piece of evidence would establish that the clock was slow? Compare the old wording with the sentence that survived. The [handoff](development/state.md) keeps the unanswered question open.

For an optional assistant review, give an authorized collaborator [the shared instructions](AGENTS.md) and ask, “Does the selected wording still assert something the timetable cannot establish? Cite both passages, distinguish observation from inference and leave every file unchanged.” The same question works with a human reader.

## Start your book

1. Save the demonstration separately if you want to refer to it. Replace the title, subtitle, description, language and version in `book.config.yml`. Add your author name when wanted. Set your package name independently.
2. Replace both `manuscript/bodymatter/` files and update [the ordered includes](manuscript/contents.md.ejs). Give each new work a fresh ID. Keep the shell, styles and viewer if useful.
3. Replace the fictional brief, outline, notes, research and handoff in `development/` and the demonstration reviews and decisions in `editorial/`. Retire every `DEMO-` reference. Record only actual evidence for your own work. Read [the conventions](ARCHITECTURE.md) and adapt the collaboration rules to your own authority.
4. Inspect the new proof, including its metadata and navigation. Initialize version control yourself if desired. A generated project has no inherited history or ongoing synchronization.

You may copy, modify and redistribute the original sample story, documentation and starter code, including in commercial projects. This permission covers the sample alone. Your own work and the publishing tools retain their separate terms.
