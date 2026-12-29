---
title: Linked files
parent: Projects and files
grand_parent: IDE
nav_order: 6
permalink: /tB/IDE/Projects/Linked-Files
---

# Linked files

A linked file is a file of the project that is kept as a file of its own on disk, not inside the `.twinproj` file. The project keeps only the file's path. Linked files are also called external files. Another program, such as a text editor or Git, can then read and change the file, and the IDE shows its changes.

Every other file of a project is *embedded*: its text is stored inside the `.twinproj` file. A file changes from one to the other with the **File storage** item of the Project Explorer's right-click menu, and **Add → Import Files (Link)...** links a file that is already on disk.

## What a link changes

- **The `.twinproj` file holds the path, not the text.** Saving the file in the IDE writes its text to the file on disk. A copy of the `.twinproj` file without its linked files has no text for them.
- **A path is relative or absolute.** A relative path starts at the folder that holds the `.twinproj` file, and is written with a backslash in front, such as `\MyProject\Sources\Startup.twin`. An absolute path, such as `C:\Work\Shared\Startup.twin`, names the same file wherever the project is.
- **The row shows a link.** A linked file has a small link icon after its name in the Project Explorer. Its tooltip gives the IDE path, then the **Relative path**, if there is one, and the **Absolute path** on disk.
- **The file stays where it is in the project.** Linking moves nothing in the Project Explorer: the file keeps its folder, its name and its place in the tree.

A project that has never been saved has no folder that a path can start from. Choosing **Linked File** for one of its files shows **Please save the project file before attempting to set up linked files.** Save it first.

## Link a file of the project

Right-click the file in the **PROJECT EXPLORER**, point at **File storage**, and choose **Linked File**. The submenu ticks the storage the file has now: **Embedded In Project** or **Linked File**.

![The right-click menu of Startup.twin with the File storage submenu open beside it, Embedded In Project ticked above Linked File.](Images/FileStorage_Menu.png){:width="425" height="372"}

