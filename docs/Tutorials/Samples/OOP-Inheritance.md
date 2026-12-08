---
title: "Sample 23: OOP Inheritance Example (Animals)"
parent: Samples
grand_parent: Tutorials
nav_order: 26
permalink: /Tutorials/Samples/OOP-Inheritance
---

# Sample 23: OOP Inheritance Example (Animals)
{: .no_toc }

This sample is a small family of classes: an `Animal`, the `Dog` and `Cat` that inherit from it, and a `GuardDog` that inherits from `Dog`. Each animal can speak, and each kind speaks differently. A fifth class, `AnimalWatcher`, listens for the event that an animal raises when it speaks. The sample shows how a class inherits from another, how a derived class replaces a procedure of its base class, and how an event that the base class declares reaches code outside the family.

![Sample 23 in the code editor: the DemoAnimals procedure with its CodeLens bar, over the DEBUG CONSOLE, where Rex, Rover and Misty speak and give their ages.](Images/Sample_23.png){:width="690" height="680"}

The sample is in [the samples repository](https://github.com/twinbasic/samples/tree/main/Sample%2023.%20%20%20%20OOP%20Inheritance%20Example%20%28Animals%29). To open it in the IDE, choose **New / Open Project**, then the **Samples** section, and open the card **OOP Inheritance Example (Animals)**; [Samples](../../tB/IDE/Starting/Samples) describes how a sample opens. [Inheritance](../../Features/Language/Inheritance) is the reference for the language features it uses, and has the full rules for constructors in a derived class. This page follows the sample through, and goes further on the event.

- TOC
{:toc}

## What you need and how to run it

The project is a Standard EXE with no `Sub Main`, so **Start** (<kbd>F5</kbd>) ends with a compile error, because there is no startup procedure. Run the demonstration this way:

1. Open `Main.twin`.
2. Put the caret inside `Sub DemoAnimals`.
3. Press <kbd>F6</kbd>.

[**F6**](../../tB/IDE/Debugging/Running#run-or-preview) runs the one procedure, and the sample's output appears in the DEBUG CONSOLE. The CodeLens **▶ run** link above the procedure does the same. The sample needs nothing else, and writes nothing to disk. All its output goes to the console with [**Debug.Print**](../../tB/Modules/Debug), which writes to the console.

## The hierarchy

```text
Animal
  |-- Dog
  |     `-- GuardDog
  `-- Cat
```

Each class has a file of its own, and the file name is the class name. `Animal` is the *base class*, and `Dog`, `Cat` and `GuardDog` are *derived classes*. A derived class has everything its base class has, and adds or replaces members. A `GuardDog` is a `Dog`, which is an `Animal`, so code that expects an `Animal` accepts all four.

## The base class

`Animal` holds what every animal has, and one hook for what differs:

```tb check_build projname=sample23-animals
Private Class Animal
    Protected _name As String
    Protected _dob As Date  ' date of birth

    Public Event Spoke(ByVal sound As String)

    Public Sub New(name As String, dob As Date)
        _name = name
        _dob = dob
    End Sub

    Public Sub Speak()
        Dim s As String
        s = GetSound()
        RaiseEvent Spoke(s)
        Debug.Print _name & " says: " & s
    End Sub

    ' --- Overridable hook for derived classes ---
    Protected Overridable Function GetSound() As String
        GetSound = ""
    End Function
End Class
```

Four things matter here.

- **Protected** members are visible inside `Animal` and inside every class that inherits from it, and not outside. `_name` and `_dob` are fields that the derived classes can read, and no code outside the family can touch. The [**Protected**](../../tB/Core/Protected) page describes the modifier.
- **Overridable** marks a procedure that a derived class may replace. `GetSound` returns an empty string in `Animal`, and each kind of animal replaces it.
- **Speak** is the procedure that callers use, and it is not overridable. It asks `GetSound` for the sound, and it uses whichever version belongs to the object's own class. The same call, `Speak`, therefore does a different thing for each class. This is *polymorphism*: the caller does not need to know which kind of animal it holds.
- **Sub New** is the constructor. It runs when the object is created, and its arguments come from the **New** call. Constructors are not inherited, so each derived class writes its own.

The class is **Private**, like all the sample's classes. A class that is not private is available to COM, and COM makes objects with no arguments, so a public class whose constructor needs arguments does not compile. [Inheritance](../../Features/Language/Inheritance#example-animal-class-hierarchy) gives the three fixes.

## Derived classes

`Dog` states the base class with [**Inherits**](../../Features/Language/Inheritance#inherits-for-complete-oop), calls the base constructor, and replaces the sound:

```tb check_build projname=sample23-animals
Private Class Dog
    Inherits Animal

    Protected _breed As String

    Public Sub New(name As String, dob As Date, breed As String)
        Animal.New(name, dob)               ' we can explicitly call base constructors from within our constructor
        _breed = breed
    End Sub

    ' Override:
    Protected Overridable Function GetSound() As String Overrides Animal.GetSound
        GetSound = "woof"
    End Function
End Class
```

`Animal.New(name, dob)` runs the base constructor. It must be called here, because `Animal`'s constructor takes arguments and nothing else will call it: without the call, the code compiles and runs, and `_name` stays empty. [Constructors in Derived Classes](../../Features/Language/Inheritance#constructors-in-derived-classes) has every case.

The clause **Overrides** `Animal.GetSound` after the declaration says which base procedure this one replaces. The compiler checks that it exists, and that it is overridable. `Dog`'s version is also **Overridable**, so that a class can override it again, and `GuardDog` does:

```tb check_build projname=sample23-animals
Private Class GuardDog
    Inherits Dog

    Protected _onDuty As Boolean

    Public Sub New(name As String, dob As Date, breed As String)
        Dog.New(name, dob, breed)           ' we can explicitly call base constructors from within our constructor
        _onDuty = True
    End Sub

    ' Multi-level override (overriding Dog's override):
    Protected Function GetSound() As String Overrides Dog.GetSound
        If _onDuty Then
            GetSound = "WOOF!"
        Else
            GetSound = "woof"
        End If
    End Function
End Class
```

```tb hidden projname=sample23-animals
Private Class Cat
    Inherits Animal

    Public Sub New(name As String, dob As Date)
        Animal.New(name, dob)
    End Sub

    Protected Function GetSound() As String Overrides Animal.GetSound
        GetSound = "meow"
    End Function
End Class
```

A guard dog on duty shouts, and off duty it barks like any dog. The constructor of `GuardDog` calls `Dog.New`, which calls `Animal.New`. `Cat`'s `GetSound` is not marked **Overridable**, so no class can inherit from `Cat` and override it. That is deliberate: a class can close a procedure to further overriding. [Inheritance](../../Features/Language/Inheritance#example-animal-class-hierarchy) lists the error the compiler gives when a class tries.

## An event of the base class

`Animal` declares the event `Spoke` with [**Event**](../../tB/Core/Event) and raises it with [**RaiseEvent**](../../tB/Core/RaiseEvent) each time an animal speaks. Because `Dog` and `Cat` inherit from `Animal`, the event is a member of both. A class outside the family can listen with [**WithEvents**](../../tB/Core/WithEvents):

```tb check_build projname=sample23-animals
Private Class AnimalWatcher
    Public WithEvents D As Dog
    Public WithEvents C As Cat

    Public Sub New(d As Dog, c As Cat)
        Set Me.D = d
        Set Me.C = c
    End Sub

    Private Sub D_Spoke(ByVal sound As String)
        Debug.Print "[Watcher] Dog spoke: " ; sound
    End Sub

    Private Sub C_Spoke(ByVal sound As String)
        Debug.Print "[Watcher] Cat spoke: " ; sound
    End Sub
End Class
```

A **WithEvents** field names the type whose events it receives. Its handlers are named after the field and the event: `D_Spoke` for the event `Spoke` of the field `D`. The watcher gets its animals through its constructor and keeps them in the two fields, and from then on each `Spoke` of the dog and the cat runs a handler. The event is declared in `Animal` and received from `Dog` and `Cat`, with no code in either class.

The watcher is given a `Dog` and a `Cat`. It is not given the guard dog, so Rover's speech raises no watcher output. A `GuardDog` is a `Dog` and would be accepted in the place of one.

## Running the demonstration

`DemoAnimals` is in a [**Module**](../../tB/Core/Module), since a procedure cannot stand alone in a file. It creates the objects, with each variable declared and given its value in one statement:

```tb check_build projname=sample23-animals
Dim myDog As Dog = New Dog("Rex", #10-Feb-2019#, "Labrador")
Dim myGuardDog As GuardDog = New GuardDog("Rover", #01-Jun-2018#, "German Shepherd")
Dim myCat As Cat = New Cat("Misty", #20-Nov-2022#)
Dim watcher As AnimalWatcher = New AnimalWatcher(myDog, myCat)
```

[Inline Variable Initialization](../../Features/Language/Inline-Initialization) describes the form. The routine then prints each animal's age and makes it speak, and turns the guard dog's duty off to make it speak a second time. The console shows:

```text
Rex age:  <years>
[Watcher] Dog spoke: woof
Rex says: woof
Rover age:  <years>
Rover says: WOOF!
Rover says: woof
Misty age:  <years>
[Watcher] Cat spoke: meow
Misty says: meow
```

The ages depend on the day the sample runs. The watcher's line comes before the animal's own, because `Speak` raises the event before it prints. Rover has no watcher line, and speaks twice with different sounds: `GetSound` of `GuardDog` ran both times, and the object's `_onDuty` field decided.

## Shortcuts in the sample

- **Protected fields.** `_name`, `_dob`, `_breed` and `_onDuty` are fields that every derived class can change. That suits a short example. In a larger hierarchy, keep the fields **Private** and give the derived classes **Protected** properties, so that a rule such as "a name is never empty" lives in one class.
- **No handling of a bad date.** `AgeYears` assumes `_dob` is a past date. A date of birth in the future gives a negative age, and `Animal.New` does not check for it.
- **The output is in the DEBUG CONSOLE only.** The routine is a demonstration run from the IDE. A real program would return its results, or show them in a window, so the code that uses the classes decides where they go.

## Where to go next

- [Inheritance](../../Features/Language/Inheritance) -- **Inherits**, **Implements Via** and every rule for constructors of derived classes.
- [Sample 7: Package](Package) -- to share classes between projects, put them in a package.
- [Interfaces and CoClasses](../../Features/Language/Interfaces-CoClasses) -- the other way to share a shape between classes.
- [WithEvents](../../tB/Core/WithEvents), [Event](../../tB/Core/Event) and [RaiseEvent](../../tB/Core/RaiseEvent) -- the event statements.
- [Running a project](../../tB/IDE/Debugging/Running) -- **Start**, <kbd>F6</kbd> and what the console shows.
- [Handler Method Syntax](../../Features/Language/Handlers) -- the other way to name an event handler.
