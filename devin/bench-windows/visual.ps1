param([Parameter(Mandatory=$true)][int]$AppId, [switch]$Inspect)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes, System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
public static class SummaVisual {
    [StructLayout(LayoutKind.Sequential)]
    public struct Rect { public int Left, Top, Right, Bottom; }
    [StructLayout(LayoutKind.Sequential)]
    public struct Point { public int X, Y; }
    [DllImport("user32.dll")]
    public static extern bool GetClientRect(IntPtr hwnd, out Rect rect);
    [DllImport("user32.dll")]
    public static extern bool ClientToScreen(IntPtr hwnd, out Point pt);
    [DllImport("user32.dll")]
    public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")]
    public static extern bool SetForegroundWindow(IntPtr hwnd);
    [DllImport("user32.dll")]
    private static extern IntPtr GetAncestor(IntPtr hwnd, uint flags);
    [DllImport("user32.dll")]
    private static extern void keybd_event(byte key, byte scan, uint flags, UIntPtr extra);
    [DllImport("user32.dll")]
    public static extern bool SetCursorPos(int x, int y);
    [DllImport("user32.dll")]
    private static extern bool GetCursorPos(out Point point);
    [DllImport("user32.dll")]
    private static extern IntPtr WindowFromPoint(Point point);
    [DllImport("user32.dll")]
    private static extern void mouse_event(uint flags, uint dx, uint dy, uint data, UIntPtr extra);
    private static bool IsForeground(IntPtr hwnd) {
        IntPtr fg = GetForegroundWindow();
        return fg == hwnd || GetAncestor(fg, 3) == hwnd;
    }
    public static bool Focus(IntPtr hwnd) {
        if (IsForeground(hwnd)) return true;
        keybd_event(18, 0, 0, UIntPtr.Zero);
        bool focused = SetForegroundWindow(hwnd);
        keybd_event(18, 0, 2, UIntPtr.Zero);
        return focused;
    }
    public static void Click(IntPtr hwnd) {
        Point point;
        if (!IsForeground(hwnd) || !GetCursorPos(out point) || GetAncestor(WindowFromPoint(point), 3) != hwnd)
            throw new InvalidOperationException("Pointer is not over the foreground app");
        mouse_event(2, 0, 0, 0, UIntPtr.Zero);
        mouse_event(4, 0, 0, 0, UIntPtr.Zero);
    }
    public static byte[] Frame(IntPtr hwnd) {
        Rect rect;
        Point origin;
        if (!IsForeground(hwnd) || !GetClientRect(hwnd, out rect) || !ClientToScreen(hwnd, out origin))
            throw new InvalidOperationException("Cannot sample the foreground client window");
        using (var full = new Bitmap(rect.Right, rect.Bottom, PixelFormat.Format24bppRgb))
        using (var small = new Bitmap(160, 100, PixelFormat.Format24bppRgb)) {
            using (var g = Graphics.FromImage(full))
                g.CopyFromScreen(origin.X, origin.Y, 0, 0, full.Size);
            using (var g = Graphics.FromImage(small))
                g.DrawImage(full, 0, 0, small.Width, small.Height);
            var bits = small.LockBits(new Rectangle(0, 0, small.Width, small.Height),
                ImageLockMode.ReadOnly, PixelFormat.Format24bppRgb);
            try {
                var data = new byte[bits.Stride * bits.Height];
                Marshal.Copy(bits.Scan0, data, 0, data.Length);
                return data;
            } finally { small.UnlockBits(bits); }
        }
    }
    public static double Difference(byte[] a, byte[] b) {
        int changed = 0;
        for (int i = 0; i < a.Length; i += 3)
            if (Math.Abs(a[i] - b[i]) > 20 || Math.Abs(a[i+1] - b[i+1]) > 20 || Math.Abs(a[i+2] - b[i+2]) > 20)
                changed++;
        return 3.0 * changed / a.Length;
    }
}
'@

$hwnd = (Get-Process -Id $AppId).MainWindowHandle
if (!$hwnd) { throw 'Main window not found' }
if (![SummaVisual]::Focus($hwnd)) { throw 'Could not focus the app on the interactive desktop' }
$root = [Windows.Automation.AutomationElement]::FromHandle($hwnd)
$clock = [Diagnostics.Stopwatch]::StartNew()

