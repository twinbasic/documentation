---
title: Downloads
nav_order: 4
permalink: /Downloads
---

# Downloads

Lists the tools, offline copies and test projects this documentation publishes, each with a link to its documentation.

## Tools

<div class="download-grid">
<div class="download-card">

### Help add-in for the IDE

Press F1 on a name in the code editor, and its reference page opens in a tool window beside the code, with or without an internet connection.

<p class="download-meta">twinBASIC project, about 87 MB: open it in the IDE and build it into the add-in's two DLLs.</p>

<p class="download-actions"><a class="btn" href="tB/IDE/AddIns/downloads/tbDocsHelp.twinproj" download>tbDocsHelp.twinproj</a> <a class="download-doc" href="tB/IDE/AddIns/Help">Documentation<span class="sr-only"> for the help add-in</span></a></p>

</div>
<div class="download-card">

### impexp

Unpacks a `.twinproj` or `.twinpack` file into a folder of source files, and packs a folder back into a project file. The three editions take the same commands.

<p class="download-meta">Node.js 18+, Python 3.6+, or a twinBASIC project that builds into a Windows program.</p>

<p class="download-actions"><a class="btn" href="Features/Packages/downloads/impexp.mjs" download>impexp.mjs <span class="download-size">{{tbdocs:size:Features/Packages/downloads/impexp.mjs}}</span></a> <a class="btn" href="Features/Packages/downloads/impexp.py" download>impexp.py <span class="download-size">{{tbdocs:size:Features/Packages/downloads/impexp.py}}</span></a> <a class="btn" href="Features/Packages/downloads/impexp.twinproj" download>impexp.twinproj <span class="download-size">{{tbdocs:size:Features/Packages/downloads/impexp.twinproj}}</span></a> <a class="download-doc" href="Features/Packages/Import-Export-Tool">Documentation<span class="sr-only"> for impexp</span></a></p>

</div>
</div>

## Read offline

Both are attached to the [documentation releases](https://github.com/twinbasic/documentation/releases) on GitHub.

<div class="download-grid">
<div class="download-card">

### The twinBASIC Book

The site as A4 PDFs in volumes, with bookmarks for every section. They suit a tablet or a printer better than a small e-reader.

1. **Using twinBASIC** --- the language's additions, LLVM, the tutorials, the IDE and the built-in packages.
2. **Language and Runtime Reference** --- statements, operators, data types, controls, and the VBA, VBRUN and VB packages.
3. **Contributed Packages: Controls and Graphics**.
4. **Contributed Packages: Data, System and Libraries**, with how the documentation is made.

A link to a page in another volume opens that volume's file. Keep the files in one folder, and read them in a PDF reader such as Adobe Acrobat Reader: a web browser's own PDF viewer may not follow a link to another file on disk.

<p class="download-meta">PDF, from the newest release.</p>

<p class="download-actions"><a class="btn" href="https://github.com/twinbasic/documentation/releases/latest/download/twinBASIC-Book-1.pdf">twinBASIC-Book-1.pdf</a> <a class="btn" href="https://github.com/twinbasic/documentation/releases/latest/download/twinBASIC-Book-2.pdf">twinBASIC-Book-2.pdf</a> <a class="btn" href="https://github.com/twinbasic/documentation/releases/latest/download/twinBASIC-Book-3.pdf">twinBASIC-Book-3.pdf</a> <a class="btn" href="https://github.com/twinbasic/documentation/releases/latest/download/twinBASIC-Book-4.pdf">twinBASIC-Book-4.pdf</a></p>

</div>
<div class="download-card">

### Offline copy of the site

Every page of this site, to read from disk in any browser with no network. Navigation, dark mode and search all work.

<p class="download-meta">ZIP, from the newest release: extract it and open <code>index.html</code>.</p>

<p class="download-actions"><a class="btn" href="https://github.com/twinbasic/documentation/releases/latest/download/twinbasic-docs-offline.zip">twinbasic-docs-offline.zip</a></p>

</div>
</div>

## Package test projects

For each contributed package it has test cases for, the documentation project publishes those cases as a twinBASIC project. The project holds only the tests: it references the package, which goes in `%APPDATA%\twinBASIC\packages`. The package's landing page says what the cases check.

| Package | Test project | Size |
|---------|--------------|------|
{{tbdocs:packageTestRows}}

## Package tools

<div class="download-grid">
<div class="download-card">

### libgit2tB DLL Builder

Builds `libgit2tB.dll`, the DLL the libgit2tB package declares its functions in and does not include: libgit2 1.9.1, from its source, for 32-bit and 64-bit programs.

<p class="download-meta">ZIP of a Node.js 20+ program, which needs Visual Studio with the C++ tools: extract it and run <code>node build.mjs</code>.</p>

<p class="download-actions"><a class="btn" href="tB/Packages/Contributed/libgit2tB/libgit2tB-dll-builder.zip" download>libgit2tB-dll-builder.zip <span class="download-size">{{tbdocs:size:tB/Packages/Contributed/libgit2tB/libgit2tB-dll-builder.zip}}</span></a> <a class="download-doc" href="tB/Packages/Contributed/libgit2tB/DLL-Builder">Documentation<span class="sr-only"> for the libgit2tB DLL Builder</span></a></p>

</div>
<div class="download-card">

### tbKMode Verifier

Checks the tbKMode package's declarations, and drivers built with it, against what the Windows kernel exports and what the WDK's headers declare, for 32-bit and 64-bit drivers.

<p class="download-meta">ZIP of a Node.js 20.11+ program and its database: extract it and run <code>node verify.mjs</code>.</p>

<p class="download-actions"><a class="btn" href="tB/Packages/Contributed/tbKMode/tbKMode-verifier.zip" download>tbKMode-verifier.zip <span class="download-size">{{tbdocs:size:tB/Packages/Contributed/tbKMode/tbKMode-verifier.zip}}</span></a> <a class="download-doc" href="tB/Packages/Contributed/tbKMode/Verifier">Documentation<span class="sr-only"> for the tbKMode Verifier</span></a></p>

</div>
</div>
