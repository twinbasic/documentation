---
title: Color
parent: Types
grand_parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/Types/Color
has_toc: false
---

# Color type
{: .no_toc }

A colour with an alpha (opacity) channel and red, green and blue channels of 8 bits each.

<!-- test: Ty_ColorTests.Color_HoldsOneLongField -->
**Color** is the colour that pens, brushes, **Clear** and the drawing methods take, and that [**Bitmap.Pixel**](../Bitmap#pixel) returns. It holds one **Long** field, **argb**, laid out as `&HAARRGGBB`: alpha in the top byte, then red, green and blue. Alpha 255 is opaque and 0 is fully transparent. It mirrors the `Color` class of the GDI+ C++ wrapper.
<!-- /test -->


| Byte of **argb** | Channel | Shift |
|---|---|---|
| top | alpha | 24 ([**AlphaShift**](../Enumerations/ColorShift)) |
| second | red | 16 |
| third | green | 8 |
| lowest | blue | 0 |

The common named colours (`Colors.Red`, `Colors.AliceBlue`, ...) are in the module [**Colors**](../Colors); each is an opaque **Color**, except **Transparent**.

<!-- test: Ty_ColorTests.Declared_IsTransparentBlackNotBlack, Ty_ColorTests.Declared_DrawsNothing -->
> [!NOTE] 1.0.2.0
> A variable declared with `Dim c As Color` holds 0: a fully transparent black, not black. Drawing with it shows nothing. Create colours with the module function **Color**, which gives an opaque colour.

## Creating

Syntax: **Color**( ) \
Syntax: **NoColor**( ) \
Syntax: **Color**( *r*, *g*, *b* ) \
Syntax: **Color**( *a*, *r*, *g*, *b* ) \
Syntax: **ColorFromARGB**( *argb* ) \
Syntax: **ColorFromVB**( *value* )

<!-- test: Ty_ColorTests.Color_FormsGiveTheDocumentedValues -->
These module functions return a new colour.

**Color**( ) returns opaque black, `&HFF000000`. **NoColor**( ) returns 0, which is transparent black and is what **IsNull** tests for.

*r*, *g*, *b*
: *required* **Long** values for the red, green and blue channels, 0 to 255. The alpha channel is 255.

*a*
: *required* A **Long** for the alpha channel, 0 to 255.

*argb*
: *required* A **Long** that is stored as it is, in the layout `&HAARRGGBB`.

*value*
: *required* A Visual Basic colour, described under [Visual Basic colours](#visual-basic-colours).
<!-- /test -->

<!-- test: Ty_ColorTests.Color_ChannelsAreMaskedWithoutError -->
> [!NOTE] 1.0.2.0
> The channel arguments are masked with `&HFF` and are not checked: `Color(300, -1, 0, 256)` is `&H2CFF0000`. No error is raised.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Debug.Print Hex$(Color(&H22, &H33, &H44).Value)                  ' FF223344
Debug.Print Hex$(Color(&H11, &H22, &H33, &H44).Value)            ' 11223344
Debug.Print Hex$(ColorFromARGB(&H80112233).Value)                ' 80112233
Debug.Print Hex$(ColorFromVB(vbRed).Value)                       ' FFFF0000
Debug.Print Hex$(Colors.Orange.Value)                            ' FFFFA500
Debug.Print Hex$(Color().Value)                                  ' FF000000
Debug.Print NoColor().IsNull                                     ' True
Dim blank As Color
Debug.Print blank.IsNull                                         ' True
Debug.Print Hex$(Color(300, -1, 0, 256).Value)                   ' 2CFF0000
```

## Channels

### Alpha, Red, Green, Blue

Syntax: *color*.**Alpha** [ = *value* ] As **Integer**

<!-- test: Ty_ColorTests.Channels_GettersAndAliasesAgree, Ty_ColorTests.Channels_SetterOutOfRangeRaisesOverflowAndKeepsTheColour -->
Returns or sets one channel. **A**, **R**, **G** and **B** are the same four properties under shorter names.

The getters return an **Integer** from 0 to 255. The setters take a **Byte**: a value outside 0 to 255 raises error 6, *Overflow*, and the colour is not changed.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim c As Color = Color(&H11, &H22, &H33, &H44)
Debug.Print c.Alpha & " " & c.Red & " " & c.Green & " " & c.Blue          ' 17 34 51 68
Debug.Print c.A & " " & c.R & " " & c.G & " " & c.B                       ' 17 34 51 68
c.Red = 200: c.Green = 100: c.Blue = 50: c.Alpha = 25
Debug.Print Hex$(c.Value)                                                 ' 19C86432
On Error Resume Next
c.Alpha = 300
Debug.Print Err.Number                                                    ' 6
```

## The whole value

### Value

Syntax: *color*.**Value** [ = *argb* ] As **Long**

<!-- test: Ty_ColorTests.Value_AndArgbFieldAreTheSame, Ty_ColorTests.IsTransparent_IsTrueOnlyForTheExactValue -->
Returns or sets the colour as `&HAARRGGBB`. The field **argb** holds the same number.

### IsNull

Syntax: *color*.**IsNull** As **Boolean**

Read-only. **True** when the value is 0.

### IsTransparent

Syntax: *color*.**IsTransparent** As **Boolean**

Read-only. **True** only when the value is exactly `&H00FFFFFF`, the value of **Colors.Transparent**. A colour with alpha 0 and other channels is not reported as transparent.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim c As Color
c.Value = &H80FF0000
Debug.Print Hex$(c.argb)                                         ' 80FF0000
Debug.Print c.IsNull                                             ' False
Debug.Print Colors.Transparent.IsTransparent                     ' True
Debug.Print Color(0, 0, 0, 0).IsTransparent                      ' False
```

## Visual Basic colours

<!-- test: compile ColorOfOneNumberDoesNotCompile, compile SolidBrushOfANumberDoesNotCompile, compile PenOfANumberDoesNotCompile -->
Visual Basic and Windows keep a colour as `&H00BBGGRR`, with red in the lowest byte. **Color** keeps it as `&HAARRGGBB`. So that the two are not mixed up, no function of the package takes a bare number as a colour: `SolidBrush(vbRed)` and `Color(vbRed)` do not compile. [**VBGraphics**](../VBGraphics) is the exception: its **Line**, **Circle** and **PSet** take a Visual Basic colour, as they do in Visual Basic.
<!-- /test -->

### ColorFromVB

Syntax: **ColorFromVB**( *value* As **OLE_COLOR** ) As **Color**

<!-- test: Ty_ColorTests.ColorFromVB_ReadsAVBColourAndMakesItOpaque, Ty_ColorTests.ColorFromVB_SystemColourIsTranslated, Ty_ColorTests.SolidBrush_ColorFromVB_DrawsTheVBColour, Ty_ColorTests.Pen_ColorFromVB_DrawsTheVBColour, Ty_ColorTests.Clear_ColorFromVB_ClearsToTheVBColour, Ty_ColorTests.SolidBrush_ColorFromVBIsOpaque_ColorFromARGBKeepsTheAlpha, Br_BrushColourTests.ColorFromVB_AnARGBValue_RaisesError5 -->
Returns an opaque colour from a Visual Basic colour. *value* is a constant such as `vbRed`, the result of the `RGB` function, or the value of a property such as **BackColor**. A system colour, such as `vbButtonFace`, gives the colour that Windows currently uses for it.

A number that is not a Visual Basic colour, such as the ARGB value of an opaque colour, raises error [5](tb:Errors#5), *Invalid procedure call or argument*. Not every ARGB value is refused: one whose alpha is 0, 2 or `&H80` can also be a valid Visual Basic colour, and is read as that. Use **ColorFromARGB** for an ARGB value.
<!-- /test -->

### ToVB

Syntax: *color*.**ToVB**( ) As **OLE_COLOR**

<!-- test: Ty_ColorTests.ToVB_ReturnsTheVBLayout, Ty_ColorTests.ColorFromVB_And_ToVB_GoBothWays -->
Returns the colour as a Visual Basic colour, `&H00BBGGRR`. A Visual Basic colour has no alpha channel, so the alpha is dropped.
<!-- /test -->

```tb check_build check_run
Dim c As Color = ColorFromVB(RGB(&H22, &H33, &H44))
Debug.Print Hex$(c.Value)                                        ' FF223344
Debug.Print Hex$(c.ToVB())                                       ' 443322
Debug.Print c.ToVB() = RGB(&H22, &H33, &H44)                     ' True
Debug.Print ColorFromVB(vbButtonFace).Alpha                      ' 255
On Error Resume Next
c = ColorFromVB(&HFFFF0000)
Debug.Print Err.Number                                           ' 5
```

## Red, green and blue as numbers

### GetRGBB, GetRGBI, GetRGBL

Syntax: *color*.**GetRGBB**( *r* As **Byte**, *g* As **Byte**, *b* As **Byte** ) \
Syntax: *color*.**GetRGBI**( *r* As **Integer**, *g* As **Integer**, *b* As **Integer** ) \
Syntax: *color*.**GetRGBL**( *r* As **Long**, *g* As **Long**, *b* As **Long** )

<!-- test: Ty_ColorTests.GetRGB_ReturnsTheChannelsInTheGivenType -->
Return the three channels, 0 to 255, in variables of the given type.
<!-- /test -->

### GetRGBS, GetRGBD

Syntax: *color*.**GetRGBS**( *r* As **Single**, *g* As **Single**, *b* As **Single** ) \
Syntax: *color*.**GetRGBD**( *r* As **Double**, *g* As **Double**, *b* As **Double** )

<!-- test: Ty_ColorTests.GetRGBSAndD_ReturnPercentages -->
Return the three channels as percentages: 0 to 100.
<!-- /test -->

### SetRGB

Syntax: *color*.**SetRGB**( *r*, *g*, *b* )

<!-- test: Ty_ColorTests.SetRGB_ClampsAndKeepsTheAlpha -->
Sets the three channels from **Long** values, 0 to 255. A value outside the range is clamped to it. The alpha channel is not changed.
<!-- /test -->

### SetRGBD

Syntax: *color*.**SetRGBD**( *r*, *g*, *b* )

<!-- test: Ty_ColorTests.SetRGBD_TakesPercentagesClampsAndKeepsTheAlpha -->
Sets the three channels from **Double** values given as percentages, 0 to 100, clamped to that range. The alpha channel is not changed.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim c As Color = Color(&H80, 255, 0, 0)
Dim r As Long, g As Long, b As Long
c.GetRGBL r, g, b
Debug.Print r & " " & g & " " & b                                ' 255 0 0
Dim rs As Single, gs As Single, bs As Single
c.GetRGBS rs, gs, bs
Debug.Print rs & " " & gs & " " & bs                             ' 100 0 0
c.SetRGB 300, -5, 128
Debug.Print Hex$(c.Value)                                        ' 80FF0080
c.SetRGBD 100, 0, 0
Debug.Print Hex$(c.Value)                                        ' 80FF0000
```

## Hexadecimal text

### AsHexRGB, AsHexRGBA

Syntax: *color*.**AsHexRGB**( ) As **String** \
Syntax: *color*.**AsHexRGBA**( ) As **String**

<!-- test: Ty_ColorTests.AsHex_ReturnsUpperCaseText -->
Return the colour as `#rrggbb`, or as `#rrggbbaa`, in upper case hexadecimal.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim c As Color = Color(&H11, &H22, &H33, &H44)
Debug.Print c.AsHexRGB()                                         ' #223344
Debug.Print c.AsHexRGBA()                                        ' #22334411
```

## Hue, saturation and lightness

Hue is in degrees, from 0 up to but not including 360. Saturation, lightness and alpha are percentages, 0 to 100.

### GetHSL, GetHSLA

Syntax: *color*.**GetHSL**( *hOut* As **Single**, *sOut* As **Single**, *lOut* As **Single** ) \
Syntax: *color*.**GetHSLA**( *hOut* As **Single**, *sOut* As **Single**, *lOut* As **Single**, *aOut* As **Single** )

<!-- test: Ty_ColorTests.GetHSL_ReturnsHueInDegreesAndPercentages -->
Return the hue, saturation and lightness, and for **GetHSLA** the alpha as well.
<!-- /test -->

### SetHSL, SetHSLA

Syntax: *color*.**SetHSL**( *h*, *s*, *l* ) \
Syntax: *color*.**SetHSLA**( *h*, *s*, *l*, *a* )

<!-- test: Ty_ColorTests.SetHSL_KeepsTheAlphaAndSetHSLASetsIt -->
Set the channels from a hue, saturation and lightness, clamped to their ranges. **SetHSL** keeps the alpha of the colour; **SetHSLA** sets it from *a*. A colour declared with `Dim` has alpha 0, so call **SetHSLA**, or set **Alpha**, to make it visible.
<!-- /test -->

### RotatedHue, RotateHue

Syntax: *color*.**RotatedHue**( *by* ) As **Color** \
Syntax: *color*.**RotateHue**( *by* )

<!-- test: Ty_ColorTests.RotatedHue_KeepsTheAlpha, Ty_ColorTests.RotateHue_KeepsTheAlpha, Ty_ColorTests.RotatedHue_ByZeroKeepsTheAlpha, Ty_ColorTests.RotatedHue_ColoursAreTheRotatedOnesWhenTheAlphaIsSetAgain -->
**RotatedHue** returns the colour with its hue turned by *by*, which may be negative or above 360. **RotateHue** changes the colour itself. Both keep the alpha channel.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim orange As Color = Color(255, 128, 0)
Dim h As Single, s As Single, l As Single
orange.GetHSL h, s, l
Debug.Print Round(h) & " " & Round(s) & " " & Round(l)           ' 30 100 50
Dim c As Color = Color(255, 255, 255)
c.SetHSL 120, 100, 50
Debug.Print Hex$(c.Value)                                        ' FF00FF00
c.SetHSLA 240, 100, 50, 100
Debug.Print Hex$(c.Value)                                        ' FF0000FF
Dim red As Color = Color(255, 0, 0)
Dim green As Color = red.RotatedHue(120)
Debug.Print Hex$(green.Value)                                    ' FF00FF00
```

## Inverting

### Inverse

Syntax: *color*.**Inverse** [ = *source* ] As **Color**

<!-- test: Ty_ColorTests.Inverse_IsTheNegativeAndKeepsTheAlpha -->
Returns the colour with each of red, green and blue replaced by 255 less its value: the negative of the colour. The alpha channel is kept. Setting it makes the colour the inverse of *source*.

### Invert

Syntax: *color*.**Invert**

Replaces the colour by its inverse.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim c As Color = Color(&H22, &H33, &H44)
Debug.Print Hex$(c.Inverse.Value)                                ' FFDDCCBB
c.Invert
Debug.Print Hex$(c.Value)                                        ' FFDDCCBB
Dim z As Color
z.Inverse = Color(10, 20, 30)
Debug.Print Hex$(z.Value)                                        ' FFF5EBE1
```

## Functions

### MakeARGB

Syntax: **MakeARGB**( *a*, *r*, *g*, *b* ) As **Long**

<!-- test: Ty_ColorTests.MakeARGB_MasksEachChannel -->
Returns `&HAARRGGBB` from four **Long** values. Each is masked with `&HFF`.
<!-- /test -->

### HueToValue

Syntax: **HueToValue**( *hue*, *m1*, *m2* ) As **Single**

<!-- test: Ty_ColorTests.HueToValue_FollowsTheHslAlgorithm -->
The helper step of the conversion from hue to a channel, as in the HSL algorithm of CSS. *hue* is a fraction of a full turn from -1 to 1; *m1* and *m2* are the two lightness-derived values, 0 to 1, and the result is in the same range.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Debug.Print Hex$(MakeARGB(1, 2, 3, 4))                           ' 1020304
Debug.Print Hex$(MakeARGB(256, -1, 3, 4))                        ' FF0304
Debug.Print HueToValue(0.1, 0.2, 0.8)                            ' 0.56
```

## See Also

- [Colors](../Colors) module -- the named colours
- [ColorMatrix](ColorMatrix) type -- transformations of colours
- [Types](.) -- the types of the package
- [Color](https://learn.microsoft.com/en-us/windows/win32/api/gdipluscolor/nl-gdipluscolor-color) -- the GDI+ class on Microsoft Learn
