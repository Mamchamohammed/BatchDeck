!macro customWelcomePage
  !define MUI_WELCOMEPAGE_TITLE "Welcome to BatchDeck Setup"
  !define MUI_WELCOMEPAGE_TEXT "Run and manage Windows batch scripts.$\r$\n$\r$\nClick Next to choose who can use BatchDeck and where to install it."
  !insertmacro MUI_PAGE_WELCOME
!macroend

!macro customPageAfterChangeDir
  !include nsDialogs.nsh
  # Normalize the installation path before displaying our default.
  !undef MUI_PAGE_CUSTOMFUNCTION_PRE
  Var scriptsPath
  Var scriptsDisplay
  Var previousRoot
  Page custom scriptsPage

  Function scriptsPage
    Call instFilesPre
    Call loadScriptsPath
    !insertmacro MUI_HEADER_TEXT "Choose scripts folder" "Where should BatchDeck look for batch files?"
    nsDialogs::Create 1018
    Pop $0
    ${NSD_CreateLabel} 0 0 100% 28u "Use the scripts folder beside BatchDeck.exe or choose an existing folder. Your files stay where they are."
    Pop $0
    ${NSD_CreateText} 0 35u 100% 14u "$scriptsPath"
    Pop $scriptsDisplay
    SendMessage $scriptsDisplay ${EM_SETREADONLY} 1 0
    ${NSD_CreateButton} 0 56u 70u 16u "Browse..."
    Pop $0
    ${NSD_OnClick} $0 browseScripts
    ${NSD_CreateButton} 76u 56u 80u 16u "Use default"
    Pop $0
    ${NSD_OnClick} $0 defaultScripts
    ${NSD_CreateLabel} 0 87u 100% 28u "You can change this folder for your account later in Settings."
    Pop $0
    nsDialogs::Show
  FunctionEnd

  Function loadScriptsPath
    StrCmp $previousRoot $INSTDIR done
    StrCpy $previousRoot "$INSTDIR"
    StrCpy $scriptsPath "$INSTDIR\scripts"
    IfFileExists "$INSTDIR\scripts.path" 0 done
    FileOpen $0 "$INSTDIR\scripts.path" r
    IfErrors done
    StrCpy $1 ""
    FileReadUTF16LE $0 $1
    FileClose $0
    StrCmp $1 "" done
    StrCpy $scriptsPath "$1"
    done:
  FunctionEnd

  Function browseScripts
    Pop $0
    nsDialogs::SelectFolderDialog "Choose a scripts folder" "$scriptsPath"
    Pop $0
    StrCmp $0 "error" done
    StrCmp $0 "$INSTDIR\scripts" accepted
    # The uninstaller removes other files under the install directory.
    System::Call 'shlwapi::PathIsPrefixW(w "$INSTDIR", w r0) i.r1'
    StrCmp $1 0 accepted
    MessageBox MB_ICONEXCLAMATION "Choose a folder outside the application directory or use the default scripts folder."
    Return
    accepted:
    StrCpy $scriptsPath "$0"
    ${NSD_SetText} $scriptsDisplay "$scriptsPath"
    done:
  FunctionEnd

  Function defaultScripts
    Pop $0
    StrCpy $scriptsPath "$INSTDIR\scripts"
    ${NSD_SetText} $scriptsDisplay "$scriptsPath"
  FunctionEnd
!macroend

!macro customInit
  # Silent upgrades skip the page. Read the choice before removing the old app.
  Call loadScriptsPath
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
  # Keep the default available for Settings even on a machine-wide installation.
  CreateDirectory "$INSTDIR\scripts"
  ${If} $scriptsPath != "$INSTDIR\scripts"
    FileOpen $0 "$INSTDIR\scripts.path" w
    ${Unless} ${Errors}
      FileWriteUTF16LE $0 "$scriptsPath"
      FileClose $0
    ${EndUnless}
  ${EndIf}
  ${If} ${Errors}
    SetErrorLevel 2
    Abort "Could not save the scripts folder selection."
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
