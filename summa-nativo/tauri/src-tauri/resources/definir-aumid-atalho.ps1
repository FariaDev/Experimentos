# Grava o AppUserModelID da fiel 1.5.3 nos atalhos do Summa já criados pelo
# instalador (NSIS via instalador-hooks.nsh, MSI via atalho-aumid.wxs).
# O AUMID é o WINDOWS_APP_ID da fiel (windows-shortcut.cjs:9), o mesmo do
# processo (main.cjs:73). O instalador do Tauri grava o bundle identifier
# (dev.fariaexperiments.summa-nativo-tauri) no atalho; este script troca
# pelo da fiel para o Iniciar, a barra de tarefas e as notificações
# mostrarem a identidade Summa da 1.5.3. Sem atalho, não faz nada.
$ErrorActionPreference = 'Continue'
$aumidFiel = 'br.com.fariadev.mesa-de-estudos'

Add-Type @'
using System;
using System.Runtime.InteropServices;

[ComImport, Guid("00021401-0000-0000-C000-000000000046")]
public class AtalhoShellLink { }

[ComImport, Guid("0000010b-0000-0000-C000-000000000046"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IAtalhoPersistFile {
  void GetClassID(out Guid pClassID);
  [PreserveSig] int IsDirty();
  void Load([MarshalAs(UnmanagedType.LPWStr)] string pszFileName, uint dwMode);
  void Save([MarshalAs(UnmanagedType.LPWStr)] string pszFileName, [MarshalAs(UnmanagedType.Bool)] bool fRemember);
  void SaveCompleted([MarshalAs(UnmanagedType.LPWStr)] string pszFileName);
  void GetCurFile([MarshalAs(UnmanagedType.LPWStr)] out string ppszFileName);
}

[StructLayout(LayoutKind.Sequential, Pack = 4)]
public struct ChavePropriedade { public Guid fmtid; public uint pid; }

[StructLayout(LayoutKind.Sequential)]
public struct ValorPropriedade {
  public ushort vt;
  public ushort wReserved1;
  public ushort wReserved2;
  public ushort wReserved3;
  public IntPtr p;
}

[ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IAtalhoPropertyStore {
  void GetCount(out uint cProps);
  void GetAt(uint iProp, out ChavePropriedade pkey);
  void GetValue(ref ChavePropriedade key, out ValorPropriedade pv);
  void SetValue(ref ChavePropriedade key, ref ValorPropriedade pv);
  void Commit();
}

public static class GravadorAumid {
  public static void Definir(string caminhoAtalho, string appId) {
    var link = (IAtalhoPersistFile)new AtalhoShellLink();
    // 2 = STGM_READWRITE: com 0 o SetValue falha com STG_E_ACCESSDENIED
    // (o mesmo comentário da fiel em windows-install.cjs).
    link.Load(caminhoAtalho, 2);
    var store = (IAtalhoPropertyStore)link;
    var key = new ChavePropriedade();
    key.fmtid = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3");
    key.pid = 5;
    var valor = new ValorPropriedade();
    valor.vt = 31;
    valor.p = Marshal.StringToCoTaskMemUni(appId);
    try {
      store.SetValue(ref key, ref valor);
      store.Commit();
    } finally {
      Marshal.FreeCoTaskMem(valor.p);
    }
    link.Save(caminhoAtalho, true);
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
