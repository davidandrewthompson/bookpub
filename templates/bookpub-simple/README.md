# BookPub Simple

Write a report in one file. Open `manuscript/index.md.ejs`, keep the HTML shell and title expression, and replace the sample sections with Pandoc Markdown. Set the title, subtitle and author in `book.config.yml`. Leave blank lines around blocks.

With the compatible BookPub CLI, Node.js and Pandoc 3.1+ installed, run `bookpub build html` from this directory. Open `build/html/index.html`. Try `bookpub dev html` for live updates. For a checked EPUB run `bookpub build epub` and inspect `build/epub/book.epub` and `epubcheck.json` beside it.

For a project-local installation, inspect the pinned dependency in `package.json`, run `npm ci` once and use `./node_modules/.bin/bookpub` in place of `bookpub`. Keep the lockfile. Initial installation can need network access. Writing and building with installed tools work offline.

For PDF, install a working `prince-books` renderer before using `bookpub build pdf` or `bookpub dev pdf`. The file is `build/pdf/book.pdf`. The `all` command includes PDF. Build folders are temporary. Save proofs you want to keep elsewhere.

The fictional report and original starter files may be copied, changed and redistributed, including in commercial projects. This permission covers the sample alone. Your writing and the publishing tools retain their own terms.
