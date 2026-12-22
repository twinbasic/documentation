# libgit2tB --- issues drafted for its author

Issues about the contributed package libgit2tB, drafted for the owner to file. The package has no
repository of its own: bclothier made it with tbBlob, a generator they also wrote, so they go to
<https://github.com/bclothier/tbBlob/issues>, and they refer to tbBlob's decisions (`D-0nn`, in
its `tasks/decisions-castxml-ffi-generator.md`). Each draft below is ready to paste: its title is
the heading's text, and its body is the block under it.

What they were checked against:

- libgit2tB 0.0.0.1, as TWINSERV serves it (published 2026-10-19);
- twinBASIC BETA 1064;
- libgit2 1.9.1, built from its source for win32 and win64 by the section's DLL Builder
  (`dll/build.mjs`), and its headers and sources;
- tbBlob's repository at `2701198a` (version 1.0.2, 2026-10-29).

The package is older than tbBlob's D-060 and D-062 (both 2026-10-28). Issue 3 may already be fixed
in tbBlob 1.0.2, and issue 2's fix is a mode tbBlob already has. The drafts say so.

The links to `docs.twinbasic.com` work once the libgit2tB section is published. The defect of
twinBASIC itself that issue 6 mentions (`AddressOf` a Declare) is not here: it is
`addressof-declare-calls-nothing` in `BUGS-TO-REPORT.md`, for twinBASIC.

When one is filed, write its number after its heading. When a new version of the package fixes
one, `package-tests.bat libgit2tB` reports its cases *fixed*, and the section's callout about it
goes.

Left out, and why:

- `LIBGIT2_VERSION_PRERELEASE` (`#define ... NULL`) has no constant: tbBlob skips a macro it cannot
  express and names it in its report, by design (its `MacroTable`).
- The version: TWINSERV's listing says 0.0.0.1, as the package's `Settings` do
  (`versionRevision` 1).

## 1. Loader: `Load` never finds a DLL whose name was given without `.dll`

```markdown
libgit2tB 0.0.0.1 binds every declare to `Lib "libgit2tB"`, and its loader has
`Private Const DLL_NAME As String = "libgit2tB"`. `Load(folder)` checks each file with
`GetFileAttributesW` before it loads it. Windows adds `.dll` to a name that has no extension in
`LoadLibraryExW`, but not in `GetFileAttributesW`. So `Load` looks for `folder\win64\libgit2tB` and
`folder\libgit2tB`, finds neither, and raises an error, even when `folder\win64\libgit2tB.dll` is
there:

    ' C:\libs\libgit2 holds win32\libgit2tB.dll and win64\libgit2tB.dll.
    libgit2tB_Loader.Load "C:\libs\libgit2"
    ' Error -2147211519 (vbObjectError + &H2701):
    ' cannot load libgit2tB: tried C:\libs\libgit2\win64\libgit2tB (not found); C:\libs\libgit2\libgit2tB (not found)

A trailing `\` on the folder makes no difference. `LoadFile` with the DLL's full path works, and so
does `IsLoaded`, since `GetModuleHandleW` adds `.dll` too.

The loader is `Emitter.LoaderModuleText`, which writes the DLL name as the command line gave it
(D-027). tbBlob's own bare-name snapshot (`tests\testdata\emitter-bare\tbfixture_Loader.twin`) has
`tbfixture.dll`, with its extension, so its tests do not meet this.

Suggested fix: in the generated loader, look for the file with `.dll` added when the name has no
extension, which is the rule `LoadLibraryExW` follows. For libgit2tB, generating from a DLL (D-053;
issue 2) would also bind to `Lib "libgit2tB.dll"`, as tbCairo's loader has `cairo-2.dll`.

The cases `LoaderTests.Load_LoadsTheDllOfTheRunningArchitecture` and
`LoaderTests.Load_TrailingSeparatorIsAccepted` of the documentation's test project fail on win32
and win64:
https://docs.twinbasic.com/tB/Packages/Contributed/libgit2tB/libgit2tB-tests.twinproj
The loader's page says how to load the DLL until then:
https://docs.twinbasic.com/tB/Packages/Contributed/libgit2tB/libgit2tB_Loader
```

## 2. libgit2tB 0.0.0.1 declares nine functions that libgit2 1.9.1 does not export, and says only x86 lacks them

