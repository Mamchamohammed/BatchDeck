!macro customWelcomePage
  !define MUI_WELCOMEPAGE_TITLE "Welcome to BatchDeck Setup"
  !define MUI_WELCOMEPAGE_TEXT "Run and manage Windows batch scripts.$\r$\n$\r$\nClick Next to choose who can use BatchDeck and where to install it."
  !insertmacro MUI_PAGE_WELCOME
!macroend

!macro batchDeckRestoreScripts id
  IfFileExists "$INSTDIR.batchdeck-scripts-backup\*.*" 0 batchDeckRestoreDone_${id}
  IfFileExists "$INSTDIR\scripts" batchDeckRestoreError_${id}
  CreateDirectory "$INSTDIR"
  ClearErrors
  Rename "$INSTDIR.batchdeck-scripts-backup" "$INSTDIR\scripts"
  IfErrors batchDeckRestoreError_${id} batchDeckRestoreDone_${id}

  batchDeckRestoreError_${id}:
    SetErrorLevel 2
    Abort "Could not restore scripts. They are saved at $INSTDIR.batchdeck-scripts-backup."
  batchDeckRestoreDone_${id}:
!macroend

!macro customInstall
  !insertmacro batchDeckRestoreScripts install
  ClearErrors
  CreateDirectory "$INSTDIR\scripts"
  ${If} ${Errors}
    SetErrorLevel 2
    Abort "Could not create $INSTDIR\scripts."
  ${EndIf}
!macroend

!macro customRemoveFiles
  # Stage user scripts on the same volume before removing installed files.
  !insertmacro batchDeckRestoreScripts beforeRemoval
  ${If} ${FileExists} "$INSTDIR\scripts\*.*"
    ClearErrors
    Rename "$INSTDIR\scripts" "$INSTDIR.batchdeck-scripts-backup"
    ${If} ${Errors}
      SetErrorLevel 2
      Abort "Could not protect $INSTDIR\scripts. Close files in the folder and try again."
    ${EndIf}
  ${EndIf}

  ${If} ${isUpdated}
    CreateDirectory "$PLUGINSDIR\old-install"
    Push ""
    Call un.atomicRMDir
    Pop $R0
    ${If} $R0 != 0
      Push ""
      Call un.restoreFiles
      Pop $R0
      !insertmacro batchDeckRestoreScripts removalFailed
      SetErrorLevel 2
      Abort "Could not remove the previous BatchDeck installation."
    ${EndIf}
  ${EndIf}

  SetOutPath $TEMP
  RMDir /r "$INSTDIR"
  !insertmacro batchDeckRestoreScripts afterRemoval
!macroend
