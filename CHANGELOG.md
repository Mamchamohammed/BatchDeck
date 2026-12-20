# BatchDeck changelog

## [Unreleased]

## [1.1.0]

- Choose a scripts folder during setup or change it later in Settings. The default remains `scripts\` beside `BatchDeck.exe`.
- Switch folders without moving files. BatchDeck remembers each folder's script settings and execution history separately.

## [1.0.2]

- BatchDeck now creates an empty `scripts\` folder beside `BatchDeck.exe` on a fresh install.
- The installer preserves scripts during upgrades, reinstalls, and removal.
- If you used the previous version, copy the scripts you want from `%APPDATA%\BatchDeck\scripts` into the new folder. Choose a writable installation folder to edit scripts in BatchDeck.

## [1.0.1]

- Removed development scripts from the Windows installer so new users start with an empty library.
