@rem The gates that read the built site. Link and site-integrity
@rem checking moved into the build itself -- see build.bat and
@rem builder/PLAN-checks.md. modules/twinDocs/scripts/check_links.mjs is still the tool
@rem for a tree this build did not produce, and
@rem modules/twinDocs/scripts/check_links_diff.mjs is what says the two agree.
@rem
@rem Tests of the toolchain itself live in test.bat, not here. Every gate
@rem of this file interrogates docs/ or the tree built from it, so this is
@rem the file a content-only change needs and the only one it needs.
@rem
@rem The gates are the check set of twindocs.site.mjs, each with the
@rem reason for it, and modules/twinDocs/scripts/run_gates.mjs runs them several at a time:
@rem check_tree_fresh.mjs first, which refuses a tree older than its
@rem sources, and the others once it has passed. Under Drover where the
@rem Lanes clone is usable (WIP.md, Lanes), on lanes of this machine's own
@rem otherwise. Arguments pass through to run_gates.mjs.
@pushd "%~dp0"
node modules/twinDocs/scripts/run_gates.mjs --set check %*
@rem Capture before popd, which would otherwise reset ERRORLEVEL to 0
@rem and report a clean run.
@set "CHECK_ERR=%ERRORLEVEL%"
@popd
@exit /b %CHECK_ERR%
