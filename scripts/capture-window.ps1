$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public class Win32Capture {
  public delegate bool EnumProc(IntPtr hWnd, IntPtr lParam);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc cb, IntPtr l);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT r);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr hWnd, IntPtr hdcBlt, uint nFlags);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left, Top, Right, Bottom; }
}
"@

$outDir = Join-Path $PSScriptRoot "..\docs\screenshots"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$name = $args[0]
if (-not $name) { $name = "shot.png" }
$outPath = Join-Path $outDir $name

$targets = New-Object System.Collections.Generic.List[object]
[Win32Capture]::EnumWindows({
  param($h, $l)
  if (-not [Win32Capture]::IsWindowVisible($h)) { return $true }
  $sb = New-Object System.Text.StringBuilder 512
  [void][Win32Capture]::GetWindowText($h, $sb, 512)
  $t = $sb.ToString()
  if ($t -eq 'EZ Soundboard' -or $t -like 'EZ Soundboard*') {
    $r = New-Object Win32Capture+RECT
    [void][Win32Capture]::GetWindowRect($h, [ref]$r)
    $w = $r.Right - $r.Left
    $hgt = $r.Bottom - $r.Top
    if ($w -gt 200 -and $hgt -gt 200) {
      $targets.Add([pscustomobject]@{ Handle = $h; Title = $t; W = $w; H = $hgt; X = $r.Left; Y = $r.Top })
    }
  }
  return $true
}, [IntPtr]::Zero) | Out-Null

if ($targets.Count -eq 0) { throw "No EZ Soundboard window found" }
$win = $targets | Sort-Object W -Descending | Select-Object -First 1
Write-Host "Capturing '$($win.Title)' $($win.W)x$($win.H) at $($win.X),$($win.Y)"

[void][Win32Capture]::ShowWindow($win.Handle, 9) # SW_RESTORE
[void][Win32Capture]::SetForegroundWindow($win.Handle)
Start-Sleep -Milliseconds 400

$bmp = New-Object System.Drawing.Bitmap $win.W, $win.H
$g = [System.Drawing.Graphics]::FromImage($bmp)
$hdc = $g.GetHdc()
# PW_RENDERFULLCONTENT = 2
$ok = [Win32Capture]::PrintWindow($win.Handle, $hdc, 2)
$g.ReleaseHdc($hdc)
$g.Dispose()
if (-not $ok) { $bmp.Dispose(); throw "PrintWindow failed" }

$bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()
Write-Host "Saved $outPath"
Get-Item $outPath | Select-Object FullName, Length
