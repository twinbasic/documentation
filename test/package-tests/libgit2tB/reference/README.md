# libgit2's reference, by name

`names.json` lists each name that libgit2's reference documents for the version the package
declares, with the group (the header) whose folder holds its page. The writer (`../writer/`) links a
name's cell to `https://libgit2.org/docs/reference/v<version>/<group>/<name>.html`.

```sh
node test/package-tests/libgit2tB/reference/reference.mjs                  # libgit2 1.9.1
node test/package-tests/libgit2tB/reference/reference.mjs --version 1.9.2
```

It reads one file, the reference site's search index for the version
(`https://libgit2.org/docs/search-index/v<version>.json`), and no page of the reference. Run it
when the section moves to a package made from another libgit2, then run the writer. It is in no
gate (`test/package-tests/README.md`, *Tools of one package*).

A name of the package that the reference does not document gets no link: the Delegates tbBlob
names after a structure's function-pointer field (`git_odb_backend_read_cb`), the constants of
`git2_stdint`, and the names the package renamed (`git_revparse_single_`).
