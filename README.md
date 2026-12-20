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

1. Download and run `BatchDeck-<version>-setup.exe` from [GitHub Releases](https://github.com/Mamchamohammed/BatchDeck/releases/latest). The setup wizard lets you choose who can use BatchDeck and where to install it.
2. Open BatchDeck and click **New script**, or click **Open scripts folder** and copy an existing `.bat` file into it. Click **Refresh** after adding files outside the app.
3. Click **Run** on the script’s row. Select the script name to see its terminal output.

On the **Choose scripts folder** step, keep the default `scripts/` beside `BatchDeck.exe` or browse to an existing folder. For a shared installation, this choice applies to all users initially. Choose a writable folder to edit scripts in the app.

To switch later, stop any running scripts and open **Settings → Scripts folder → Change folder**. BatchDeck immediately lists the selected folder’s `.bat` files and remembers your choice for your account. **Use default** returns to `scripts/` beside the executable. Switching folders leaves files in place and keeps each folder’s script settings and execution history separate.

When running from source, the default is the repository’s `scripts/` folder. Development scripts are excluded from packaged builds.

If you used an older version, copy the scripts you want to keep using from its user-profile folder into the new `scripts/` folder.

### Arguments and prompts

Use **Arguments** in the script editor for values a batch file expects when it starts. Add one value per field. The script can read them as `%~1`, `%~2`, and so on. Leave **Working directory** empty to start in the scripts folder, or enter an absolute path or a path relative to that folder.

When a running script asks for text or a choice such as `1` or `2` through `set /p`, type your answer and press **Enter**, or click **Send line**. For a single-key prompt from `choice` or `pause`, use **Send key**. Leave the field empty and click **Send key** to send Enter as a single keystroke.

## Build from source

Use Windows with Node.js 22.12 or later and npm.

```powershell
npm ci
npm run dev
```

Build the Windows installer with `npm run build:win`. The installer is written to `dist/`. To use the unpacked build, copy the entire `dist/win-unpacked/` folder to a permanent location before adding scripts. The build can replace its output folder.

Run `npm run typecheck` and `npm run lint` to check changes before building.

## Publish a Windows release

The [release workflow](.github/workflows/release.yml) runs when you push a stable `vMAJOR.MINOR.PATCH` tag. It checks both package files and the [changelog](CHANGELOG.md), runs lint and type checks, builds the x64 installer, and publishes it with that version's notes. Only the publish job has write access. It uses GitHub's built-in token.

For the first release, commit and push the 1.0.2 changes including the workflow, then run

```powershell
git tag -a v1.0.2 -m "BatchDeck 1.0.2"
git push origin v1.0.2
```

For later releases, collect changes under `## [Unreleased]`. Run `npm version patch --no-git-tag-version` (or use `minor` or `major`) to update both package files. Move the notes under a new heading such as `## [1.0.3]`. Commit and push the changes, then repeat the tag commands with the new version.

### Project layout

BatchDeck uses Electron, React, TypeScript, Vite, and Tailwind CSS.

| Location                                                        | Responsibility                                                                    |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| [`src/main/`](src/main/)                                        | Electron lifecycle, script storage, Windows process control, and execution output |
| [`src/preload/`](src/preload/) and [`src/shared/`](src/shared/) | Typed bridge between the dashboard and the main process                           |
| [`src/renderer/`](src/renderer/)                                | Dashboard, script editor, terminal, and themes                                    |
| [`build/`](build/)                                              | Windows icon and installer configuration assets                                   |
