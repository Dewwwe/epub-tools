# epub-tools

CLI toolkit for cleaning and enhancing epub files. Built for a personal ebook library hosted on a Synology NAS, managed with [Booklore](https://github.com/adityachandelgit/BookLore) for metadata.

## Goal

Many epub files — especially older ones converted from Word or processed by early versions of Calibre — contain significant technical debt: bloated CSS, incorrect metadata, Word artifacts, and formatting issues that degrade the reading experience on modern e-readers.

This tool automates the cleanup of these common issues while keeping the human in control for review and manual edits.

## Workflow

```
epub-tools (automated cleanup)  →  VS Code EPUB Editor (manual review)  →  Booklore (metadata sync)
```

1. Run `epub-tools clean` on an epub — it auto-fixes known issues and reports what changed
2. Open the epub in VS Code (EPUB Editor extension) to review and make manual edits
3. Booklore handles metadata (title, author, cover, series) separately

## Current cleanup rules

| Rule | What it does |
|---|---|
| **Word Cleanup** | Removes Microsoft Word `@font-face` bloat (34 declarations repeated per chapter), Word generator meta tags, deprecated `link`/`vlink`/`hspace` HTML attributes |
| **Fix Language** | Corrects `xml:lang="UND"` and wrong `lang` attributes using the language declared in the OPF |
| **Clean CSS** | Replaces `color: windowtext` (Windows-only), removes `mso-style-link` and `page: Section` properties, adds missing `px` units to bare dimension values |
| **Clean Markup** | Joins soft line-wraps inside `<p>` tags (Word wraps source at ~80 chars), collapses redundant whitespace |
| **Remove artifacts** | Strips `calibre_bookmarks.txt` (personal reading position leaked into the epub) |

## Usage

```bash
cd /Books-NAS/tools
npm install

# Dry run — shows what would change, touches nothing
npx tsx src/index.ts clean "/path/to/book.epub" --dry-run

# Clean with auto-backup of original
npx tsx src/index.ts clean "/path/to/book.epub" --backup
```

## Setup

### Prerequisites

- Node.js 18+ and npm
- Runs inside a `linuxserver/code-server` container on a Synology NAS

### Persistent Node.js install

A startup script at `/custom-cont-init.d/01-node.sh` auto-installs Node.js on every container start. Requires this volume mount in docker-compose:

```yaml
volumes:
  - /volume1/docker/code-server-test/custom-cont-init.d:/custom-cont-init.d
```

> **Note:** `apt-get install nodejs` is slow on NAS hardware. A future improvement may replace this with a pre-built Node container or a static Node binary stored on the NAS volume.

## Project structure

```
src/
  index.ts              CLI entry point
  epub.ts               Epub read/write (JSZip wrapper, handles mimetype-first zip requirement)
  clean.ts              Orchestrator — loads epub, detects language, runs rules, reports changes
  types.ts              Shared types (Rule, CleanContext, RuleResult)
  rules/
    index.ts            Rule registry
    wordCleanup.ts      Strip Word @font-face / MSO artifacts from HTML
    fixLang.ts          Fix xml:lang attributes using OPF-detected language
    cleanCss.ts         Fix Windows/Office-only CSS values
    cleanMarkup.ts      Join wrapped lines, collapse whitespace
```

## What's left to do

### High priority — before first real use

- [ ] **Install npm dependencies** and test the tool end-to-end on a real epub
- [ ] **First test book:** *Le poison de la vengeance* (L'Assassin Royal #4, Robin Hobb) — fully audited, issues documented
- [ ] **Fix Node.js install speed:** the `apt-get` install is very slow on NAS hardware. Consider:
  - A static Node.js binary stored on the NAS volume (`/Books-NAS/tools/bin/node`)
  - Or running scripts from a lightweight dedicated Node Docker container instead

### Medium priority — additional rules

- [ ] **MsoNormal class refactoring:** replace `.MsoNormal` / `.MsoNormal1-4` with semantic CSS (`p {}`, `.centered`, `.no-indent`) — removes Word class names from all `<p>` tags across all chapters
- [ ] **OPF cleanup:** remove stale `calibre:rating`, old Calibre version stamps, excessive blank lines
- [ ] **Batch mode:** `clean` command that accepts a directory and processes all epubs in it

### Low priority — nice to have

- [ ] Epub validation pass (check for broken internal links, missing manifest entries)
- [ ] Summary report across the whole library (which books need the most cleanup)
- [ ] Config file for per-book or per-series overrides (e.g., skip certain rules)

## Audit notes

### Le poison de la vengeance — L'Assassin Royal #4

Full audit completed. Key findings:

- **17 HTML chapter files**, each containing a 200-line Word `@font-face` block (~3,400 lines of dead CSS total)
- `xml:lang="UND"` in `toc.ncx`, `xml:lang="en"` in `titlepage.xhtml` (book is French)
- CSS uses `color: windowtext`, `mso-style-link`, `page: Section1` — all Windows/Office-only
- All `<p>` tags use `class="MsoNormal"` — functional but should be refactored to semantic CSS
- Lines soft-wrapped at ~80 chars in source (no visual impact but adds noise)
- `calibre_bookmarks.txt` included (personal reading state, shouldn't be in the epub)
- Metadata (title, author, publisher, ISBN, series) is complete and correct
- Cover image present (78KB), two internal images intact
- TOC has all 13 chapters correctly mapped

## Stack

- **TypeScript** + **tsx** (runs TS directly, no build step)
- **JSZip** for epub (zip) manipulation
- Regex-based transformations (no heavy HTML parser dependency)
- Runs on Node.js 18+
