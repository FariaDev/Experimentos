# Ajudante do prova-instalador-windows.mjs: um comando por linha (TAB),
# responde "ok<TAB>resultado" ou "erro<TAB>mensagem <HRESULT>".
# Comandos: aumid <atalho.lnk> | diag <atalho.lnk> | toast <aumid> <titulo> <corpo> | sessao
# O interop do atalho espelha o da fiel (windows-install.cjs: IShellLinkW
# completo + IPersistFile + IPropertyStore, casts a partir do IShellLinkW).
# Sem o IShellLinkW o RCW não faz QueryInterface direito e o fmtid volta
# truncado (medido na run 49619240864: Data1-3 zerados, vt sempre 0).
[Console]::InputEncoding = [Text.Encoding]::UTF8
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type @'
using System;
using System.Runtime.InteropServices;

[ComImport, Guid("00021401-0000-0000-C000-000000000046")]
public class ShellLink { }

[ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("000214F9-0000-0000-C000-000000000046")]
public interface IShellLinkW {
  void GetPath(IntPtr pszFile, int cchMaxPath, IntPtr pfd, uint fFlags);
  void GetIDList(out IntPtr ppidl);
  void SetIDList(IntPtr pidl);
  void GetDescription(IntPtr pszName, int cchMaxName);
  void SetDescription([MarshalAs(UnmanagedType.LPWStr)] string pszName);
  void GetWorkingDirectory(IntPtr pszDir, int cchMaxPath);
  void SetWorkingDirectory([MarshalAs(UnmanagedType.LPWStr)] string pszDir);
  void GetArguments(IntPtr pszArgs, int cchMaxPath);
  void SetArguments([MarshalAs(UnmanagedType.LPWStr)] string pszArgs);
  void GetHotkey(out short pwHotkey);
  void SetHotkey(short wHotkey);
  void GetShowCmd(out int piShowCmd);
  void SetShowCmd(int iShowCmd);
  void GetIconLocation(IntPtr pszIconPath, int cchIconPath, out int piIcon);
  void SetIconLocation([MarshalAs(UnmanagedType.LPWStr)] string pszIconPath, int iIcon);
  void SetRelativePath([MarshalAs(UnmanagedType.LPWStr)] string pszPathRel, int dwReserved);
  void Resolve(IntPtr hwnd, uint fFlags);
  void SetPath([MarshalAs(UnmanagedType.LPWStr)] string pszFile);
}

[ComImport, Guid("0000010b-0000-0000-C000-000000000046"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IPersistFile {
  void GetClassID(out Guid pClassID);
  [PreserveSig] int IsDirty();
  void Load([MarshalAs(UnmanagedType.LPWStr)] string pszFileName, uint dwMode);
  void Save([MarshalAs(UnmanagedType.LPWStr)] string pszFileName, [MarshalAs(UnmanagedType.Bool)] bool fRemember);
  void SaveCompleted([MarshalAs(UnmanagedType.LPWStr)] string pszFileName);
  void GetCurFile([MarshalAs(UnmanagedType.LPWStr)] out string ppszFileName);
}

[StructLayout(LayoutKind.Sequential, Pack = 4)]
public struct PROPERTYKEY { public Guid fmtid; public uint pid; }

[StructLayout(LayoutKind.Sequential)]
public struct PropVariant {
  public ushort vt;
  public ushort wReserved1;
  public ushort wReserved2;
  public ushort wReserved3;
  public IntPtr p;
}

[ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IPropertyStore {
  void GetCount(out uint cProps);
  void GetAt(uint iProp, out PROPERTYKEY pkey);
  void GetValue(ref PROPERTYKEY key, out PropVariant pv);
  void SetValue(ref PROPERTYKEY key, ref PropVariant pv);
  void Commit();
}

public static class LeitorAumid {
  [DllImport("ole32.dll")] static extern int PropVariantClear(ref PropVariant pv);

  // System.AppUserModel.ID (fmtid 9F4C2855-..., pid 5) do atalho; "" se o
  // instalador não gravou a propriedade. O template NSIS do Tauri grava
  // VT_BSTR (8, SysAllocString) e o MSI grava VT_LPWSTR (31): os dois valem.
  public static string Ler(string caminho) {
    var link = (IShellLinkW)new ShellLink();
    var file = (IPersistFile)link;
    file.Load(caminho, 0);
    var store = (IPropertyStore)link;
    var key = new PROPERTYKEY();
    key.fmtid = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3");
    key.pid = 5;
    PropVariant valor;
    store.GetValue(ref key, out valor);
    try {
      return (valor.vt == 31 || valor.vt == 8) ? Marshal.PtrToStringUni(valor.p) : "";
    } finally {
      PropVariantClear(ref valor);
    }
  }

  // Diagnóstico do IPropertyStore inteiro (quantas propriedades e o vt/
  // valor das primeiras), para o log separar "propriedade ausente" de
  // "leitor não entendeu o tipo" sem precisar de outra ida ao runner.
  public static string Diagnostico(string caminho) {
    var link = (IShellLinkW)new ShellLink();
    var file = (IPersistFile)link;
    file.Load(caminho, 0);
    var store = (IPropertyStore)link;
    uint total;
    store.GetCount(out total);
    var partes = new System.Collections.Generic.List<string>();
    partes.Add("props=" + total);
    uint limite = total < 16 ? total : 16;
    for (uint i = 0; i < limite; i++) {
      PROPERTYKEY key;
      store.GetAt(i, out key);
      PropVariant valor;
      store.GetValue(ref key, out valor);
      string texto = "";
      try {
        if (valor.vt == 31 || valor.vt == 8) texto = Marshal.PtrToStringUni(valor.p);
      } finally {
        PropVariantClear(ref valor);
      }
      partes.Add(key.fmtid.ToString("B") + "/" + key.pid + " vt=" + valor.vt + " '" + texto + "'");
    }
    return string.Join(" ", partes);
  }
}
'@
function Comando-Toast([string]$aumid, [string]$titulo, [string]$corpo) {
  $null = [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime]
  $null = [Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom, ContentType = WindowsRuntime]
  $xmlTxt = "<toast><visual><binding template=""ToastText02""><text id=""1"">$titulo</text><text id=""2"">$corpo</text></binding></visual></toast>"
  $xml = [Windows.Data.Xml.Dom.XmlDocument]::new()
  $xml.LoadXml($xmlTxt)
  $toast = [Windows.UI.Notifications.ToastNotification]::new($xml)
  $notificador = [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($aumid)
  $notificador.Show($toast)
  return "aceito"
}
while ($null -ne ($linha = [Console]::In.ReadLine())) {
  $c = $linha -split "`t"
  try {
    $r = switch ($c[0]) {
      'aumid' { [LeitorAumid]::Ler($c[1]) }
      'diag' { [LeitorAumid]::Diagnostico($c[1]) }
      'toast' { Comando-Toast $c[1] $c[2] $c[3] }
      'sessao' {
        $sessaoId = (Get-Process -Id $PID).SessionId
        $explorer = if (Get-Process -Name explorer -ErrorAction SilentlyContinue) { 'presente' } else { 'ausente' }
        "sessaoId=$sessaoId explorer=$explorer usuario=$env:USERNAME"
      }
      default { throw "comando desconhecido: $($c[0])" }
    }
    [Console]::Out.WriteLine("ok`t$r")
  } catch {
    [Console]::Out.WriteLine("erro`t$($_.Exception.Message) 0x$('{0:X8}' -f $_.Exception.HResult)")
  }
  [Console]::Out.Flush()
}
