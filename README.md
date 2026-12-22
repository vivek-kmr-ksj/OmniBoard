# OmniBoard

## Start locally

Use Node.js 24 or newer. From this directory run `npm start` and open http://127.0.0.1:4173. There are no npm dependencies to install. Run `npm test` to exercise the numerical models, board geometry and classroom API. The integration test uses a temporary SQLite database and a loopback port.

## Demonstration

1. Rotate the methane molecule on Overview. Open Build a molecule to work with the simulation.
2. Open Whiteboard, draw a diagram, erase across a stroke, undo and add a page. Return through My notebooks and reopen the work. The guest workspace belongs to this browser.
3. Create a teacher account and a classroom. Open a separate browser profile, create a student account and join with the class code. Share a drawing, send a message, mark attendance and assign a question. An exact-answer question is graded on the server. Teachers can score written submissions.
4. Open Curriculum to inspect the official source attached to each indexed entry. Use Virtual labs to see available simulations.
5. Open AI tutor and ask how to use a lab. The offline tutor retrieves instructions and lesson content from this workspace.

## Architecture and maintenance

The browser loads native JavaScript modules. public/app.js owns hash routes and navigation. board.js edits vector page objects. science.js defines model inputs, bounds, assumptions, references and solvers. apparatus.js and labs.js connect the model state to the apparatus, observations and report. math.js parses expressions using a bounded grammar. store.js stores workspace records in IndexedDB. Signed-in records carry revision numbers for server synchronization. Conflicting local edits are preserved in a recovery record accessible through workspace export.

server/main.js handles same-origin JSON requests and static assets. server/core.js handles scrypt password hashes and opaque session tokens. server/rooms.js checks membership and teacher ownership for every classroom request. Server-sent events notify classmates of a committed change. Each client reloads the authorized state.

    users ──< tokens
    users ──< records (notebooks, lab setups, preferences)
    users ──< rooms ──< members >── users
                ├─────< posts
                ├─────< attendance
                └─────< tasks ──< submissions >── users

The database initializes from server/001.sql. Stop the server before copying the entire data directory for backup. Restore that directory with the server stopped. A workspace JSON export covers personal learning records. It excludes passwords, sessions and classroom records.

## API map

GET /api/me returns session identity. POST /api/register, /api/login and /api/logout manage access. PUT /api/profile saves preferences. POST /api/verification and /api/forgot send one-use links when mail is configured. GET /api/records and PUT /api/records/{key} synchronize private documents with a revision check. GET and POST /api/rooms list and create classes. POST /api/rooms/join enrolls by code. Room endpoints include events, posts, attendance, tasks, submit and grade. POST /api/assistant forwards a bounded conversation to Ollama.

## Deployment

Start with .env.example. Set APP_ORIGIN to the exact public HTTPS origin and configure a TLS reverse proxy before exposing the server. Keep the database on a persistent volume and Ollama on a private server interface. Set SENDMAIL_PATH to a configured mail transfer agent for email. For containers use `docker build -t omniboard .` and `docker run --rm -p 127.0.0.1:4173:4173 -v omniboard-data:/app/data omniboard`. Docker execution was unavailable on the build machine. The Node/SQLite and local-model configuration is delivered for local or self-managed hosting.

## Coverage and limitations

| Area | Delivered and verification |
|---|---|
| Science | Eleven parameterized conceptual experiments with procedural apparatus, numerical readings and references. Regression tests check equations and endpoints. External scientific review, unrestricted apparatus assembly and full practical procedures remain open. |
| Curriculum | 78 official CBSE XI/XII physics and chemistry entries indexed. See docs/OFFICIAL-COVERAGE.md for exclusions, version and source links. Full school and AKTU coverage remains open. |
| Board and notebooks | Editable multipage drawings, selection, geometry, pressure input, precision erasing, history and exports. Geometry and serialization tests pass. Advanced rich text, complete multimedia workflows and lecture recording remain open. |
| Classroom | Membership, teacher broadcast board, chat, attendance, homework and grading. Integration tests cover authorization, enrollment and grading. WebRTC, simultaneous student drawing, timed exams and scheduling remain open. |
| Accounts | Registration, login, profile, session expiration and logout. Reset and verification need working mail transport. Institution administration, OAuth and production security review remain open. |
| Offline | Guest and account-scoped IndexedDB documents, service worker shell cache and synchronization. Full offline conflict, multi-tab and device-loss testing remains open. Use personal device profiles for private offline data. |
| Tutor | Local Ollama chat integration. Model availability depends on server configuration. OCR, vision, retrieval and answer-quality validation remain open. |
| Mathematics | Safe expression calculator, plotting, sample table, numerical derivative/integral and 2×2 matrix operations with numerical tests. |
| Reporting and administration | Activity, saved setup and notebook counts use real records. Teacher roster and marks are available in each classroom. Advanced analytics, institution tenancy, content approval and curriculum authoring remain open. |

The browser smoke test in tests/screens.mjs opens twelve primary routes and checks a mobile dashboard width. For browser tests install Playwright separately or set PLAYWRIGHT_MODULE to its entry module and CHROME_PATH to a Chromium executable. The original technical illustrations and procedural models are produced for this project. Curriculum references link to their respective publishers. This build has not undergone independent accessibility, load, privacy or production acceptance review.


## Workspace backups

Run `node tools/backup-workspace.mjs /private/backup/folder/omniboard.sqlite` against the workspace's `DATA_DIR`. Choose a new file each time. The command makes a consistent SQLite backup, checks its integrity, and gives the file owner-only permissions. Store backups on encrypted media outside the served directory.

To rehearse restore, copy a backup into an empty temporary data directory as `workspace.sqlite`. Start a separate local server pointed at that directory and verify accounts and workspace records. Restore a hosted database only through an authorized maintenance window and the host's supported volume or backup workflow.