```markdown
The package declares nine functions under the line
`' NOTE: not exported by libgit2tB (x86): a call fails at run time`. libgit2 1.9.1's DLL exports
none of them, on either architecture:

| Function | Module | In libgit2 1.9.1's sources |
|---|---|---|
| `git_blame_file_from_buffer` | git2_blame | not defined |
| `git_diff_patchid_init_options` | git2_deprecated | not defined |
| `git_commit_graph_open_options_init` | git2_sys_commit_graph | not defined |
| `git_midx_writer_options_init` | git2_sys_midx | not defined |
| `git_transport_dummy` | git2_sys_transport | not defined |
| `git_win32_crtdbg_init_allocator` | git2_sys_alloc | not defined (the sources have `git_win32_leakcheck_init_allocator`) |
| `git_stdalloc_init_allocator` | git2_sys_alloc | defined, not exported |
| `git_config_backend_from_string` | git2_sys_config | defined, not exported |
| `git_config_backend_from_values` | git2_sys_config | defined, not exported |

A program that calls one compiles, and the call raises "Unable to find DLL entry point" on win32
and on win64.

The note comes from generating with a bare DLL name and `--x86-dll` (D-031): only the x86 DLL's
export table is read, and D-031 takes its result to hold for both architectures, since the names
are the same. That is right, but the note's "(x86)", and USAGE's "calling one fails on x86", tell a
reader that a 64-bit program can call these functions.

Suggested fixes:

- Generate libgit2tB from a DLL (D-053, D-062): with the x64 DLL as `<dll>`, the nine get no
  declare, as in tbBlob's own libgit2 harness (960 functions down to 951). A libgit2 1.9.1 DLL
  named `libgit2tB.dll`, for both architectures, can be built from libgit2's source with the
  documentation's DLL Builder:
  https://docs.twinbasic.com/tB/Packages/Contributed/libgit2tB/DLL-Builder
- With a bare name, word the note for both architectures, for example
  `' NOTE: not exported by libgit2tB (checked against the x86 DLL): a call fails at run time`, and
  the same in USAGE's "Declared but not exported".

The documentation's test project has a case for each function (`ExportTests.*_IsExported`), which
fail on win32 and win64, and one that a call raises an error
(`ExportTests.UnexportedFunction_CallRaisesAnError`):
https://docs.twinbasic.com/tB/Packages/Contributed/libgit2tB/libgit2tB-tests.twinproj
https://docs.twinbasic.com/tB/Packages/Contributed/libgit2tB/Calling#functions-the-dll-does-not-export
```

## 3. An unnamed callback parameter written `struct X *` or `const X *` is named `X`, so `git_config_backend_snapshot_cb` has two parameters of one name

```markdown
In libgit2tB 0.0.0.1, a Delegate made from a callback field whose parameters C leaves unnamed has
`argN` for most of them, but a parameter whose type is written `struct X *` or `const X *` is
named `X`:

    ' C: git_odb_backend.read = int (*)(void * *, size_t *, git_object_t *, git_odb_backend *, const git_oid *)
    Public Delegate Function git_odb_backend_read_cb CDecl ( _
        ByRef arg1 As LongPtr, _
        ByRef arg2 As LongPtr, _
        ByRef arg3 As git_object_t, _
        ByRef arg4 As git_odb_backend, _
        ByRef git_oid As git_oid _
    ) As Long

`git_config_backend.snapshot` takes two `struct git_config_backend` parameters
(`int GIT_CALLBACK(snapshot)(struct git_config_backend **, struct git_config_backend *);`, in
`git2/sys/config.h`), so its Delegate has two parameters of the same name:

    Public Delegate Function git_config_backend_snapshot_cb CDecl ( _
        ByRef git_config_backend As LongPtr, _
        ByRef git_config_backend As git_config_backend _
    ) As Long

twinBASIC BETA 1064 compiles it. 23 Delegates have a parameter named after its type, in
git2_sys_config, git2_sys_odb_backend and git2_sys_stream.

