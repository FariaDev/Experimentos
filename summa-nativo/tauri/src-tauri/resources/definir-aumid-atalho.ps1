# Grava o AppUserModelID da fiel 1.5.3 nos atalhos do Summa já criados pelo
# instalador (NSIS via instalador-hooks.nsh, MSI via atalho-aumid.wxs).
# O AUMID é o WINDOWS_APP_ID da fiel (windows-shortcut.cjs:9), o mesmo do
# processo (main.cjs:73). O instalador do Tauri grava o bundle identifier
# (dev.fariaexperiments.summa-nativo-tauri) no atalho; este script troca
# pelo da fiel para o Iniciar, a barra de tarefas e as notificações
# mostrarem a identidade Summa da 1.5.3. Sem atalho, não faz nada.
# O IPropertyStore é chamado com buffers crus (IntPtr): passar a struct
# PROPERTYKEY por ref truncou o fmtid em medições no runner do CI.
$ErrorActionPreference = 'Continue'
$aumidFiel = 'br.com.fariadev.mesa-de-estudos'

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

[ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IPropertyStore {
  void GetCount(out uint cProps);
  void GetAt(uint iProp, IntPtr pkey);
  void GetValue(IntPtr key, IntPtr pv);
  void SetValue(IntPtr key, IntPtr pv);
  void Commit();
}

public static class GravadorAumid {
  [DllImport("ole32.dll")] static extern int PropVariantClear(IntPtr pv);

  public static void Definir(string caminhoAtalho, string appId) {
    var link = (IShellLinkW)new ShellLink();
    var file = (IPersistFile)link;
    // 2 = STGM_READWRITE: com 0 o SetValue falha com STG_E_ACCESSDENIED
    // (o mesmo comentário da fiel em windows-install.cjs).
    file.Load(caminhoAtalho, 2);
    var store = (IPropertyStore)link;
    var chaveBytes = new byte[20];
    Array.Copy(new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3").ToByteArray(), chaveBytes, 16);
    Array.Copy(BitConverter.GetBytes(5u), 0, chaveBytes, 16, 4);
    var chave = Marshal.AllocHGlobal(20);
    var pv = Marshal.AllocHGlobal(16);
    try {
      Marshal.Copy(chaveBytes, 0, chave, 20);
      Marshal.Copy(new byte[16], 0, pv, 16);
      Marshal.WriteInt16(pv, 0, 31);
      Marshal.WriteIntPtr(pv, 8, Marshal.StringToCoTaskMemUni(appId));
      store.SetValue(chave, pv);
      store.Commit();
      PropVariantClear(pv);
    } finally {
      Marshal.FreeHGlobal(chave);
      Marshal.FreeHGlobal(pv);
    }
    file.Save(caminhoAtalho, true);
  }
}
'@

$atalhos = @()
if ($env:APPDATA) { $atalhos += Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Summa.lnk' }
if ($env:ProgramData) { $atalhos += Join-Path $env:ProgramData 'Microsoft\Windows\Start Menu\Programs\Summa.lnk' }
if ($env:USERPROFILE) { $atalhos += Join-Path $env:USERPROFILE 'Desktop\Summa.lnk' }
if ($env:PUBLIC) { $atalhos += Join-Path $env:PUBLIC 'Desktop\Summa.lnk' }

foreach ($atalho in $atalhos) {
  if (-not (Test-Path -LiteralPath $atalho)) { continue }
  try {
    [GravadorAumid]::Definir($atalho, $aumidFiel)
    Write-Output "aumid-atalho: $atalho = $aumidFiel"
  } catch {
    Write-Output "aumid-atalho: $atalho nao atualizado: $($_.Exception.Message)"
  }
}
exit 0
