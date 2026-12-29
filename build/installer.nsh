!macro customUnInstall
  ${ifNot} ${isUpdated}
    ReadRegStr $0 HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Infinity Music"
    StrCmp $0 '"$INSTDIR\${APP_EXECUTABLE_FILENAME}"' 0 +2
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Infinity Music"
  ${endIf}
!macroend
