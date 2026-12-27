param(
  [Parameter(Mandatory=$true)][string]$Action,
  [string]$ParamsJson = "{}"
)
$ErrorActionPreference = "Stop"
function Out-Json($obj) { $obj | ConvertTo-Json -Depth 8 -Compress }
try {
  $params = $ParamsJson | ConvertFrom-Json
  $acad = $null
  try { $acad = [Runtime.InteropServices.Marshal]::GetActiveObject("AutoCAD.Application") } catch { $acad = $null }
  if ($null -eq $acad) {
    try { $acad = New-Object -ComObject AutoCAD.Application.24 } catch { $acad = New-Object -ComObject AutoCAD.Application }
  }
  $doc = $acad.ActiveDocument
  switch ($Action) {
    "status" {
      Out-Json @{ ok = $true; name = $acad.Name; version = $acad.Version; document = $doc.Name; path = $doc.FullName; entities = $doc.ModelSpace.Count; layers = $doc.Layers.Count }
    }
    "inspect" {
      $layers = @()
      foreach ($l in $doc.Layers) { $layers += @{ name = $l.Name; color = $l.Color; frozen = [bool]$l.Freeze } }
      $counts = @{}
      foreach ($e in $doc.ModelSpace) { $n = $e.EntityName; if ($counts.ContainsKey($n)) { $counts[$n]++ } else { $counts[$n] = 1 } }
      Out-Json @{ ok = $true; document = $doc.Name; entities = $doc.ModelSpace.Count; layers = $layers; counts = $counts }
    }
    "create_polyline" {
      $pts = @($params.points)
      $coords = New-Object 'double[]' ($pts.Count * 2)
      for ($i = 0; $i -lt $pts.Count; $i++) { $coords[$i * 2] = [double]$pts[$i][0]; $coords[$i * 2 + 1] = [double]$pts[$i][1] }
      $pl = $doc.ModelSpace.AddLightWeightPolyline($coords)
      if ($params.layer) { $pl.Layer = $params.layer }
      if ($params.closed) { $pl.Closed = $true }
      Out-Json @{ ok = $true; handle = $pl.Handle; points = $pts.Count }
    }
    "create_line" {
      $p1 = $params.start; $p2 = $params.end
      $line = $doc.ModelSpace.AddLine(@([double]$p1[0], [double]$p1[1], 0.0), @([double]$p2[0], [double]$p2[1], 0.0))
      if ($params.layer) { $line.Layer = $params.layer }
      Out-Json @{ ok = $true; handle = $line.Handle }
    }
    "create_text" {
      $p = $params.position
      $txt = $doc.ModelSpace.AddText([string]$params.text, @([double]$p[0], [double]$p[1], 0.0), [double]($params.height -as [double]))
      if ($params.layer) { $txt.Layer = $params.layer }
      Out-Json @{ ok = $true; handle = $txt.Handle }
    }
    "export_dxf" {
      $path = [string]$params.path
      $doc.SaveAs($path)
      Out-Json @{ ok = $true; path = $path }
    }
    "save" {
      $doc.Save()
      Out-Json @{ ok = $true; path = $doc.FullName }
    }
    "zoom_extents" {
      $acad.ZoomExtents()
      Out-Json @{ ok = $true }
    }
    default { Out-Json @{ ok = $false; error = "Unknown action: $Action" } }
  }
} catch {
  Out-Json @{ ok = $false; error = $_.Exception.Message }
}