D-022 says that a parameter the header leaves unnamed becomes `argN`. D-060 (2026-10-28) says that
a lone identifier after `struct` or `const` is a type when CastXML's model has it. The package was
published on 2026-10-19, so tbBlob 1.0.2 may already give these `argN`, and generating the package
again would then fix them.
```

## 4. A doc comment written before an enum member is dropped

```markdown
CastXML attaches no comment to an enum value, so tbBlob takes the trailing comment from the
member's own line (D-022, `EnumValueComment`), as in
`GIT_ENOTFOUND = -3  ' Requested object could not be found.` A comment written on the lines before
a member is lost. For example, `git_apply_location_t` in `git2/apply.h` documents each of its
members above it:

    typedef enum {
        /** ... */
        GIT_APPLY_LOCATION_WORKDIR = 0,

        /** ... */
        GIT_APPLY_LOCATION_INDEX = 1,

        /** ... */
        GIT_APPLY_LOCATION_BOTH = 2
    } git_apply_location_t;

The package's `git_apply_location_t` has the enum's own comment and none of the three. By a rough
count, a few hundred members in 65 of libgit2's headers are documented this way, among them those
of `git_revspec_t`. D-022's rule is that no information may be lost.

Suggested fix: also take the `/** ... */` block that ends just before a member, blank lines apart,
as tbBlob does for the declarations CastXML gives comments to. (Issue 7 is about the licence of
these comments.)
```

## 5. Suggestion: keep `git_revparse_single`'s name, and rename the deprecated constant `GIT_REVPARSE_SINGLE`

```markdown
D-011 renames a function when its name collides with one that is not an enum value. So libgit2tB
has `git_revparse_single_` (with `Alias "git_revparse_single"`), because `git2/deprecated.h` has
`#define GIT_REVPARSE_SINGLE GIT_REVSPEC_SINGLE`. `git_revparse_single` is one of the functions a
program calls most: libgit2.org's "101 Libgit2 Samples" uses it wherever it finds an object by a
revision, such as `HEAD^{tree}`. The constant is a deprecated alias that a new program has no use for. D-011's
own reason, that a function is typed far more often than the other names, argues for keeping the
function's name here.

Suggested: in a collision, rank a macro constant below a function, or a name of `deprecated.h`
below any other. In libgit2tB this changes only `git_revparse_single`: its other renames
(`GIT_ERROR_`, `GIT_CERT_X509_`, the six `GIT_CREDENTIAL_*_`, `GIT_REPOSITORY_OPEN_BARE_`,
`GIT_ATTR_VALUE_T_`) are enum values, or a constant beside a type, and stay as they are.
```

## 6. Suggestion: give the functions that libgit2 provides as callbacks a procedure that `AddressOf` can take

```markdown
libgit2 provides three functions to be passed as callbacks: `git_credential_userpass`, a
`git_credential_acquire_cb` (`git2/credential_helpers.h`), and `git_diff_print_callback__to_buf`
and `git_diff_print_callback__to_file_handle`, each a `git_diff_line_cb` (`git2/sys/diff.h`). The
package declares them, as it should. But in twinBASIC BETA 1064, `AddressOf` a Declare compiles and
gives an address that calls nothing: libgit2 gets 0 back, and no error is raised. That is a
twinBASIC defect, which is being reported to twinBASIC. VB6 refuses `AddressOf` on a Declare at
compile time, so a fix may well be a compile error.

Either way, a program passes a CDecl procedure of its own that calls the function:

    Public Function OnCredentials CDecl(ByRef out As LongPtr, ByVal url As LongPtr, _
            ByVal username_from_url As LongPtr, ByVal allowed_types As Long, _
            ByVal payload As LongPtr) As Long
        Return git_credential_userpass(out, url, username_from_url, allowed_types, payload)
    End Function

Suggested: when a function has the same signature as one of the library's Delegates, tbBlob could
also write such a procedure beside its declare, or at least name the function in the report, so
that a program knows to wrap it. The documentation's Authentication sample shows the wrapper:
https://docs.twinbasic.com/tB/Packages/Contributed/libgit2tB/Samples/Authentication#libgit2s-own-callback
```

## 7. Question: the licence of libgit2's comments in an MIT package

```markdown
The package's `Settings` give its licence as MIT (`project.licence`). Its sources carry libgit2's
doc comments verbatim (D-022), and libgit2's headers are under the GPL v2 with a linking exception.
As libgit2's COPYING puts it, the exception lets the compiled library be linked into other programs
without the GPL's restrictions, which still apply in other respects, such as to modified copies of
its files. So the comments in the package may not be MIT's to give.

This is a question, not a claim about what the licence requires. You may want to say in the
package which licence its comments are under, ship libgit2's COPYING with it, or give tbBlob an
option to generate without the comments. (The twinBASIC documentation describes each of the
package's names in its own words, for this reason.)
```
