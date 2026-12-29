@rem The tests the engine has to pass: the test set of twindocs.site.mjs.
@rem Arguments pass through to run_gates.mjs.
@pushd "%~dp0"
node scripts/run_gates.mjs --set test %*
@rem popd resets ERRORLEVEL, so it is kept first.
@set "TEST_ERR=%ERRORLEVEL%"
@popd
@exit /b %TEST_ERR%
