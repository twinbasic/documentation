---
title: "Sample 0: Reports (Experimental)"
parent: Samples
grand_parent: Tutorials
nav_order: 1
permalink: /Tutorials/Samples/Reports
---

# Sample 0: Reports (Experimental)
{: .no_toc }

Sample 0 is a form with two buttons, and each button opens a banded report. The first report takes its rows from an ADODB recordset that the code builds in memory. The second takes them from a class of its own that implements the **ITbRecordset** interface. The sample shows how a report is a class with a designer, how its controls are bound to data with expressions, and the two ways to supply the data.

![The Reports sample's main window, with the buttons "Show Country Population Report (ADODB)" and "Show Custom Recordset Report".](Images/Sample_0.png){:width="306" height="173"}

The sample is in [the samples repository](https://github.com/twinbasic/samples/tree/main/Sample%200.%20%20%20%20Reports%20%28Experimental%29). To open it in the IDE, choose **New / Open Project**, then the **Samples** section, and open the card **Reports (Experimental)**; [Samples](../../tB/IDE/Starting/Samples) describes how a sample opens.

- TOC
{:toc}

## What you need and how to run it

The project is a Standard EXE whose startup object is the form `MainForm`, so **Start** (<kbd>F5</kbd>) opens the form. It needs no administrator rights and writes nothing to disk. The first report creates an `ADODB.Recordset` object with [**CreateObject**](../../tB/Modules/Interaction/CreateObject), so it needs the ADO library that Windows provides.

The reports are an experimental feature, and the preview window has limits. [Report](../../tB/Packages/VB/Report/#printing) says which ones: for example, the print dialog is not supported yet, and the paper size is A4.

## A report is a class with a designer

Each report is a pair of files. `CountryReport.tbreport` holds the design: the five sections, the page size and the controls. `CountryReport.twin` holds the code of the report's class. The [report designer](../../tB/IDE/Reports/) edits the first, and the code editor the second. The sections are:

| Section | Painted |
|---|---|
| Report Header | once, at the top of the first page |
| Page Header | at the top of every page |
| Report Detail | once for each record |
| Page Footer | at the bottom of every page |
| Report Footer | once, after the last record |

The class begins with an attribute and one handler:

```tb
[PredeclaredId]
Class CountryReport

    Sub Report_Load()
        Set Me.Recordset = GetADODBRecordset()
    End Sub
```

`[PredeclaredId]` gives the class a ready-made instance with the class's own name, the same way a form has one. That is why the form's code can show the report with no **New**:

```tb inert=designer
Private Sub ShowCountryPopulationReport_Click()
    CountryReport.Show
End Sub
```

The [**Show**](../../tB/Packages/VB/Report/#show) method makes the report's window visible, and the first call raises the report's **Load** event. **Load** is the place to give the report its data, because the report's controls exist by then. The line `Set Me.Recordset = ...` assigns the data source, and the report reads it for the detail section. [Attributes](../../tB/Core/Attributes) lists **PredeclaredId** and the other attributes.

## Controls take their values from expressions

The detail section of the country report holds labels, a check mark and a QR code, and none of them has fixed text. Each has a **DataField** property that holds an expression, and an expression starts with `=`. The report evaluates it for every record and puts the result in the control:

| Control | DataField | What it shows |
|---|---|---|
| Label | `=Country` | the value of the recordset field `Country` |
| Label | `=Population & "M"` | the population with an `M` after it |
| Label | `=Population`, with an aggregate | the running sum of the population |
| Label | `=1`, with an aggregate | a count of the records so far, as a row number |
| [CheckMark](../../tB/Packages/VB/CheckMark/) | `=Population>1000` | ticked for a country with more than a billion people |
| [QRCode](../../tB/Packages/VB/QRCode/) | `=URL` | a QR code of the field `URL` |

A name in an expression is a field of the recordset. An expression may also use the report's own values and the library's functions. The page footer holds `=Page & ' of ' & Pages`, which gives the page number, and the page header holds `="Printed: " & Now()`.

![The first page of the country report in its preview window: a header "Country Population", then one row per country with its number, name, a check mark ticked for China and India, the population, the running sum and a QR code. The footer reads "Printed:" with a date and time, and "1 of 999". Below the page are buttons to go to the first, previous, next and last page, the page number, and the zoom.](Images/Sample_0_CountryReport.png){:width="468" height="697"}

The footer of the first page reads `1 of 999`. [**Pages**](../../tB/Packages/VB/Report/#pages) starts at 999, and the report lowers it only once it has rendered enough pages to know the real count.

The two running figures use the label's **DataFieldAggregate** property, set to `vbAggregateSum`. The report adds the expression's value to a total as it passes each record, so a label that sums `=1` counts the records. [Label](../../tB/Packages/VB/Label/#datafieldaggregate) describes the property, and [Report](../../tB/Packages/VB/Report/#recordset-binding) describes the binding. The text of a label with no **DataField** is fixed, such as `COUNTRY NAME` in the page header.

## The first data source: an ADODB recordset

`GetADODBRecordset` makes the recordset that the report reads. It creates the object with **CreateObject** and declares its columns, then fills it:

```tb inert=excerpt
Set rs = CreateObject("ADODB.Recordset")
fields = Array("Country", "Population", "URL")

With rs
    .Fields.Append fields(0), 200, 50 ' Country field (type: adVarChar, size: 50)
    .Fields.Append fields(1), 5       ' Population field (type: adDouble)
    .Fields.Append fields(2), 200, 50 ' URL field (type: adVarChar, size: 50)
    .Open
End With
```

A recordset made like this has no database behind it. Each row is added with **AddNew** and **Update**, and the function ends with `Return rs`, the twinBASIC form of [**Return**](../../tB/Core/Return) that returns a value from a function. The report accepts any object that has **EOF**, **MoveNext** and a **Fields** collection, so an ADODB recordset from a database works in the same way.

> [!NOTE]
> The sample writes the type of each column as a number, `200` and `5`, with a comment that names the ADO constant. Real code should name them, so that the line explains itself and a wrong number is easy to see:
>
> ```tb check_build
> Private Const adVarChar As Long = 200
> Private Const adDouble As Long = 5
>
> Private Function NewCountryRecordset() As Object
>     Dim rs As Object = CreateObject("ADODB.Recordset")
>     With rs
>         .Fields.Append "Country", adVarChar, 50
>         .Fields.Append "Population", adDouble
>         .Open
>         .AddNew
>         .Fields("Country").Value = "Chad"
>         .Fields("Population").Value = 16
>         .Update
>     End With
>     Return rs
> End Function
> ```

The variable is declared **As Object**, so the calls are late-bound: the compiler does not check the names `Fields`, `Append` and `AddNew`, and a misspelling fails when the line runs. A comment in the sample says the list is of the top 30 countries, and the array holds 100.

## The second data source: a class that implements ITbRecordset

The second report needs no ADO. Its data is an array in a class, and the class implements **ITbRecordset**, the interface that the report engine reads. The interface has three members:

| Member | What the report does with it |
|---|---|
| **EOF** | asks whether the records have run out |
| **MoveNext** | moves to the next record |
| **GetFieldBinder** | asks for the object that answers for a field name |

The class declares them with [**Implements**](../../tB/Core/Implements), and each implementation is **Private** and named with the interface's name as a prefix:

```tb check_build
Class CustomRecordset

    Implements ITbRecordset

    Private RecordIdx As Long
    Private Data As Variant

    Private Property Get ITbRecordset_EOF() As Boolean
        If RecordIdx < UBound(Data) Then Return False
        Return True
    End Property

    Private Sub ITbRecordset_MoveNext()
        RecordIdx += 1
    End Sub

    Private Function ITbRecordset_GetFieldBinder(ByRef FieldName As String) As Object
        Return Me
    End Function

    Public Property Get Country() As String
        Return Data(RecordIdx)(0)
    End Property

    Public Property Get GDP() As Decimal
        Return Data(RecordIdx)(1)
    End Property
End Class
```

**GetFieldBinder** returns `Me` for every field name, so the same object answers all of them. The expression `=Country` in a label then reads the public property **Country** of the class, and `=GDP` reads **GDP**. The two properties return the entry at the current index, and **MoveNext** adds 1 to the index. The class is in the same `.twin` file as the report's class. `Sub New` of the class fills `Data` with an array of arrays, one `Array(name, value)` for each country, and `Report_Load` assigns the recordset with `Set Me.Recordset = New CustomRecordset`. The **GDP** property returns a [**Decimal**](../../tB/Core/Decimal), the exact decimal type that twinBASIC has.

![The first page of the custom recordset report in its preview window: a header "Custom Recordset Report", then one row per country with its number, name, GDP in US dollars and the running sum, from the United States to Belgium.](Images/Sample_0_CustomReport.png){:width="468" height="697"}

### The sample's EOF stops one record early

As in an ADO recordset, **EOF** means that the position is past the last record. The report stops when **EOF** returns **True**, and does not read the entry that the index is on. The sample's **EOF** returns **True** while `RecordIdx` is still on the last entry, so that entry is never read: a recordset of three entries is read at positions 0 and 1 only. The report shows 100 of the array's 101 countries, and Afghanistan, the last one, is missing. **EOF** should be true only when the index has gone past the end:

```tb check_build
Private Class CountryList
    Implements ITbRecordset

    Private m_names As Variant
    Private m_index As Long

    Sub New()
        m_names = Array("Chad", "Peru", "Togo")
    End Sub

    Private Property Get ITbRecordset_EOF() As Boolean
        Return m_index > UBound(m_names)
    End Property

    Private Sub ITbRecordset_MoveNext()
        m_index += 1
    End Sub

    Private Function ITbRecordset_GetFieldBinder(ByRef FieldName As String) As Object
        Return Me
    End Function

    Public Property Get Country() As String
        Return m_names(m_index)
    End Property
End Class
```

A class that backs a report with more than a handful of rows would read them from a file or a database as the report asks, not hold them in a `Variant`. The interface lets it do that, since the report asks for one record at a time.

## Where to go next

- [Report class](../../tB/Packages/VB/Report/) -- sections, the **Recordset** property, caption placeholders, zoom and printing.
- [Designing reports](../../tB/IDE/Reports/) -- the report designer, the sections and the seven tools of its Toolbox.
- [Label](../../tB/Packages/VB/Label/), [CheckMark](../../tB/Packages/VB/CheckMark/) and [QRCode](../../tB/Packages/VB/QRCode/) -- the controls the sample places in its detail section.
- [Interfaces and CoClasses](../../Features/Language/Interfaces-CoClasses) -- how a class implements an interface.
