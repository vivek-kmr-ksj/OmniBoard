# OmniBoard dependency inventory

The [machine-readable inventory](dependency-inventory.json) records npm versions and registry integrity values, and SHA-256 checksums for shipped third-party browser scripts, HTML simulations, Java lab JARs and the Azul runtime. Generate it with `python3 tools/inventory-dependencies.py`. Run the same command with `--check` to detect changes before a release.

- The npm lockfile pins sharp 0.35.6 and its supported platform packages. Run `npm ci --omit=dev --ignore-scripts` on the deployment target. The tested macOS build reported libvips 8.18.8.
- PDF.js 5.6.205 is read from the PDF and worker headers. Google model-viewer 4.1.0 was matched against its npm tarball. OmniBoard disables the bundled Meshopt decoder, since its offline import accepts uncompressed GLB. SmilesDrawer 2.4.2 and the bundled Three.js and Lit releases were read from the bundles.
- PhET HTML builds use the version embedded by their build tools. Legacy Java versions come from per-project archive metadata. Bundled versions without authoritative metadata are marked null rather than guessed. An archive hash identifies the exact bytes, even when its internal dependencies cannot all be identified.
- Platform-provided scripts, online embeds, content-only assets, and external operating system dependencies are outside the artifact list. The complete native desktop installers have their own distribution checks.

The npm advisory report covers installed npm packages. It does not cover embedded code. In particular, the Geometry export currently embeds jsPDF 2.5.1, a version within the range of published upstream advisories. OmniBoard runs Geometry in a sandboxed frame. Review that library separately before treating the full dependency set as cleared.

Math3D React 1.3.0 is built from upstream commit `ead46e6c0ab823ba3884016c0abd588d691d3dd5`. The downloadable source alongside the studio includes the modified client, npm lockfile, and license notices. The offline build disables analytics and server-based sharing. The frame blocks network requests and browser storage access. OmniBoard saves graphs through a message from that frame.