**File storage** is on the menu only in the [file view](Project-Explorer#the-two-views), the tree of files and folders. When the panel lists **Modules**, **Classes** and **Forms** instead, it is in the object view: press <kbd>Ctrl</kbd>+<kbd>R</kbd> to switch to the file view.

In the file view, **File storage** is on the menu of a file, not of a folder, and not of a read-only file such as the files of a package. Like **Open with**, it shows only for a file that some editor is offered for. With the add-ins that ship with the IDE that is every file, because the Hex Editor offers itself for all of them.

The **Store as Linked File** dialog opens.

![The Store as Linked File dialog for Startup.twin, a file of the Sources folder. File location holds \MyProject\Sources\ beside a Browse button, and Resolved file location shows the full path, ending in \MyProject\Sources\Startup.twin. The buttons are Store as Linked File and Cancel.](Images/Store_Linked.png){:width="597" height="483"}

**File location**
: Where the file is to be written. It starts at the file's own folder in the project, under a folder with the name of the project, relative to the folder of the `.twinproj` file. For `/MyProject/Sources/Helpers/Util.twin`, it is `\MyProject\Sources\Helpers\`. A path that ends with a backslash is a folder, and the file keeps its own name there. A path that does not end with one names the file as well.

**Browse...**
: Opens a box for choosing a folder. The folder chosen goes into **File location**, as a path relative to the project's folder when it is on the same drive.

**Resolved file location**
: The full path that **File location** names, as you type.

**Store as Linked File**
: Writes the file's text to that path, links the file to it, and saves the project.

Type a path that starts with a drive letter, such as `C:\`, or with `\\` for a network share, and the project keeps the path as it is: an absolute path. Any other path is relative.

When a file is already at that path and holds other text, a box lists it: **The following files already exist in the target location, and their content differs:**. **Overwrite Them** writes the project's text over the file on disk and links it. **Cancel** leaves both the project's file and the file on disk as they were. When a file cannot be written, another box lists it, with **The following files could not be created or updated:**, and asks you to check the folder's permissions.

**Several files at once.** Select the files, then choose **Linked File**. The dialog is then **Store as Linked Files**, and its box is a **Destination folder**. Below it, **Files to be linked** lists each file by its path under that folder: the files keep the folders they have in the project. A file that is already linked is left out.

## Link a file that is on disk

**Add → Import Files (Link)...** opens the Windows **Open** dialog, titled **Link File(s)...**, and accepts several files at once. Each file chosen is added to the project as a linked file, and is not copied. It goes into the selected folder, or the folder of the selected file. A file in the project's folder, or in a folder under it, is kept by a relative path. The project is saved when the files have been added.

A `.twinproj`, `.twinpack` or `.vbp` file cannot be linked: a box says **Sorry, you can't link to files within an existing project.** To take files from another project, use [**Import Files (Embed)...**](Adding-Files#projects-and-packages).

## Point a link at another file

**Change Link Path...** is on the right-click menu when every selected file is linked. It opens the **Change Link** dialog, which is laid out as **Store as Linked File** is, with **New linked file location** as its box. The box starts at the folder of the file the link names now.

**Change Link** links the file to the path in the box and saves the project. Nothing is written: the file must already be there, and the project's file takes its text. The file the link named before stays on disk. A path with no file shows **Link Failed - the following files could not be found or were not accessible.** with the path, and the link stays as it was.

For several files, the dialog is **Change Links**, with a **New linked folder**, and the files must already be in it, with the names and folders that **Files to be linked** lists.

## Reveal in Explorer

**Reveal in Explorer** is on the right-click menu of a linked file. It opens Windows Explorer on the folder of the file on disk, with the file selected. For the folder of the `.twinproj` file itself, use **Project → Open Project Folder...**.

## Embed a linked file again

Right-click the file, point at **File storage**, and choose **Embedded In Project**. The IDE copies the file's text into the project, removes the link, and saves the project. The file on disk is left where it is, and from then on the project no longer reads it or writes it.

A file that is missing on disk cannot be embedded: a box says **No suitable files. Ensure linked files are not broken.**

## When the file changes on disk

When the project is opened, the compiler starts to watch each of its linked files. Restarting the compiler (**Tools → Restart the compiler**, see [Restart the compiler](../Building/Build-Configuration#restart-the-compiler)) reads the project again, and watches them again.

A change made to the file by another program shows in the file's tab as soon as it is saved there. The tab is not marked as changed. <kbd>Ctrl</kbd>+<kbd>Z</kbd> in the tab takes the outside change back, as one step, and marks the tab as changed.

<!-- test: lane ide:projects-linked -->
> [!WARNING] BETA 1067
> A newly linked file is not watched until the compiler next starts. Until then, a change that another program makes to the file does not show in the IDE, and saving an edit to the file in the IDE writes over that change without asking. Files that were already linked when the project was opened are not affected.
>
> To start the watch, choose **Tools → Restart the compiler** after linking the file. Opening the project again, or switching between win32 and win64, also starts it.

### A missing file

When the file is deleted, moved or renamed on disk, its row shows a red warning icon in place of the link icon, and its tooltip ends with **ERROR: file not found or is not accessible**. Its tab shows a red bar above the code: **File unavailable - showing cached content**. The text in the tab is the text the file had.

A save of the file then asks **WARNING: the file on disk is no longer available. What do you want to do?**, with the IDE path and the path on disk. **Save Anyway (recreate the file)** writes the tab's text to the path. **Cancel** saves nothing.

A project opened while one of its linked files is missing shows the same icon, tooltip and bar. The compiler then holds no text for the file.

When a save finds that the file on disk has changed since the IDE last read it, it asks **WARNING: the file on disk has changed. If you continue to save it will overwrite any changes made by other processes.** **Save Changes Anyway (Overwrite)** writes the tab's text over the file. **Cancel** saves nothing.

## Rename and delete

<!-- test: lane ide:projects-linked -->
> [!WARNING] BETA 1067
> Renaming a linked file in the Project Explorer removes its link. The row loses its link icon, and the next save stores the file's text inside the `.twinproj` file under the new name. The file on disk keeps its old name, and the project no longer writes to it. To keep the file linked, choose **File storage → Linked File** after the rename, which writes the file again under its new name.

**Delete From This Project** removes a linked file from the project and asks first, as for any file (see [Delete](Files-and-Folders#delete)). The file on disk is not deleted.

## See Also

- [Files and folders](Files-and-Folders) -- the right-click menu, with **File storage**, **Change Link Path...** and **Reveal in Explorer**
- [Adding files](Adding-Files) -- the **Add** menu, with **Import Files (Embed)...** and **Import Files (Link)...**
- [Saving and exporting](Saving-and-Exporting) -- what a save writes
- [Projects and files](./) -- the project in memory, and its `.twinproj` file
