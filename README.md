# Super Cloud Computer

A cross-platform Electron workspace for Telegram file storage, GitHub Codespaces and Google Colab GPU runtimes. The interface also verifies optional Supabase, Vercel and Notion connections and links to Lovable.

## Run

Install Node.js 24 and run these commands from the project directory.

```sh
npm ci
npm run dev
```

For a production build, run `npm run build` followed by `npm start`. Run `npm test` for the backend checks.

## Desktop installers

Run `npm run package` on the target operating system. Installers appear in `release/`. Windows builds use NSIS, macOS builds use DMG, and Linux builds use AppImage and Debian packages. On Omarchy, use the AppImage and ensure a Secret Service keyring is available. The GitHub Actions workflow builds on all three platforms.

## Connect services

### Telegram storage

Create a bot through [BotFather](https://t.me/BotFather), add it as an administrator to a private channel, and enter the bot token and channel ID in Connections. The bot must be able to post to the channel. Upload and download from Storage.

This connector uses the Telegram Bot API. Files up to 20 MB are supported for download. The local vault keeps the file index on this device. Telegram chat history is not automatically imported. Keep independent backups of important files.

### GitHub cloud computer

Create a fine-grained GitHub token with Codespaces read and write permissions for the relevant repositories. Connect it in the app, then open Compute and refresh the Codespaces list. Start or stop an existing Codespace and open it on GitHub.

For a Linux desktop inside a Codespace, copy `templates/github-cloud-computer/.devcontainer/devcontainer.json` into your own repository and create a Codespace from it. The desktop-lite feature forwards port 6080. Open that port from the Codespaces Ports tab and keep it private. The desktop runs on Linux regardless of your local operating system.

### Google Colab GPU

Enable the Colab API in a Google Cloud project. Obtain an OAuth access token with the `https://www.googleapis.com/auth/colaboratory` scope and enter it in Connections. Enter the project ID if your credentials require a quota project. Tokens expire and can be replaced by managing the connection. Google documents the [Colab API](https://developers.google.com/colab/api/reference/rest) and [official CLI](https://github.com/googlecolab/google-colab-cli).

With a configured Google Cloud CLI, one way to obtain an application-default token is to run:

```sh
gcloud auth application-default login --scopes=openid,https://www.googleapis.com/auth/cloud-platform,https://www.googleapis.com/auth/userinfo.email,https://www.googleapis.com/auth/colaboratory
gcloud auth application-default print-access-token
```

Your OAuth client and Google account must be permitted to use the API. In Compute, check runtime options, create an eligible GPU runtime, open Jupyter, and release the runtime when finished. GPU availability and charges depend on Google account eligibility and usage.

### Optional services

Supabase accepts a hosted project URL and publishable or anon key. Vercel and Notion accept scoped access or integration tokens. These connections currently verify credentials. Lovable opens its dashboard for project management.

## Security and limitations

Credentials and the local file index are encrypted using Electron's OS-backed safeStorage. Linux requires a working keyring. The app refuses to save credentials using the Linux basic-text backend. Provider requests run in the Electron main process. The renderer has a restricted IPC bridge and no Node integration.

This is a local desktop client. It does not automatically provision GitHub repositories, synchronize the file index across devices, or provide a hosted multi-user service. Colab runtime creation can incur charges. Closing the app does not release a runtime. Release it from Compute when finished.

The architecture reference is [Cloud Computer](https://github.com/cloud-computer/cloud-computer). This project uses a Codespaces desktop template and a separate Telegram storage connector.
