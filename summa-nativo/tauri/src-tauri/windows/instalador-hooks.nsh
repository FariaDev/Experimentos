; Hook do instalador NSIS do Tauri (bundle.windows.nsis.installerHooks):
; depois que o instalador cria os atalhos, troca o AppUserModelID deles
; (o bundle identifier) pelo WINDOWS_APP_ID da fiel 1.5.3, rodando o
; script que viaja como recurso do bundle. A busca recursiva evita
; depender do subcaminho exato do recurso na pasta instalada.
!macro NSIS_HOOK_POSTINSTALL
  FileOpen $0 "$INSTDIR\definir-aumid.log" w
  FileWrite $0 "hook-iniciou$\r$\n"
  FileClose $0
  nsExec::ExecToLog "powershell.exe -NoProfile -ExecutionPolicy Bypass -Command \"Add-Content -Path '$INSTDIR\definir-aumid.log' -Value 'powershell-iniciou' -Encoding utf8; Get-ChildItem -Path '$INSTDIR' -Recurse -Filter definir-aumid-atalho.ps1 | Select-Object -First 1 | ForEach-Object { $$_.FullName; & $$_.FullName | Add-Content -Path '$INSTDIR\definir-aumid.log' -Encoding utf8 }\""
!macroend