function Find-Element([string[]]$Ids, [string[]]$Names) {
    $deadline = $clock.ElapsedMilliseconds + 5000
    do {
        $elements = $root.FindAll([Windows.Automation.TreeScope]::Descendants, [Windows.Automation.Condition]::TrueCondition)
        foreach ($element in $elements) {
            $current = $element.Current
            if (!$current.IsOffscreen -and $current.IsEnabled -and
                ($current.AutomationId -in $Ids -or $current.Name -in $Names)) { return $element }
        }
        Start-Sleep -Milliseconds 200
    } while ($clock.ElapsedMilliseconds -lt $deadline)
}

function Point-At($element) {
    if (!$element) { throw 'UI Automation control not found' }
    $rect = $element.Current.BoundingRectangle
    if ($rect.IsEmpty -or $rect.Width -le 0 -or $rect.Height -le 0) { throw 'UI Automation control has no bounds' }
    if (![SummaVisual]::SetCursorPos([int]($rect.X + $rect.Width/2), [int]($rect.Y + $rect.Height/2))) {
        throw 'Could not move pointer to the UI Automation control'
    }
    Start-Sleep -Milliseconds 300
}

function Measure-Transition($element, [string]$metric) {
    if (!$element) { throw ('UI Automation control not found: ' + $metric) }
    Point-At $element
    $before = [SummaVisual]::Frame($hwnd)
    $start = $clock.Elapsed.TotalMilliseconds
    [SummaVisual]::Click($hwnd)
    $previous = $before
    $stable = 0
    do {
        Start-Sleep -Milliseconds 15
        $current = [SummaVisual]::Frame($hwnd)
        $end = $clock.Elapsed.TotalMilliseconds
        $difference = [SummaVisual]::Difference($before, $current)
        if ($difference -ge 0.005 -and [SummaVisual]::Difference($previous, $current) -le 0.001) {
            $stable++
            if ($stable -ge 3) {
                return [pscustomobject]@{metrica=$metric; duracao=$end-$start; diferenca=$difference}
            }
        } else { $stable = 0 }
        $previous = $current
    } while ($end - $start -lt 5000)
    throw ('Stable visual change not found: ' + $metric)
}

if ($Inspect) {
    $root.FindAll([Windows.Automation.TreeScope]::Descendants, [Windows.Automation.Condition]::TrueCondition) |
        Where-Object { !$_.Current.IsOffscreen -and ($_.Current.AutomationId -or $_.Current.Name) } |
        ForEach-Object { '{0} | {1} | {2}' -f $_.Current.AutomationId, $_.Current.Name, $_.Current.ControlType.ProgrammaticName }
    exit 0
}

$controls = @{
    livros = @{Ids=@('livros-tab'); Names=@('Livros')}
    caderno = @{Ids=@('review-tab'); Names=@('Caderno','Abrir o Caderno de revisao')}
    livre = @{Names=@('Livre')}
    mesa = @{Names=@('Curso sintetico Fase 2')}
    plano = @{Names=@('Plano de estudo','Plano')}
    ajustes = @{Ids=@('settings')}
}
$results = @()
$source = 'mesa'
foreach ($target in @('livros','caderno','livre','livros','livre','caderno','livros','mesa','caderno','mesa','livre','mesa','plano','ajustes')) {
    if ($target -eq 'ajustes') {
        Point-At (Find-Element @('settings-trigger') @('Ajustes'))
        [SummaVisual]::Click($hwnd)
        Start-Sleep -Milliseconds 750
    }
    $step = $controls[$target]
    $control = Find-Element $step.Ids $step.Names
    $metric = 'troca_' + $source + '_' + $target
    try { $results += Measure-Transition $control $metric }
    catch { throw ($metric + ': ' + $_.Exception.Message) }
    Start-Sleep -Milliseconds 750
    if ($target -eq 'plano') {
        [SummaVisual]::Click($hwnd)
        Start-Sleep -Milliseconds 750
    } else {
        $source = $target
    }
}
ConvertTo-Json -InputObject $results -Compress
