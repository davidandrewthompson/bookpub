<p>
  <img src="assets/logo-mid.svg" align="right"  hspace="60" vspace="80" width="30%" height="30%" alt="BookPub logo header"/>
</p>

# bookpub

A lightweight book publishing cli framework providing customizable pipelines with modular stages that can be stacked like legos to create any type/number of publishable assets you need---from only one manuscript source.

> Author's Note:
>
> My intent is to focus **bookpub** on orchestrating pipelines and stages in a standardized way so that users can easily add their own solutions (stages) for converting the manuscript.
>
>Currently bookpub's pre-built stages utilize standard Web conventions for styling (HTML/CSS/JS).


---

## Table of Contents

- [Features](#features)  
- [Installation](#installation)  
- [Quick Start](#quick-start)  
- [Project Structure](#project-structure)  
- [Using Pipelines or Stages](#using-pipelines-or-stages)  
- [Working With Meta](#working-with-meta)  
- [Overriding or Adding Stages](#overriding-or-adding-stages)  
- [Build Outputs](#build-outputs)  
- [Pandoc Markdown Tutorial](#pandoc-markdown-tutorial)  

---

## Features

- **One Manuscript Source**
  - The manuscript is written in industry-standard [Markdown](https://www.markdownguide.org/), wrapped in [EJS (Embedded JavaScript: a javascript based templating standard)](https://ejs.co/)  
- **Stage-Based Pipelines**: Pipelines are composed of individual stages executed in sequence.
  - Pre-Defined Build Pipelines:
    - **HTML** - Creates an HTML build of your book.
    - **PDF** - Creates a PDF build of your book.
    - **EPUB** - Creates an EPUB 3 book and validates the finished archive before writing the final output.
  - Pre-Built Stages:  
    - **ejs** (EJS to Markdown)  
    - **markdown** (Markdown to HTML using Pandoc)  
    - **themes** (SCSS to CSS using SASS and copying assets)
    - **pdf** (html/css/js to PDF using PrinceXML)
    - **epub** (HTML to an EPUB 3 archive using Pandoc)
    - **epubCheck** (archive validation using epubcheck-ts and its bundled WebAssembly XML engine)
    - **writeEpub** (writes the completed EPUB and validation report to the build folder)
- **Extend or Override**:
  - Drop in your own custom **stages**
  - Define new build pipelines and their stages.
  - Or Override built-in stages and/or pipelines.  
- **Dev Mode**: View the final pipeline result in real time (via browser) as you edit the manuscript.  
- **Project Settings (book.config.yml)**: Use [YAML](https://spacelift.io/blog/yaml) to define global, pipeline, or stage based settings
  - **Meta** (e.g. title: My Title)
  - **Config** (for example, `pandocPath` for Markdown)
- **Scaffolding**: Spin up a new bookpub project with a single command that includes all the boilerplate.

---

## Pre-Requisites

Use **Node.js 18 or newer**. EPUB creation uses **Pandoc 3.1 or newer**. A normal
`npm install` installs `@likecoin/epubcheck-ts` and its `libxml2-wasm` dependency,
including the precompiled WebAssembly payload. Validation needs no Java, native
compiler, manual WASM download, or network connection after installation.

1. **Installing Pandoc**

    bookpub uses pandoc in its built-in markdown stage
    * (You can easily use something else by visiting the [Overriding or Adding Stages](#overriding-or-adding-stages) section)

    Please visit the [Pandoc Installation Page](https://pandoc.org/installing.html) for directions on installing Pandoc on your operating system

2. **Installing PrinceXML**

    PrinceXML is needed only for PDF builds, not EPUB builds.

    bookpub uses princexml (an advanced PDF typesetting library) in its built-in pdf stage
    * (You can easily use something else, by visiting the [Overriding or Adding Stages](#overriding-or-adding-stages) section)

    Please visit the [PrinceXML Installation Page](https://www.princexml.com/doc/12/doc-install/) for details about the PDF renderer.

---

## Installation

Use this fork of BookPub. From a reviewed checkout of `davidandrewthompson/bookpub` use `pnpm install --frozen-lockfile` followed by `pnpm pack`. Install the resulting tarball with `npm install -g /path/to/bookpub-1.0.0.tgz` or use the CLI already available on your machine. Record the actual source commit and package digest. The version by itself does not identify a fork.

For development use a current Node 22.12+ or 24 environment. Run `pnpm test` with Git and Pandoc available. The runtime requirement is independent of the development tools. A generated book also pins a compatible engine in its own `package.json`. Installing locally and running `./node_modules/.bin/bookpub` chooses that engine explicitly.

## Quick Start

```sh
bookpub new my-book
cd my-book
bookpub build html
bookpub build epub
```

Open `build/html/index.html`. The default [bookpub-ai](templates/bookpub-ai/) includes a two-chapter manuscript and an optional editorial workflow. For a one-file report, start with [bookpub-simple](templates/bookpub-simple/) using `bookpub new report --template simple` and edit `manuscript/index.md.ejs`. With the tools installed, both starters work offline for creation, HTML and EPUB.

| Selection | Result |
|---|---|
| `bookpub new my-book` | In a terminal, choose a source or press Enter for AI. Noninteractive use keeps all defaults. |
| `bookpub new my-book --template ai` | Bundled `bookpub-ai`. |
| `bookpub new report --template simple` | Bundled `bookpub-simple`. |
| `bookpub new my-book --template <git-url>` | Replace the placeholder with a trusted Git clone URL. Resolves the default branch once. |
| `create-bookpub-project report --template simple` | Same creator and flags. |

A flag skips the source question. Enter leaves each metadata value intact. Only explicit answers change `global.meta.title`, `subtitle`, `author`, `description` or `version`. The software package version is separate. Keep the book’s `edition`, if used, in its configuration.

Official books record the template name, revision and creator version in `package.json` and start private. Both snapshots travel with the CLI. Upgrading BookPub never synchronizes your project. To compare versions, create a separate directory and review the diff. Keep old pins and backups until the new proofs are satisfactory.

Use `bookpub dev html` to preview edits at `http://127.0.0.1:3000/`. Set `BROWSER=none` to suppress automatic opening. Use `bookpub build pdf` or `bookpub dev pdf` on a host with `prince-books`. The viewer in `dev/preview.html` loads `/book.pdf`. The previous viewer path `/pdf/book.pdf` also works. Run one preview at a time.

## Project Structure

Run commands at the root of the book. The engine reads `book.config.yml`. The built-in EJS stage starts at `manuscript/index.md.ejs` with `meta` and `buildType`. The default theme reads `manuscript/themes/default/css/styles.<type>.scss`. To reuse another entry, set `config.styleType` on the themes stage. Keep only public resources under the theme. Use `stages/<name>/index.js` for an optional local stage. The production pipeline is independent of template metadata and authoring instructions.

### Existing projects and custom templates

Existing books can continue to build in their own directories. Never initialize over an existing book. A destination must be new, with an existing parent. The package name is derived from the destination. The CLI leaves installation, Git initialization and builds to the author.

This version changes how Git templates are initialized. It uses the selected YAML, preserves the selected dependency and scripts, and stops if the configuration is missing or invalid. If your template previously depended on the bundled YAML, commit your own `book.config.yml` with a `global.meta` mapping and your pipelines. The following example supplies the production settings. Set a deliberate dependency pin in your template if it needs a local CLI. A custom project without `package.json` can use an already installed CLI.

Git URLs can use HTTPS, SSH, Git, HTTP or a local `file://` URL. Prefer authenticated HTTPS or SSH and use your credential manager. Do not put secrets in URLs. Creation reads regular tracked files from the resolved commit without checking out or executing the project. It skips Git internals, standard output and dependency directories, common secret filenames, caches and machine settings. Symlinks and submodules are rejected. Review the resulting files before running EJS, a stage or an installer. Filename filters cannot detect arbitrary confidential content. A remote source and uncached dependencies may require network access.

### Maintaining the official templates

Edit the projects under `templates/` in this repository. Each has its own configuration, manuscript, styles and pinned compiler. Keep the AI instructions, writing conventions and editorial tools in `templates/bookpub-ai/`. You can try changes immediately with the checkout's CLI, for example `(cd templates/bookpub-ai && node ../../bin/bookpub.js build html)`.

Each project's sorted `.bookpub-files` lists the regular UTF-8 files a new book receives. Keep tests, local notes and build output out of the list. Review changes to the inventory and reuse rights before staging. From the repository root, after editing the AI example, run

```sh
git add -- templates/bookpub-ai
pnpm templates:sync
git add -- src/templates
pnpm test
pnpm pack
```

Stage whichever template directories you changed. The sync command reads both staged Git trees and generates the offline bundles under `src/templates/`. Commit source and bundles together. The CLI reads those bundles even in a checkout, so rerun sync before testing `bookpub new` against edits. Keeping them in Git preserves dotfiles and lockfiles across package managers and supports installations with scripts disabled.

The revision in a generated book identifies its template directory's Git tree. To check it against a release, run `git rev-parse HEAD:templates/bookpub-ai` at that commit, substituting `bookpub-simple` as needed. Tests and the packing step check the bundles against their source. Try the tarball from a clean project before release.

## Using Pipelines or Stages

### Default Pipelines & Stages (`book.config.yml`)

The reference projects supply HTML and PDF stages. The empty EPUB mapping enables the built-in list in `bookpub build all`. Do not replace it with `stages: []`.

```yaml
global:
  meta: { title: My Book, language: en }
  stages:
    - name: markdown
      config: { pandocPath: pandoc }

buildPipelines:
  epub: {}
  html:
    stages:
      - name: ejs
      - name: markdown
      - name: themes
      - name: writeHtml

  pdf:
    stages:
      - name: ejs
      - name: markdown
      - name: themes
      - name: writeHtml
      - name: pdf
```

Now `bookpub build pdf` will run the pdf build-pipeline and execute these stages in order: `ejs > markdown > themes > writeHtml > pdf `.

### Native EPUB pipeline

```bash
bookpub build epub
```

The built-in `epub` pipeline is available even in existing projects that do not
list it in `buildPipelines`. It uses these independently replaceable stages:

```yaml
buildPipelines:
  epub:
    stages:
      - name: ejs
      - name: markdown
      - name: themes
        config:
          styleType: epub
      - name: epub
      - name: epubCheck
      - name: writeEpub
```

The command succeeds only after the **finished archive** passes `epubcheck-ts`.
Errors, fatal findings, and failures to run the validator exit with a nonzero
status and stop the pipeline. Validation warnings are printed but do not fail
by default. To make them fatal, configure the check stage:

```yaml
global:
  stages:
    - name: epubCheck
      config:
        failOnWarnings: true
```

Successful builds write `build/epub/book.epub` and `build/epub/epubcheck.json`.
The report identifies the validation engine/version and includes its diagnostic
messages, paths, line numbers when available, and error/warning counts. On
failure, the terminal identifies the archive and diagnostics retained under
`.bookpub/epub/`. No final EPUB is written. Add `.bookpub/` and `build/` to your
project's `.gitignore` (newly scaffolded projects already do this).

The default pipeline reads the usual EJS manuscript, merged global/pipeline
metadata, and the selected theme's `css/styles.epub.scss`. Both `title` and
`language` are required metadata. `author`, `subtitle`, `description`,
`publisher`, `rights`, `date`, and `identifier` are passed through to Pandoc;
`language` maps to Pandoc's `lang`. If no identifier is supplied, an available
`isbn-13`, `isbn`, or `isbn-10` is used, otherwise Pandoc creates a UUID.
For a stable identifier across builds, set `global.meta.identifier` explicitly.

Pandoc generates the package document, navigation, reading order and XHTML,
and embeds the manuscript's images. Relative media paths are searched in the
pipeline build folder, `manuscript/`, and the project root. Use
`themes/images/...` for theme images. Local stylesheet imports, CSS images, and
TTF/OTF/WOFF/WOFF2 fonts are packaged with rewritten references and manifest
entries. Missing resources stop the build; Pandoc conversion warnings also stop
generation so an omitted image cannot silently produce an incomplete book.
Use reflowable EPUB styles: print page sizes, page counters and Prince-specific
layout rules are generally inappropriate for ebook readers.

The `epub` stage accepts these options under `config`:

| Option | Default | Purpose |
| --- | --- | --- |
| `outputFile` | `book.epub` | Output filename, without directories |
| `pandocPath` | The markdown stage's executable, or `pandoc` | Pandoc executable path; paths with spaces are supported |
| `chapterLevel` | `1` | Heading level for splitting chapters, from 1 to 6 |
| `tocDepth` | `3` | Navigation heading depth, from 1 to 6 |
| `titlePage` | `false` | Generate an extra title page; manuscripts often already contain one |
| `coverImage` | None | Project-relative path to a separate EPUB cover image |
| `css` | The theme's compiled EPUB stylesheet | Project-relative CSS file, array of files, or `[]` for Pandoc defaults |

For example, add `config: { outputFile: sample.epub }` to the `epub` stage.
An explicit `coverImage` adds a separate cover page; omit an existing manuscript
cover for that build if you want to avoid repeating it.

An unchecked custom pipeline can reuse the same creation and output stages:

```yaml
buildPipelines:
  epub-unchecked:
    stages:
      - name: ejs
      - name: markdown
      - name: themes
        config:
          styleType: epub
      - name: epub
      - name: writeEpub
```

Run it with `bookpub build epub-unchecked`. There is no skip-check switch on the
default pipeline. You can also reuse `epubCheck` in a separate custom pipeline,
setting `config.inputFile` to an existing EPUB; the report is then written
alongside it as `<filename>.check.json`. As before, `bookpub build all` runs the
pipelines explicitly listed in your project configuration.

Passing this check means passing the installed **epubcheck-ts** engine. It is
not a claim of complete equivalence to official Java EPUBCheck; see the
[validator's documented compatibility and limitations](https://github.com/likecoin/epubcheck-ts/blob/master/PROJECT_STATUS.md).

To run the integration suite (requires Pandoc), use `npm run test:epub`. It
builds real books and exercises validation failures, custom pipelines, CSS
assets, metadata, cover images, and the shipped example.

### Defining Custom Pipelines in `book.config.yml`

```yaml
global:
  meta:
    title: "My book"
    author: "Sample writer"
    language: en
  stages:
    - name: markdown
      config: { pandocPath: pandoc }

buildPipelines:
  large-print:
    meta:
      title: "My book (large print)"
    stages:
      - name: ejs
      - name: markdown
      - name: themes
        config: { styleType: pdf }
      - name: writeHtml
      - name: pdf
```

`bookpub build large-print` uses the PDF stylesheet. Supply a dedicated stylesheet if the shell links to one by pipeline name. Give each pipeline only the stages required for its output.

---

## Working With Meta

Your `file.md.ejs` can reference metadata from `book.config.yml` like this:

```markdown
# <%= meta.title %>

Author: <%= meta.author %>

This is dynamic EJS. If you specify `meta.title` in `book.config.yml`,
it appears here at build time.
```

1. **global** `meta` applies to **all** builds.
2. **Pipeline-specific** `meta` (defined under a pipeline) override global values for that build only.

---

## Overriding or Adding Stages

### Overriding a Pre-Built Stage

If you want to modify bookpub's pre-built **ejs** stage (for example), just create a matching folder in your project:
```
my-book/
└─ stages/
   └─ ejs/
      └─ index.js
```
Inside `index.js`, export a `run()` function:

```js
// my-book/stages/ejs/index.js
export async function run(manuscript, { stageConfig, globalConfig }) {
  // Your custom logic
  // e.g., call the built-in ejs stage, then do extra stuff
  // or replace it entirely
  return manuscript;
}
```

Bookpub automatically detects `stages/ejs/index.js` and uses it **instead** of the pre-built EJS stage.

### Creating a New Stage

Just name a folder in `stages/` (e.g., `stages/compressImages/`) with an `index.js`:

```js
// my-book/stages/compressImages/index.js
export async function run(manuscript, { stageConfig, globalConfig }) {
  console.log("Compressing images...");
  // do your stuff
  return manuscript;
}
```

Then add it to a pipeline in `book.config.yml`:

```yaml
buildPipelines:
  pdf:
    stages:
      - name: ejs
      - name: compressImages
      - name: markdown
      - name: themes
      - name: writeHtml
      - name: pdf
```


---

### Developing Custom Stages

Bookpub's modular design allows you to extend or replace any stage by creating a new module. Each stage is expected to expose a single asynchronous function named `run()`. When Bookpub executes a build pipeline, it will call the `run()` function for each stage, passing in three key parameters:

- **`run()` Function**  
  This is the entry point for your stage. It must be an asynchronous function (or return a Promise) so that the build pipeline can wait for it to complete its work before proceeding to the next stage. For example:
  
  ```js
  export async function run(manuscript, { stageConfig, globalConfig }) {
    // Your custom stage logic here
    return manuscript;
  }
  ```

- **`manuscript` Object**  
  This object represents the current state of the manuscript and is passed from one stage to the next. It typically contains:
  
  - `manuscript.content`: The manuscript content (e.g., rendered Markdown or HTML). Each stage can read or modify this property.
  - `manuscript.buildType`: The current build type (e.g., `'html'`, `'pdf'`, etc.), which might affect how the stage processes the content.
  
  Your stage should update and then return the modified `manuscript` so that subsequent stages can work with the latest version.

- **`stageConfig` Object**  
  This object contains configuration options specific to the current stage. It is built by merging any global defaults (from `global.stages` in `book.config.yml`) with pipeline-specific overrides. It is typically structured as follows:
  
  ```js
  {
    config: {
      pandocPath: 'pandoc'
    }
  }
  ```
  
  Use `stageConfig.config` to access the shallow merge of options for your stage. Put metadata only under `global.meta` or `buildPipelines.<type>.meta`. For example, if you’re building a custom image compressor, you might include options such as `quality` or `maxWidth` in this object.

- **`globalConfig` Object**  
  This object contains configuration and metadata that apply to every stage. Typically, it includes:
  
  ```js
  {
    meta: {
      // Global metadata such as title, author, publication date, etc.
      title: "My Awesome Book",
      author: "John Doe",
      ...
    }
  }
  ```
  
  This allows your stage to access universal information about the book, regardless of its own specific configuration.

By following this API, you ensure that your custom stage can be seamlessly integrated into Bookpub's build pipeline. Developers can add new functionality or override existing stages simply by creating a folder under `/stages/` with the same name as the stage they want to replace. Bookpub will automatically use your custom implementation.

## Build Outputs

BookPub clears the pipeline output directory before rebuilding. Preserve reviewed copies outside `build/` and `.bookpub/`. Output goes under the following path.
```
build/<buildType>/
```
For example:
```
build/html/
build/pdf/
build/pdf-lg/
```
That folder might include:
- **index.html** (or whatever each stage produces)
- **themes/** (copied or compiled assets)
- Final PDF, EPUB, or other output generated by custom stages

---

## Pandoc Markdown Tutorial

This tutorial demonstrates how Pandoc converts extended Markdown into HTML. We’ll cover:

- General Markdown
- Fenced code blocks and attributes
- Link attributes
- Bracketed spans
- Generic attributes
- Raw attributes
- How to designate specific HTML tags: section, article, footer, div, span, pre, code, br, hr

---

### 1. General Markdown

Basic Markdown elements work as you’d expect. For example:

```markdown
# Sample Heading

This is a paragraph with **bold text** and *italic text*.

- List item 1
- List item 2
```

Pandoc converts that into:

```html
<h1>Sample Heading</h1>
<p>This is a paragraph with <strong>bold text</strong> and <em>italic text</em>.</p>
<ul>
  <li>List item 1</li>
  <li>List item 2</li>
</ul>
```

---

### 2. Fenced Code Blocks and Attributes

Pandoc supports fenced code blocks with extra attributes to set language, id, classes, etc.

```markdown
    ```python {#code-example .highlight}
    def greet():
        print("Hello, world!")
    ```
```

This tells Pandoc to wrap the code in a `<pre>` and `<code>` block, add an `id` of `code-example`, a class `highlight`, and also a language class for syntax highlighting:

```html
<pre id="code-example" class="highlight">
  <code class="language-python">def greet():
    print("Hello, world!")
  </code>
</pre>
```

---

### 3. Link Attributes

You can attach extra attributes to links. Check out this example:

```markdown
[Visit Google](https://google.com){: target="_blank" class="external-link"}
```

Pandoc converts it into:

```html
<p><a href="https://google.com" target="_blank" class="external-link">Visit Google</a></p>
```

---

### 4. Bracketed Spans

Bracketed spans let you add attributes to inline elements. For instance:

```markdown
This is a [highlighted text]{.highlight} within a sentence.
```

Results in:

```html
<p>This is a <span class="highlight">highlighted text</span> within a sentence.</p>
```

---

### 5. Generic Attributes

Generic attributes work on block-level elements like headings or paragraphs. For example:

```markdown
# A Titled Section {.section-title}

Some paragraph text with a generic attribute.
```

Converts to:

```html
<h1 class="section-title">A Titled Section</h1>
<p>Some paragraph text with a generic attribute.</p>
```

---

### 6. Raw Attributes

Raw HTML in your Markdown is passed through as-is, including its attributes. For example:

```markdown
<div data-info="raw" style="color: red;">
  This is a raw HTML block with attributes.
</div>
```

Pandoc leaves it untouched:

```html
<div data-info="raw" style="color: red;">
  This is a raw HTML block with attributes.
</div>
```

---

### 7. Designating Specific HTML Tags

Pandoc’s Divs (and inline spans) let you specify a custom HTML tag by using the `tag` attribute.

#### Section

```markdown
::: {tag=section #sec1 .intro}
This content is inside a <code>section</code> element.
:::
```

Becomes:

```html
<section id="sec1" class="intro">
  <p>This content is inside a <code>section</code> element.</p>
</section>
```

#### Article

```markdown
::: {tag=article #article1 .post}
Content inside an <code>article</code> element.
:::
```

Converts to:

```html
<article id="article1" class="post">
  <p>Content inside an <code>article</code> element.</p>
</article>
```

#### Footer

```markdown
::: {tag=footer #footer1}
Footer content goes here.
:::
```

Becomes:

```html
<footer id="footer1">
  <p>Footer content goes here.</p>
</footer>
```

#### Div

A standard Div (without overriding the tag) remains a `<div>`:

```markdown
::: {#div1 .container}
Content inside a div.
:::
```

Converts to:

```html
<div id="div1" class="container">
  <p>Content inside a div.</p>
</div>
```

#### Span

Bracketed spans by default yield `<span>` elements. For example:

```markdown
Here is an [inline span]{#span1 .highlight} in a sentence.
```

Results in:

```html
<p>Here is an <span id="span1" class="highlight">inline span</span> in a sentence.</p>
```

#### Pre and Code

Fenced code blocks (as shown earlier) automatically produce `<pre>` and `<code>` blocks.

#### Line Break (br)

A hard line break can be made by ending a line with two spaces:

First line with a hard break.  <-- Two Spaces
```markdown
Second line continues.
```

This converts to:

```html
<p>First line with a hard break.<br />
Second line continues.</p>
```

#### Horizontal Rule (hr)

A horizontal rule is simply three or more hyphens:

```markdown
---
```

Which becomes:

```html
<hr />
```

This code is licensed under the C-MIT (Caffeinated-MIT) License
