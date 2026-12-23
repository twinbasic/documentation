---
title: SkCubicResampler
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkCubicResampler
attribution: skia
---

# SkCubicResampler type
{: .no_toc }

An **SkCubicResampler** holds the two numbers, *B* and *C*, of a cubic filter that reads the pixels of an image when it is drawn at another size. [**SetCubic**](SkSamplingOptions#setcubic) of [**SkSamplingOptions**](SkSamplingOptions) takes one.

The filters are those of Don P. Mitchell and Arun N. Netravali, *Reconstruction Filters in Computer Graphics* (1988). Each of *B* and *C* is from 0 to 1. Two pairs are in common use, and each has a method that sets it:

| Filter | B | C | Method |
|:-------|:--|:--|:-------|
| Mitchell | `1/3` | `1/3` | [**SetMitchell**](#setmitchell) |
| Catmull-Rom | `0` | `1/2` | [**SetCatmullRom**](#setcatmullrom) |

```tb check_build check_run
Dim resampler As SkCubicResampler
resampler.SetCatmullRom
Dim sampling As SkSamplingOptions
sampling.SetCubic resampler
Debug.Print sampling.UseCubic    ' True
Debug.Print sampling.CubicC      ' 0.5
```

[**SetMitchell**](SkSamplingOptions#setmitchell) and [**SetCatmullRom**](SkSamplingOptions#setcatmullrom) of **SkSamplingOptions** set the same two filters with no **SkCubicResampler**.

A new **SkCubicResampler** is `0` in both numbers. It holds only numbers, so `b = a` copies it.

* TOC
{:toc}

## Fields

### B
{: .no_toc }

The *B* number of the filter. **Single**.

### C
{: .no_toc }

The *C* number of the filter. **Single**.

## Methods

### SetCatmullRom
{: .no_toc }

Sets the filter of Catmull and Rom: *B* `0` and *C* `0.5`.

Syntax: *resampler*.**SetCatmullRom**

### SetMitchell
{: .no_toc }

Sets the filter of Mitchell and Netravali: *B* and *C* `1/3` each.

Syntax: *resampler*.**SetMitchell**

## See Also

- [SkSamplingOptions](SkSamplingOptions) type
- [SkImage](SkImage) type
