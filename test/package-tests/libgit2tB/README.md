# libgit2tB test project and tools

The test cases of the libgit2tB section (`Sources/`), how they are judged (`expect.json`), and the
package's own tools. `../README.md` says how a case is written and run; `WIP.libgit2tB.md` says what
the section decided.

- `Sources/` --- the cases, and `Git.twin` and `Callbacks.twin`, which they share. They load
  `libgit2tB.dll` from the folder `LIBGIT2TB_DIR` names, or from `%TEMP%\tbdocs-libgit2tB`.
- `environment.mjs` --- names that folder to every run of `package-tests.bat libgit2tB`, and builds
  the DLL there with `dll/build.mjs` when it is missing (a few minutes, once; Visual Studio with the
  C++ tools).
- `dll/` --- the DLL Builder, published as `libgit2tB-dll-builder.zip` (its README).
- `writer/` --- writes the section's module pages (its README).
- `reference/` --- the names libgit2's reference documents, which the module pages link to (its
  README).
- `ISSUES.md` --- the issues drafted for the package's author, for the owner to file.
