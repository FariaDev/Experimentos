# Janela principal do app pelo PID: `tamanho L A` ou `foto arquivo.png`.
# `escala N`, sem janela, sobe a escala do monitor N passos (1 = 125%).
param([int]$Id, [string]$Acao, [string]$A, [string]$B)
$ErrorActionPreference = 'Stop'
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
public static class Janela {
  [StructLayout(LayoutKind.Sequential)] public struct R { public int L, T, Ri, B; }
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out R r);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr d, int x, int y, int l, int a, uint f);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr dc, uint f);
  [DllImport("user32.dll")] public static extern bool SystemParametersInfo(uint acao, int valor, IntPtr p, uint f);
  public static void Foto(IntPtr h, string arquivo) {
    R r; GetWindowRect(h, out r);
    using (var b = new Bitmap(r.Ri - r.L, r.B - r.T)) {
      using (var g = Graphics.FromImage(b)) { var dc = g.GetHdc(); PrintWindow(h, dc, 2); g.ReleaseHdc(dc); }
      b.Save(arquivo, ImageFormat.Png);
    }
  }
}
"@
[void][Janela]::SetProcessDPIAware()
if ($Acao -eq 'escala') { if (-not [Janela]::SystemParametersInfo(0x009F, [int]$A, [IntPtr]::Zero, 1)) { throw 'a escala do monitor nao mudou' }; Start-Sleep -Seconds 2; exit 0 }
$h = [IntPtr]::Zero
for ($i = 0; $i -lt 40 -and $h -eq [IntPtr]::Zero; $i++) { $h = (Get-Process -Id $Id).MainWindowHandle; if ($h -eq [IntPtr]::Zero) { Start-Sleep -Milliseconds 250 } }
if ($h -eq [IntPtr]::Zero) { throw "sem janela no processo $Id" }
if ($Acao -eq 'tamanho') { [void][Janela]::SetWindowPos($h, [IntPtr]::Zero, 0, 0, [int]$A, [int]$B, 0x0014) } else { [Janela]::Foto($h, $A) }
