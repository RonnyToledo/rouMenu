Get-ChildItem -LiteralPath 'D:\Codigos\Next\rouMenu\src' -Recurse -File | Where-Object { @('.ts', '.tsx', '.js', '.jsx', '.mjs') -contains $_.Extension } | ForEach-Object {
  $content = Get-Content -LiteralPath $_.FullName -Raw -ErrorAction SilentlyContinue
  if ($content -eq $null) { return }
  $tokens = [regex]::Matches($content, 'from\s*\(\s*["'']([^"'']+)["'']')
  foreach ($t in $tokens) {
    [PSCustomObject]@{ File = $_.FullName; Kind = 'from'; Table = $t.Groups[1].Value }
  }
  $tokens2 = [regex]::Matches($content, '\.rpc\s*\(\s*["'']([^"'']+)["'']')
  foreach ($t in $tokens2) {
    [PSCustomObject]@{ File = $_.FullName; Kind = 'rpc'; Table = $t.Groups[1].Value }
  }
} | Sort-Object -Property Table -Unique | ForEach-Object { "{0} | {1}" -f $_.Table, $_.Kind } | Sort-Object -Unique | Out-String -Width 400
