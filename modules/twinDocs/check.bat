@rem The gates that read the built site: the check set of twindocs.site.mjs.
@rem Run build.bat first. Arguments pass through to run_gates.mjs.
@pushd "%~dp0"
node scripts/run_gates.mjs --set check %*
@rem popd resets ERRORLEVEL, so it is kept first.
@set "CHECK_ERR=%ERRORLEVEL%"
@popd
@exit /b %CHECK_ERR%
