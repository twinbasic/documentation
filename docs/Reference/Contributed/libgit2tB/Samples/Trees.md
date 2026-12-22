---
title: Trees
parent: libgit2tB Samples
permalink: /tB/Packages/Contributed/libgit2tB/Samples/Trees
has_toc: false
libgit2_attribution: true
---

# Trees
{: .no_toc }

Looking up a tree, the object that holds the content of a folder, reading its entries, going through them, and building a new tree.

The samples use `Utf8` and `FromUtf8` from [Strings](../Calling#strings), and `repo`, a repository opened as [Repositories](Repositories#open) shows.

* TOC
{:toc}

```tb hidden slot=file
Module SampleContext
    Public repo As git_repository
    Private Declare PtrSafe Function lstrlenA Lib "kernel32" (ByVal lpString As LongPtr) As Long
    Public Function Utf8(ByVal s As String) As Byte()
        Return StrConv(s & vbNullChar, vbUTF8)
    End Function
    Public Function FromUtf8(ByVal p As LongPtr) As String
        If p = 0 Then Return ""
        Dim n As Long = lstrlenA(p)
        If n = 0 Then Return ""
        Dim b() As Byte
        ReDim b(0 To n - 1)
        vbaCopyBytes n, VarPtr(b(0)), p
        Return StrConv(b, vbFromUTF8)
    End Function
End Module
```

## Looking up a tree

A tree is like a folder. Its entries are files, each a blob, and other folders, each a tree of its own. Each commit has a tree, the root folder of its files:

```tb check_build projname=libgit2tb-samples-trees
Dim commit As git_commit   ' a commit, looked up as Objects shows
Dim tree As git_tree
Dim code As Long = git_commit_tree(tree, commit)
' ...
git_tree_free tree
```

A tree is also looked up by its id:

```tb check_build projname=libgit2tb-samples-trees
Dim oid As git_oid   ' the id of the tree
Dim tree As git_tree
Dim code As Long = git_tree_lookup(tree, repo, oid)
' ...
git_tree_free tree
```

A tree can hold other trees. **git_tree_entry_id** gives the address of an entry's id, which the program passes on with **ByVal**, as [Structures](../Calling#structures) says:

```tb check_build projname=libgit2tb-samples-trees
Dim tree As git_tree   ' a tree, looked up as above
Dim entry As git_tree_entry = git_tree_entry_byindex(tree, 0)
If git_tree_entry_type(entry) = GIT_OBJECT_TREE Then
    Dim subtree As git_tree
    Dim code As Long = git_tree_lookup(subtree, repo, ByVal git_tree_entry_id(entry))
    ' ...
    git_tree_free subtree
End If
```

An entry that **git_tree_entry_byindex** returns belongs to the tree. The program does not free it, and does not use it once the tree is freed.

See [**git_commit_tree**](../git2_commit#git_commit_tree), [**git_tree_lookup**](../git2_tree#git_tree_lookup), [**git_tree_entry_byindex**](../git2_tree#git_tree_entry_byindex) and [**git_tree_entry_type**](../git2_tree#git_tree_entry_type).

## Tree entries

**git_revparse_single_** finds an object by a revision text, here the tree of the commit that `HEAD` names. C names the function **git_revparse_single**, and the package adds `_`, as [Names that differ from C's](../Calling#names-that-differ-from-cs) says.

```tb check_build projname=libgit2tb-samples-trees
Dim obj As git_object
Dim spec() As Byte = Utf8("HEAD^{tree}")
Dim code As Long = git_revparse_single_(obj, repo, VarPtr(spec(0)))
Dim tree As git_tree = obj

' Each entry: its name, its kind, such as "blob" or "tree", and its mode, in octal as Git writes it.
Dim count As LongPtr = git_tree_entrycount(tree)
Dim i As LongPtr
For i = 0 To count - 1
    Dim entry As git_tree_entry = git_tree_entry_byindex(tree, i)
    Debug.Print FromUtf8(git_tree_entry_name(entry)), _
        FromUtf8(git_object_type2string(git_tree_entry_type(entry))), _
        Oct(git_tree_entry_filemode(entry))
Next

' An entry by its path, with "/" between the folders.
' The program frees this entry itself.
Dim entry2 As git_tree_entry
Dim path() As Byte = Utf8("a/b/c.txt")
code = git_tree_entry_bypath(entry2, tree, VarPtr(path(0)))
' ...
git_tree_entry_free entry2

git_tree_free tree
```

See [**git_revparse_single_**](../git2_revparse#git_revparse_single_), [**git_tree_entrycount**](../git2_tree#git_tree_entrycount), [**git_tree_entry_name**](../git2_tree#git_tree_entry_name), [**git_tree_entry_filemode**](../git2_tree#git_tree_entry_filemode), [**git_filemode_t**](../git2_types#git_filemode_t), [**git_tree_entry_bypath**](../git2_tree#git_tree_entry_bypath) and [**git_tree_entry_free**](../git2_tree#git_tree_entry_free).

## Going through a tree

**git_tree_walk** calls a callback for each entry of a tree and of the trees inside it. The callback receives the path of the entry's folder, relative to the tree and ending in `/`, or empty for the tree itself. Here the *payload* is the address of a structure of the program's own, which counts the files and the folders:

```tb check_build projname=libgit2tb-samples-trees slot=file
Module TreeWalk
    Public Type WalkData
        Files As Long
        Folders As Long
    End Type

    ' A git_treewalk_cb.
    Public Function OnEntry CDecl(ByVal root As LongPtr, ByVal entry As git_tree_entry, ByVal payload As LongPtr) As Long
        On Error Resume Next
        If git_tree_entry_type(entry) = GIT_OBJECT_TREE Then
            CType(Of WalkData)(payload).Folders += 1
        Else
            CType(Of WalkData)(payload).Files += 1
        End If
        Debug.Print FromUtf8(root) & FromUtf8(git_tree_entry_name(entry))
        Return 0
    End Function
End Module
```

```tb check_build projname=libgit2tb-samples-trees
Dim obj As git_object
Dim spec() As Byte = Utf8("HEAD^{tree}")
Dim code As Long = git_revparse_single_(obj, repo, VarPtr(spec(0)))
Dim tree As git_tree = obj

Dim counts As WalkData
code = git_tree_walk(tree, GIT_TREEWALK_PRE, AddressOf TreeWalk.OnEntry, VarPtr(counts))
Debug.Print counts.Files & " files in " & counts.Folders & " folders"
git_tree_free tree
```

**GIT_TREEWALK_PRE** gives each folder before its entries, and **GIT_TREEWALK_POST** after them. The callback returns 0 to go on, and a negative value to stop. In **GIT_TREEWALK_PRE** order, a positive value skips the entry, so that the walk does not go into a folder.

See [**git_tree_walk**](../git2_tree#git_tree_walk), [**git_treewalk_mode**](../git2_tree#git_treewalk_mode) and [**git_treewalk_cb**](../git2_tree#git_treewalk_cb).

## Building a tree

A tree never changes once it is written, so a new one is built with a **git_treebuilder**. Like a tree, a tree builder holds the entries of one folder. **git_treebuilder_write** writes them as a new tree, and gives its id:

```tb check_build projname=libgit2tb-samples-trees
Dim bld As git_treebuilder
Dim code As Long = git_treebuilder_new(bld, repo, 0)   ' 0: start empty, not from a tree

' Add some entries: a name, the id of an object, and a mode.
Dim obj As git_object
Dim spec() As Byte = Utf8("HEAD:README.md")
code = git_revparse_single_(obj, repo, VarPtr(spec(0)))
Dim filename() As Byte = Utf8("README.md")
code = git_treebuilder_insert(ByVal vbNullPtr, bld, VarPtr(filename(0)), ByVal git_object_id(obj), GIT_FILEMODE_BLOB)
git_object_free obj

spec = Utf8("v0.1.0:foo/bar/baz.c")
code = git_revparse_single_(obj, repo, VarPtr(spec(0)))
filename = Utf8("d.c")
code = git_treebuilder_insert(ByVal vbNullPtr, bld, VarPtr(filename(0)), ByVal git_object_id(obj), GIT_FILEMODE_BLOB)
git_object_free obj

Dim oid As git_oid
code = git_treebuilder_write(oid, bld)
git_treebuilder_free bld
```

The first argument of **git_treebuilder_insert**, *out*, receives the address of the new entry. `ByVal vbNullPtr` in its place says that the program does not need it.

See [**git_treebuilder_new**](../git2_tree#git_treebuilder_new), [**git_treebuilder_insert**](../git2_tree#git_treebuilder_insert), [**git_treebuilder_write**](../git2_tree#git_treebuilder_write), [**git_treebuilder_free**](../git2_tree#git_treebuilder_free), [**git_object_id**](../git2_object#git_object_id) and [**git_object_free**](../git2_object#git_object_free).

## See Also

- [git2_tree](../git2_tree) module
- [git2_revparse](../git2_revparse) module
- [git2_object](../git2_object) module
- [git2_commit](../git2_commit) module
- [libgit2tB Samples](.) -- the other subjects
