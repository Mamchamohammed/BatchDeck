# BatchDeck

Run and manage Windows batch scripts.

## Code layout

- `src/main/index.ts` starts Electron and manages the window lifecycle.
- `src/main/batch/` handles IPC, script files and settings, Windows process control, and execution output.
- `src/preload/` exposes the typed API defined in `src/shared/batch.ts`.
- `src/renderer/src/` contains the dashboard, script library, and terminal. `App.tsx` composes those features, and `assets/` contains their styles.

## Recommended IDE Setup

- [VSCode](https://code.visualstudio.com/) + [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint) + [Prettier](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode)

## Project Setup

### Install

```bash
$ npm install
```

### Development

```bash
$ npm run dev
```

### Build

```bash
# For windows
$ npm run build:win

# For macOS
$ npm run build:mac

# For Linux
$ npm run build:linux
```
