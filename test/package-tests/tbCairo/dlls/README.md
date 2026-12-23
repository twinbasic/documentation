# tbCairo's DLLs

tbCairo holds no DLL: its Declares bind to `cairo-2.dll` and `cairo-script-interpreter-2.dll`,
which a program supplies. The cases in `../exe/` call Cairo, so they need those DLLs and the ones
they load, for both architectures. This folder builds them and says where they are.

- `build.mjs` builds Cairo 1.18.4 for x86 and x64 with vcpkg, from `vcpkg.json`, whose baseline is
  the one the package's author uses in bclothier/tbBlob's `cairo\` folder. Everything vcpkg writes
  goes under one root, `%TEMP%\tbdocs-cairo` unless `--root` or `TBCAIRO_ROOT` names another: its
  downloads, binary cache, copy of the registry, build trees and the installed packages. A first
  build downloads the sources and the tools and compiles each library; a later one takes the
  packages from the binary cache. It needs Visual Studio's C++ workload, which has vcpkg;
  `VCPKG_EXE` names another vcpkg.
- `ports/cairo/` overlays that baseline's cairo port. Its source was GitLab's archive of the 1.18.4
  tag, whose SHA-512 no longer matches the port, so the port could not download it; the overlay
  takes the release tarball from cairographics.org instead, whose SHA-256 is the one published
  beside it. `.gitattributes` keeps the folder byte for byte, since its patches apply to LF source.
- `find.mjs` says where an architecture's DLLs are: `TBCAIRO_DLLS\win32` or `TBCAIRO_DLLS\win64`
  when `TBCAIRO_DLLS` names a folder laid out as the package's `Cairo_Loader.Load` expects, and
  otherwise the `bin` folder of what `build.mjs` installed. `../exe/prepare.mjs` takes them from
  there for `tbrun --beside`, and `../writer/writer.mjs` reads Cairo's sources from the tarball that
  `build.mjs` downloaded.

```
node test/package-tests/tbCairo/dlls/build.mjs              both architectures
node test/package-tests/tbCairo/dlls/build.mjs --arch win32
```

Its exit codes: 0 built, 1 vcpkg failed for an architecture (the end of its log is printed), 2 a
refused command line or no vcpkg. Run it once before `package-tests.bat tbCairo`, and again after
Windows' clean-up of temporary files has emptied the root.
