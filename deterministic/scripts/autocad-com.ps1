param(
  [string]$Action = "status",
  [string]$ParamsJson = "{}"
)
$ErrorActionPreference = "Stop"
function Emit($obj) {
  $obj | ConvertTo-Json -Compress -Depth 8
}
function ToPoint($v) {
  $x = [double]$v[0]; $y = [double]$v[1]
  $z = 0.0
  if ($null -ne $v -and $v.Count -gt 2) { $z = [double]$v[2] }
  return [double[]]@($x, $y, $z)
}
try {
  $p = $ParamsJson | ConvertFrom-Json
  $acad = [Runtime.InteropServices.Marshal]::GetActiveObject("AutoCAD.Application")
  $doc = $acad.ActiveDocument
  $ms = $doc.ModelSpace
  $act = $Action.ToLowerInvariant()
  switch ($act) {
    "status" {
      Emit @{ ok = $true; mode = "com"; name = $acad.Name; version = $acad.Version; document = $doc.Name; path = $doc.FullName; entities = $ms.Count; layers = $doc.Layers.Count }
    }
    "inspect" {
      $counts = @{}
      foreach ($e in $ms) { $n = $e.ObjectName; if ($counts.ContainsKey($n)) { $counts[$n]++ } else { $counts[$n] = 1 } }
      Emit @{ ok = $true; document = $doc.Name; path = $doc.FullName; entities = $ms.Count; layers = $doc.Layers.Count; counts = $counts }
    }
    "new" {
      $acad.Documents.Add() | Out-Null
      Emit @{ ok = $true; entities = 0 }
    }
    "create_layer" {
      $name = [string]$p.name; if (-not $name) { $name = "SELM" }
      $layer = $doc.Layers.Add($name)
      if ($p.color) {
        $hex = ([string]$p.color).TrimStart("#")
        if ($hex.Length -eq 6) {
          $r = [Convert]::ToInt32($hex.Substring(0,2),16); $g = [Convert]::ToInt32($hex.Substring(2,2),16); $b = [Convert]::ToInt32($hex.Substring(4,2),16)
          $layer.Color = $r + ($g * 256) + ($b * 65536)
        }
      }
      Emit @{ ok = $true; layer = @{ name = $layer.Name; color = $layer.Color } }
    }
    "create_line" {
      $a = ToPoint ($p.start ?? $p.p1 ?? @(0,0,0)); $b = ToPoint ($p.end ?? $p.p2 ?? @(1000,0,0))
      $e = $ms.AddLine($a, $b)
      if ($p.layer) { $e.Layer = [string]$p.layer }
      Emit @{ ok = $true; handle = $e.Handle; type = "LINE" }
    }
    "create_polyline" {
      $pts = @($p.points)
      $flat = New-Object System.Collections.Generic.List[double]
      foreach ($pt in $pts) { $flat.Add([double]$pt[0]); $flat.Add([double]$pt[1]) }
      $e = $ms.AddLightWeightPolyline($flat.ToArray())
      $e.Closed = [bool]($p.closed ?? $true)
      if ($p.layer) { $e.Layer = [string]$p.layer }
      Emit @{ ok = $true; handle = $e.Handle; type = "LWPOLYLINE"; vertices = $pts.Count }
    }
    "create_circle" {
      $c = ToPoint ($p.center ?? @(0,0,0)); $r = [double]($p.radius ?? 1000)
      $e = $ms.AddCircle($c, $r)
      if ($p.layer) { $e.Layer = [string]$p.layer }
      Emit @{ ok = $true; handle = $e.Handle; type = "CIRCLE" }
    }
    "create_arc" {
      $c = ToPoint ($p.center ?? @(0,0,0)); $r = [double]($p.radius ?? 1000)
      $a0 = [double]($p.startAngle ?? 0) * [Math]::PI / 180.0; $a1 = [double]($p.endAngle ?? 90) * [Math]::PI / 180.0
      $e = $ms.AddArc($c, $r, $a0, $a1)
      if ($p.layer) { $e.Layer = [string]$p.layer }
      Emit @{ ok = $true; handle = $e.Handle; type = "ARC" }
    }
    "create_text" {
      $pt = ToPoint ($p.point ?? $p.insert ?? @(0,0,0)); $h = [double]($p.height ?? 200); $txt = [string]($p.text ?? $p.value ?? "")
      $e = $ms.AddText($txt, $pt, $h)
      if ($p.rotation) { $e.Rotation = [double]$p.rotation * [Math]::PI / 180.0 }
      if ($p.layer) { $e.Layer = [string]$p.layer }
      Emit @{ ok = $true; handle = $e.Handle; type = "TEXT" }
    }
    "create_mtext" {
      $pt = ToPoint ($p.point ?? @(0,0,0)); $w = [double]($p.width ?? 0); $txt = [string]($p.text ?? $p.value ?? "")
      $e = $ms.AddMText($pt, $w, $txt)
      if ($p.height) { $e.Height = [double]$p.height }
      if ($p.layer) { $e.Layer = [string]$p.layer }
      Emit @{ ok = $true; handle = $e.Handle; type = "MTEXT" }
    }
    "insert_block" {
      $pt = ToPoint ($p.point ?? @(0,0,0)); $name = [string]($p.name ?? $p.block); $s = [double]($p.scale ?? 1); $rot = [double]($p.rotation ?? 0) * [Math]::PI / 180.0
      $e = $ms.InsertBlock($pt, $name, $s, $s, $s, $rot)
      Emit @{ ok = $true; handle = $e.Handle; type = "INSERT" }
    }
    "create_dimension" {
      $p1 = ToPoint ($p.p1 ?? @(0,0,0)); $p2 = ToPoint ($p.p2 ?? @(1000,0,0)); $tp = ToPoint ($p.textPoint ?? @(500,-200,0))
      $e = $ms.AddDimAligned($p1, $p2, $tp)
      Emit @{ ok = $true; handle = $e.Handle; type = "DIMENSION"; measurement = $e.Measurement }
    }
    "export_dwg" {
      $path = [string]$p.path; if (-not $path) { $path = [IO.Path]::ChangeExtension($doc.FullName, ".dwg") }
      $doc.SaveAs($path, 64)
      Emit @{ ok = $true; path = $path; bytes = (Get-Item $path).Length; format = "dwg" }
    }
    "export_dxf" {
      $path = [string]$p.path; if (-not $path) { $path = [IO.Path]::ChangeExtension($doc.FullName, ".dxf") }
      $doc.SaveAs($path, 65)
      Emit @{ ok = $true; path = $path; bytes = (Get-Item $path).Length; format = "dxf" }
    }
    "export_png" {
      $path = [string]$p.path; if (-not $path) { $path = [IO.Path]::ChangeExtension($doc.FullName, ".png") }
      $acad.ZoomExtents()
      $doc.SendCommand("_.PNGOUT `"$path`" `n")
      Start-Sleep -Milliseconds 400
      $ok = Test-Path $path
      Emit @{ ok = $ok; path = $path; bytes = $(if ($ok) { (Get-Item $path).Length } else { 0 }) }
    }
    "audit" {
      $doc.SendCommand("_.AUDIT `nY`n")
      Emit @{ ok = $true; entities = $ms.Count; layers = $doc.Layers.Count }
    }
    "script" {
      $text = [string]$p.text
      if (-not $text -and $p.path) { $text = Get-Content -Raw -Path ([string]$p.path) }
      $doc.SendCommand($text + "`n")
      Emit @{ ok = $true; executed = $true; entities = $ms.Count }
    }
    "lisp" {
      $code = [string]$p.code
      if (-not $code -and $p.path) { $code = Get-Content -Raw -Path ([string]$p.path) }
      $doc.SendCommand($code + "`n")
      Emit @{ ok = $true; executed = $true; entities = $ms.Count }
    }
    "zoom_extents" {
      $acad.ZoomExtents()
      Emit @{ ok = $true }
    }
    default {
      Emit @{ ok = $false; error = "Unknown COM action: $Action" }
    }
  }
} catch {
  Emit @{ ok = $false; error = $_.Exception.Message }
}
