@rem Tests the toolchain has to pass, and the reason they are separate
@rem from check.bat: a content edit cannot change what most of them say,
@rem so writing a reference page should not pay for them.
@rem
@rem "Most", not "none": saying none routes an author straight past the one
@rem gate that would catch their defect.
@rem check_code_regions.mjs sweeps every markdown file of the site, and
@rem check_gate_lists.mjs reads README.md and every page of the site's
@rem Documentation Development section. Run this file too after adding an unusual code
@rem construct -- a fence holding a fence marker, a 4-space indented
@rem block, an admonition wrapping a fence -- and after editing a
@rem developer page that says how many gates a wrapper runs.
@rem
@rem Otherwise run it when the change touches builder/, scripts/, lib/,
@rem book/, eval/, wisdom/, indexer/, a wrapper or a workflow. Both CI workflows run it
@rem unconditionally, so a tooling regression cannot reach staging by
@rem someone skipping it.
@rem
@rem The gates are the test set of twindocs.site.mjs, each with the
@rem reason for it, and modules/twinDocs/scripts/run_gates.mjs runs them several at a time:
@rem under Drover where the Lanes clone is usable (WIP.md, Lanes), and on
@rem as many lanes as this machine has logical CPUs otherwise. Every gate
@rem runs to its end, and the run reports each that failed. Arguments pass
@rem through to run_gates.mjs (--no-drover, --jobs, --timeout, --list).
@pushd "%~dp0"
node modules/twinDocs/scripts/run_gates.mjs --set test %*
@rem Capture before popd, which would otherwise reset ERRORLEVEL to 0
@rem and report a clean run.
@set "TEST_ERR=%ERRORLEVEL%"
@popd
@exit /b %TEST_ERR%
