<p align="center">
  <img src="resources/batchdeck.png" width="96" height="96" alt="BatchDeck logo">
</p>

<h1 align="center">BatchDeck</h1>

<p align="center"><strong>Run and manage Windows batch scripts.</strong></p>

BatchDeck is a Windows desktop app for people who use `.bat` files to get everyday work done. Keep your development launchers, maintenance tasks, and reporting scripts in one searchable library. Start a script from the dashboard, follow its output live, and respond to prompts in the same window.

![BatchDeck in dark mode showing four demo scripts and a running report that asks for input](docs/images/batchdeck-dashboard.png)

## What you can do

- **Organize scripts.** Create, edit, rename, and delete `.bat` files. Assign categories and filter the library by name, category, or status.
- **Run and monitor jobs.** Start, stop, or restart a script. The dashboard prevents duplicate runs and shows the current status, start time, duration, and exit code.
- **Read output and answer prompts.** Watch standard output and errors in the terminal. Filter the two streams or copy the visible output.
- **Set up repeatable runs.** Save arguments and a working directory for each script. BatchDeck remembers your script settings, recent execution results, and theme. Live terminal output is kept for the current session.

![BatchDeck's script editor in light mode showing the category, working directory, arguments, and batch file contents](docs/images/batchdeck-script-editor.png)

## Get started on Windows

1. Run `BatchDeck-<version>-setup.exe`. The setup wizard lets you choose who can use BatchDeck and where to install it.
2. Open BatchDeck and click **New script**, or click **Open scripts folder** and copy an existing `.bat` file into it. Click **Refresh** after adding files outside the app.
3. Click **Run** on the script’s row. Select the script name to see its terminal output.

The Windows installer starts each new user with an empty scripts folder in their Windows profile. The **Scripts folder** section in Settings shows its exact location. When running from source, BatchDeck reads the repository’s `scripts/` folder. Those development scripts are excluded from packaged builds.

### Arguments and prompts

Use **Arguments** in the script editor for values a batch file expects when it starts. Add one value per field. The script can read them as `%~1`, `%~2`, and so on. Leave **Working directory** empty to start in the scripts folder, or enter an absolute path or a path relative to that folder.

When a running script asks for text or a choice such as `1` or `2` through `set /p`, type your answer and press **Enter**, or click **Send line**. For a single-key prompt from `choice` or `pause`, use **Send key**. Leave the field empty and click **Send key** to send Enter as a single keystroke.

## Build from source

Use Windows with Node.js 22.12 or later and npm.

```powershell
npm ci
npm run dev
```

Build the Windows installer with `npm run build:win`. The installer is written to `dist/`. The unpacked build is in `dist/win-unpacked/`. Keep that folder together if you move the unpacked app.

Run `npm run typecheck` and `npm run lint` to check changes before building.

### Project layout

BatchDeck uses Electron, React, TypeScript, Vite, and Tailwind CSS.

| Location                                                        | Responsibility                                                                    |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| [`src/main/`](src/main/)                                        | Electron lifecycle, script storage, Windows process control, and execution output |
| [`src/preload/`](src/preload/) and [`src/shared/`](src/shared/) | Typed bridge between the dashboard and the main process                           |
| [`src/renderer/`](src/renderer/)                                | Dashboard, script editor, terminal, and themes                                    |
| [`build/`](build/)                                              | Windows icon and installer configuration assets                                   |
