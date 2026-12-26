@echo off
@pushd "%~dp0"
rem Makes the PDF book. Run build.bat first so docs\_site-pdf\book.html and
rem the pictures it names exist.
rem
rem book\typeset.mjs is the book's typesetter: it reads book.html, lays the
rem book out and writes the PDFs itself, in Node, with the fonts committed
rem under book\fonts. No browser takes part. The book is in volumes, each a
rem PDF of its own under the name _book.yml gives it, written into docs\_pdf,
rem which it makes where that folder is missing.

rem Refuse a stale source tree. Testing only that book.html EXISTS was not
rem enough: edit a page, run book.bat without build.bat, and it sets the
rem PREVIOUS book and reports success. Nothing downstream notices, because
rem the PDF it writes is internally consistent -- it is simply the wrong
rem book.
rem
rem --marker is required here: every other tree is identified by its
rem index.html, and _site-pdf holds a single book.html instead.
rem
rem Exits 2 when the tree is absent and 1 when it is older than its sources.
node scripts/check_tree_fresh.mjs --tree docs/_site-pdf --marker book.html
@if errorlevel 1 goto :done
rem Exits 1 when the book holds something the typesetter has no rule for,
rem or the layout reports a problem; 2 when it could not run.
rem
rem With the Lanes clone in modules\PicoLanes, here or in the main checkout, the
rem typesetter runs under Drover as jobs\typeset.job.json, each volume a unit
rem (WIP.md, Lanes):
rem drover_one.mjs --available prints --drover then, and nothing otherwise,
rem so on a machine with no clone, CI's among them, it runs as it is, and sets
rem the volumes in processes of its own, one for each processor.
@set "DROVER_OPTION="
@for /f "delims=" %%F in ('node scripts/drover_one.mjs --available') do @set "DROVER_OPTION=%%F"
node book\typeset.mjs docs\_site-pdf\book.html -o docs\_pdf %DROVER_OPTION%
:done
@rem popd resets ERRORLEVEL, so capture it first -- otherwise a failed
@rem run would report success to whatever called book.bat. Not folded into
@rem an `if errorlevel 1 (...)` block: %ERRORLEVEL% inside a parenthesised
@rem block expands when the block is PARSED, not when it runs.
@set "BOOK_ERR=%ERRORLEVEL%"
@popd
@exit /b %BOOK_ERR%
