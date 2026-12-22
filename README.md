# OmniBoard

OmniBoard is a teaching workspace for the classroom screen. A teacher can write on a board, open a graph beside a lesson, or rotate an anatomy model while discussing its parts. The browser is the classroom display. On a desktop installation, the computer also runs a small local server.

## Open the board

| Where you are teaching | How to start |
| --- | --- |
| Hosted classroom | Open the [OmniBoard classroom](https://omniboard-classroom.embarko.app/) and sign in with your OmniBoard account. New registrations use a Gmail address and an email verification code. Choose a password specifically for OmniBoard. |
| Apple Silicon Mac | From the Mac distribution ZIP, extract **OmniBoard Teacher.app**, move it to Applications and open it. Use the app menu to reopen the board or quit the local server. |
| Windows x64 | Extract the **entire Windows distribution ZIP**, then run **Install OmniBoard.cmd**. Use the desktop shortcut for later lessons. Keep the server window running while teaching. F11 toggles full screen in Edge or Chrome. |

The desktop packages include the runtime. The installation script downloaded alone from GitHub lacks the runtime and lesson files. The archive in `releases/` is a snapshot of the **v23 hosted deployment**. To run this repository directly, use the source instructions below.

## A first lesson

1. Open **Whiteboard**, write with the pen, then switch to selection to move or resize your work. Add another page for the next example. Use **My notebooks** to return to a saved lesson.
2. In the board's **Maths tools**, choose **3D graphing**. Use OmniBoard 3D when teaching offline. Desmos 3D and Math3D load online and need an internet connection.
3. Open **Anatomy explorer**, choose a model, then use its structure list and view controls to point out the part you are discussing. **3D model search** looks up additional models online.
4. In **Virtual labs**, check the chosen experiment on the classroom device before the lesson. Packaged simulations, legacy desktop activities and external editors have different runtime requirements.

For a lesson without internet, use the desktop distribution and open the materials you intend to teach beforehand. A browser's cached hosted session and a full desktop installation have different offline coverage. Signing up, receiving mail and fetching new models require connectivity.

## Run from source

Install Node.js 24 with npm and run these commands in the repository root:

```sh
npm ci
npm start
```

Open <http://127.0.0.1:4173>. The default address is local to your computer. For development, use `npm run dev` to restart the server as you edit. Run `npm test` for the automated suite. It includes board geometry, account workflows, access checks and numerical models. Database integration tests use temporary storage.

## Where lessons and accounts live

The browser keeps workspace records in IndexedDB. Use the same browser profile and address when reopening a local lesson. Clearing site data can remove device-only work. **Settings → Export workspace** makes a portable copy of personal workspace records.

The server stores accounts and synchronized records in `DATA_DIR/workspace.sqlite`; the source checkout defaults to `./data`. The Mac launcher uses `~/Library/Application Support/OmniBoard Teacher/Data`. Windows uses `%LOCALAPPDATA%\OmniBoard\data`. For a hosted instance, mount persistent storage at the configured data directory. Passwords are stored as hashes.

To back up the server, point `DATA_DIR` at the active data directory and run `node tools/backup-workspace.mjs /path/to/private/backup.sqlite` with a new destination filename. Store backups outside the repository and web root. Test recovery in a separate empty directory before relying on a backup.

## Running a hosted classroom

Set `OMNI_REQUIRE_LOGIN=1`, set `APP_ORIGIN` to the exact public HTTPS origin, and configure a persistent `DATA_DIR`. Put a TLS endpoint in front of the application. The container enables the login requirement by default. Supply the Gmail app password to the server through the host's secret manager as `GMAIL_APP_PASSWORD`. The example environment file lists configuration names only. For a test instance using Gmail, set `OMNI_MAIL_PREVIEW=1` and `OMNI_PREVIEW_RECIPIENT` to the authorized test inbox.

## Working on the project

- **public/** contains the classroom interface, whiteboard, graph tools, anatomy assets and simulation players.
- **server/** contains request handlers, account verification, SQLite migrations and administration.
- **tests/** contains automated checks. Desktop interaction and lesson delivery also need device testing. The v23 Mac runtime was exercised locally. The Windows x64 archive was checked, with a native Windows installation test still outstanding.
- **macos/** and **windows/** contain the platform launchers. **tools/** contains backup, asset and inventory utilities.

For the scope of the dependency audit, read the [dependency inventory](docs/DEPENDENCIES.md). Embedded third-party players have their own review requirements, including the older jsPDF component in the Geometry player. To report a security concern privately, contact **omniboardd@gmail.com** with the affected version and feature. Leave passwords, verification codes and real user records out of the report.
