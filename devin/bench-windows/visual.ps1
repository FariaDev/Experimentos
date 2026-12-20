param([Parameter(Mandatory=$true)][int]$AppId, [switch]$Inspect, [switch]$Cdp, [string]$Evidence)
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
    private static extern bool PrintWindow(IntPtr hwnd, IntPtr hdc, uint flags);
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
    public static void Save(byte[] data, string path) {
        using (var image = new Bitmap(160, 100, PixelFormat.Format24bppRgb)) {
            var bits = image.LockBits(new Rectangle(0, 0, 160, 100), ImageLockMode.WriteOnly, image.PixelFormat);
            try { Marshal.Copy(data, 0, bits.Scan0, data.Length); }
            finally { image.UnlockBits(bits); }
            image.Save(path, ImageFormat.Png);
        }
    }
    public static void SaveComposed(IntPtr hwnd, string path) {
        Rect rect;
        if (!GetClientRect(hwnd, out rect)) throw new InvalidOperationException("No client area");
        using (var bitmap = new Bitmap(rect.Right, rect.Bottom))
        using (var g = Graphics.FromImage(bitmap)) {
            IntPtr hdc = g.GetHdc();
            bool ok;
            try { ok = PrintWindow(hwnd, hdc, 3); }
            finally { g.ReleaseHdc(hdc); }
            if (ok) bitmap.Save(path, ImageFormat.Png);
        }
    }
}
'@

$hwnd = (Get-Process -Id $AppId).MainWindowHandle
if (!$hwnd) { throw 'Main window not found' }
if (![SummaVisual]::Focus($hwnd)) { throw 'Could not focus the app on the interactive desktop' }
$root = if (!$Cdp) { [Windows.Automation.AutomationElement]::FromHandle($hwnd) }
$clock = [Diagnostics.Stopwatch]::StartNew()

function Find-Element([string[]]$Ids, [string[]]$Names, [switch]$Tab) {
    $deadline = $clock.ElapsedMilliseconds + 5000
    do {
        $elements = $root.FindAll([Windows.Automation.TreeScope]::Descendants, [Windows.Automation.Condition]::TrueCondition)
        foreach ($element in $elements) {
            $current = $element.Current
            if (!$current.IsOffscreen -and $current.IsEnabled -and
                (!$Tab -or $current.ControlType -eq [Windows.Automation.ControlType]::TabItem) -and
                ($current.AutomationId -in $Ids -or $current.Name -in $Names)) { return $element }
        }
        Start-Sleep -Milliseconds 200
    } while ($clock.ElapsedMilliseconds -lt $deadline)
}

