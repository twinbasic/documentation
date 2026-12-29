@rem Builds the engine's own site, docs/, and checks its links and its index.
@pushd "%~dp0"
node builder\tbdocs.mjs --src docs --check-audit-index %*
@rem popd resets ERRORLEVEL, so it is kept first.
@set "TBDOCS_ERR=%ERRORLEVEL%"
@popd
@exit /b %TBDOCS_ERR%
