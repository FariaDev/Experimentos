param(
    [Parameter(Mandatory)][int]$AppPid,
    [Parameter(Mandatory)][string]$Saida,
    [switch]$Medir
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Windows.Forms
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class CapturaR410 {
    [StructLayout(LayoutKind.Sequential)]
    public struct Rect { public int Left, Top, Right, Bottom; }
    [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hwnd);
    [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr hwnd, out Rect rect);
    [DllImport("user32.dll")] public static extern uint GetDpiForWindow(IntPtr hwnd);
    [DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr hwnd, ref Point point);
    [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr hwnd, int attr, out Rect rect, int size);
    [StructLayout(LayoutKind.Sequential)]
    public struct Point { public int X, Y; }
}
'@
[void][CapturaR410]::SetProcessDPIAware()
$app = Get-Process -Id $AppPid
$hwnd = $app.MainWindowHandle
if ($hwnd -eq 0 -or $app.MainWindowTitle -notmatch 'Curso sint.tico R4-10|^Summa . Livre$') {
    throw "Janela sintética esperada para PID $AppPid; recebido '$($app.MainWindowTitle)'."
}
[void][CapturaR410]::SetForegroundWindow($hwnd)
Start-Sleep -Milliseconds 350
if ([CapturaR410]::GetForegroundWindow() -ne $hwnd) {
    throw 'A janela da prova não está em primeiro plano.'
}
$frame = New-Object CapturaR410+Rect
if ([CapturaR410]::DwmGetWindowAttribute($hwnd, 9, [ref]$frame, 16) -ne 0) {
    throw 'Falhou a leitura dos limites visíveis DWM.'
}
$client = New-Object CapturaR410+Rect
$origin = New-Object CapturaR410+Point
[void][CapturaR410]::GetClientRect($hwnd, [ref]$client)
[void][CapturaR410]::ClientToScreen($hwnd, [ref]$origin)
$w = $frame.Right - $frame.Left
$h = $frame.Bottom - $frame.Top
if (-not $Medir) {
    $bitmap = New-Object Drawing.Bitmap($w, $h)
    $graphics = [Drawing.Graphics]::FromImage($bitmap)
    try {
        $graphics.CopyFromScreen($frame.Left, $frame.Top, 0, 0, $bitmap.Size)
        $bitmap.Save([IO.Path]::GetFullPath($Saida), [Drawing.Imaging.ImageFormat]::Png)
    } finally {
        $graphics.Dispose()
        $bitmap.Dispose()
    }
}
[ordered]@{
    titulo = $app.MainWindowTitle
    janela = @($frame.Left, $frame.Top, $w, $h)
    cliente = @(($origin.X - $frame.Left), ($origin.Y - $frame.Top), $client.Right, $client.Bottom)
    dpi = [CapturaR410]::GetDpiForWindow($hwnd)
} | ConvertTo-Json -Compress