function Confirm-SelectedTab($Step, [string]$Name) {
    $tab = Find-Element $Step.Ids $Step.Names -Tab
    $pattern = $null
    if (!$tab -or !$tab.TryGetCurrentPattern([Windows.Automation.SelectionItemPattern]::Pattern, [ref]$pattern)) {
        throw ('No UI Automation selection state for ' + $Name)
    }
    if (!$pattern.Current.IsSelected) { throw ('UI Automation tab is not selected: ' + $Name) }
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

function Send-CdpClick([string]$Action, [string]$Target) {
    [Console]::WriteLine((@{acao=$Action; tela=$Target} | ConvertTo-Json -Compress))
}

function Confirm-CdpClick([string]$Target) {
    $answer = [Console]::ReadLine()
    if ($answer -ne 'ok') { throw ('CDP ' + $Target + ': ' + $answer) }
}

function Measure-Transition($element, [string]$metric, [string]$target) {
    if (!$Cdp) {
        if (!$element) { throw ('UI Automation control not found: ' + $metric) }
        Point-At $element
    }
    $stable = 0
    $frames = 0
    $first = $null
    $maxGap = 0
    $maxDifference = 0
    $trace = !$Cdp -and $Evidence -and $env:BENCH_VISUAL_TRACE -eq '1' -and $metric -eq 'troca_livre_mesa'
    if ($trace) { [SummaVisual]::SaveComposed($hwnd, (Join-Path $Evidence 'livre-mesa-full-before.png')) }
    $before = [SummaVisual]::Frame($hwnd)
    $previous = $before
    $times = @(250, 750, 1500)
    $samples = @()
    $start = $clock.Elapsed.TotalMilliseconds
    if ($Cdp) { Send-CdpClick 'clicar' $target } else { [SummaVisual]::Click($hwnd) }
    $last = $start
    do {
        Start-Sleep -Milliseconds 15
        $current = [SummaVisual]::Frame($hwnd)
        $end = $clock.Elapsed.TotalMilliseconds
        $maxGap = [Math]::Max($maxGap, $end-$last)
        $last = $end
        $frames++
        $difference = [SummaVisual]::Difference($before, $current)
        if ($trace -and $samples.Count -lt $times.Count -and $end-$start -ge $times[$samples.Count]) {
            $samples += @{Frame=$current; Time=[int]($end-$start)}
        }
        $maxDifference = [Math]::Max($maxDifference, $difference)
        if ($null -eq $first -and $difference -ge 0.005) { $first = $end-$start }
        if ($difference -ge 0.005 -and [SummaVisual]::Difference($previous, $current) -le 0.001) {
            $stable++
            if ($stable -ge 3) {
                if ($trace) {
                    $samples += @{Frame=$current; Time=[int]($end-$start)}
                    [SummaVisual]::Save($before, (Join-Path $Evidence 'livre-mesa-0000.png'))
                    foreach ($sample in $samples) {
                        [SummaVisual]::Save($sample.Frame, (Join-Path $Evidence ('livre-mesa-{0:D4}.png' -f $sample.Time)))
                    }
                    [SummaVisual]::SaveComposed($hwnd, (Join-Path $Evidence 'livre-mesa-full-after.png'))
                }
                if ($Cdp) {
                    Confirm-CdpClick $target
                    Send-CdpClick 'verificar' $target
                    Confirm-CdpClick $target
                }
                return [pscustomobject]@{metrica=$metric; duracao=$end-$start; diferenca=$difference;
                    primeira=$first; intervalo=$maxGap; capturas=$frames}
            }
        } else { $stable = 0 }
        $previous = $current
    } while ($end - $start -lt 5000)
    if ($Evidence) {
        [SummaVisual]::Save($before, (Join-Path $Evidence ($metric + '-before.png')))
        [SummaVisual]::Save($current, (Join-Path $Evidence ($metric + '-after.png')))
        [SummaVisual]::SaveComposed($hwnd, (Join-Path $Evidence ($metric + '-printwindow.png')))
    }
    $ack = ''
    if ($Cdp) {
        $ack = [Console]::ReadLine()
        Send-CdpClick 'verificar' $target
        $ack += ', selected=' + [Console]::ReadLine()
    }
    throw ('Stable visual change not found: {0}; frames={1}; max diff={2:F5}; CDP={3}' -f $metric,$frames,$maxDifference,$ack)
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
$targets = if (!$Cdp -and $env:BENCH_VISUAL_SEM_LIVRE -eq '1') {
    @('livros','caderno','livros','mesa','caderno','mesa','plano','ajustes')
} else {
    @('livros','caderno','livre','livros','livre','caderno','livros','mesa','caderno','mesa','livre','mesa','plano','ajustes')
}
foreach ($target in $targets) {
    if ($target -eq 'ajustes') {
        if ($Cdp) {
            Send-CdpClick 'clicar' 'menu'
            Confirm-CdpClick 'menu'
        } else {
            Point-At (Find-Element @('settings-trigger') @('Ajustes'))
            [SummaVisual]::Click($hwnd)
        }
        Start-Sleep -Milliseconds 750
    }
    $control = $null
    if ($Cdp) {
        Send-CdpClick 'verificar' $source
        Confirm-CdpClick $source
        Send-CdpClick 'preparar' $target
        Confirm-CdpClick $target
    } else {
        $step = $controls[$target]
        Confirm-SelectedTab $controls[$source] $source
        $isTab = $target -notin 'plano','ajustes'
        $control = Find-Element $step.Ids $step.Names -Tab:$isTab
    }
    $metric = 'troca_' + $source + '_' + $target
    try { $results += Measure-Transition $control $metric $target }
    catch { throw ($metric + ': ' + $_.Exception.Message) }
    if (!$Cdp -and $isTab) {
        try { Confirm-SelectedTab $step $target }
        catch {
            if ($Evidence) { [SummaVisual]::SaveComposed($hwnd, (Join-Path $Evidence ($metric + '-unconfirmed.png'))) }
            throw ($metric + ': ' + $_.Exception.Message)
        }
    }
    if (!$Cdp -and !$isTab) {
        $surface = @{plano='study-plan-pop'; ajustes='settings-dialog'}[$target]
        if (!(Find-Element @($surface) @())) { throw ('UI Automation destination not visible: ' + $target) }
    }
    Start-Sleep -Milliseconds 750
    if ($target -eq 'plano') {
        if ($Cdp) {
            Send-CdpClick 'clicar' $target
            Confirm-CdpClick $target
        } else { [SummaVisual]::Click($hwnd) }
        Start-Sleep -Milliseconds 750
    } else {
        $source = $target
    }
}
ConvertTo-Json -InputObject $results -Compress
