# NumisCanvas Tools

Remove the background from one obverse or reverse image at a time. Compare the result and check the rim before saving. JPEG, PNG and WebP input, transparent PNG output. The browser suggests the source folder when both file pickers are available. Otherwise the browser controls the download location.

## Local development

Use Node.js 24.23 or later and Git. In a prepared checkout run `node server.js` and open http://127.0.0.1:3003/. Set PORT to change the port. Restart after a commit to refresh the footer build ID.

For a fresh checkout, install the locked test dependencies and download the version-pinned browser assets. The asset script verifies both npm archives and the selected resource manifest/chunks against recorded hashes. The product owner approved the three brand/sample assets under `build-inputs/` for this public repository; no private Designer files are needed. The sample loader places the transparent card artwork on white in memory so the demo can remove a background.

```powershell
npm ci --ignore-scripts
npx playwright install chromium
npm run assets
npm test
npm run dev
```

The browser test starts its own loopback server and uses real CPU inference on both sample images. It checks dimensions, fully opaque pixel colours, transparency, download naming, simulated file handles, independent replacement, reset and mobile width. Screenshots go to test-results. Check actual OS picker behaviour and representative coin images manually.

The status regression test simulates mask failures, coverage warnings, unavailable samples and invalid imports. The Dev suite measures real inference and checks save success and failure, status timing and responsive layouts.

## Dev limitations

HEIC, HEIF and DNG/RAW input are outside the MVP scope. Convert to a supported image format before import. Slabbed and encapsulated coins are also outside the MVP scope.


- Up to 40 megapixels and 16,384 pixels per edge. Large images can exhaust browser memory. The model uses a copy scaled to at most 1,536 pixels per edge. Its mask is applied at the original dimensions. Alpha values from 245 upwards become opaque. Partially transparent edges can undergo colour rounding.
- The shorter side of the mask bounding box drives advisory warnings below 280 px for Free and 990 px for 4K.
- Images remain in the browser during background removal. Local assets include the model and runtime. The loopback server permits dynamic JavaScript evaluation for IMG.LY's ndarray dependency. Review this policy before hosting.
- See LICENSE and the generated vendor notices. Before distribution review model, runtime and brand permissions and provide matching source for the deployed build.

## CCAS-58 review checks

On db3300a99622, load the samples, open the AGPL link and go back. Chromium returns to an empty session. The regression test opens the licence in a new tab after processing and checks the original result can still be saved.

Processing time includes first-use model loading and PNG encoding. The activity bar shows work in progress without estimating a percentage. The mask check counts pixels with alpha at least 128. Empty or full masks fail. Coverage under 1%, over 98%, or a foreground pixel on an edge prompts review. These thresholds are provisional. Always inspect details such as rims, shadows and lighting equipment.

## Card layout impact

CCAS-58 runs independently of Designer. It changes no card fields, positions, icons, visibility controls or export formats.

## Licensing release gate

See [licensing/README.md](licensing/README.md) for verified upstream notices and unresolved distribution checks. The Open Source Licences page is accessible without authentication and displays the exact commit. Do not publish a build until that commit and its corresponding source are available, the build inputs are reproducible and the licensing gate is satisfied. Local development commits may not yet be on GitHub.

## Staging packaging

`npm run package:preview` builds a clean committed tree and verified generated browser assets into `dist/numismask-preview-<commit>/`. It is a local development package and refuses to start with a Staging or Production environment. Run `node scripts/smoke-package.js` against it. `npm run package:release` refuses to create a distribution archive until all keys in `release-gates.json` have been explicitly approved with recorded evidence. Do not upload previews or the pinned vendor assets to public build artifacts while model redistribution remains unresolved.

GitHub Actions installs the locked test tooling, downloads assets from their pinned upstream locations, runs tests and checks the local preview startup. Only a manual main-branch run with the release-package input can upload a release archive, and the release gate must pass. The hosted archive contains a dependency-free CommonJS `server.js` startup wrapper, the ESM server, exact build metadata, and allowlisted public assets. No Git checkout or NPM installation is needed on Hosting.com.

Once distribution is approved, deploy the exact CI-tested main archive to `/home/magicsol/tools-staging.numiscanvas.com`, preserving the existing host configuration and previous build outside the application directory. Configure protected Staging access before uploading, verify application root and startup file `server.js`, set `NUMISMASK_ENV=staging` (release packages require an explicit Staging or Production environment) and restart the app. Verify HTTPS redirect, `/health` commit, source/licence links, image processing on desktop/mobile, and analytics disabled/enabled. Do not change Production. Roll back by restoring the previous complete package and restarting. Never replace `.htaccess`, Node virtual environment or host-provided configuration with the application archive.
## Optional analytics (CCAS-62)

Dev never sends Google Analytics. Analytics configuration is supplied at runtime through environment variables:

| Environment variable | Purpose |
|---|---|
| `NUMISMASK_ENV` | Deployment environment: `dev`, `staging` or `production`. |
| `NUMISMASK_ANALYTICS_ENABLED` | Analytics is enabled only when explicitly set to `true`. |
| `NUMISMASK_GA_MEASUREMENT_ID` | The GA4 Measurement ID assigned to the deployment environment. |

Measurement IDs must be configured in the hosting environment and must not be hardcoded in application source code. The same release artifact supports both Staging and Production without code changes.

Analytics remains disabled when the environment is unsupported, enablement is missing or invalid, or the Measurement ID is missing or malformed. The deployment operator must independently verify that the configured Measurement ID belongs to the correct application and environment before enabling analytics.

The shared consent sibling is https://app-staging.numiscanvas.com in Staging and https://app.numiscanvas.com in Production. The browser additionally validates the matching HTTPS hostname.

No tag is injected before consent. The shared versioned preference cookie is scoped to numiscanvas.com with separate environment names, a 180-day expiry, and no user identifier; Designer and NumisMask must deploy the same contract.

Google code runs in a dedicated frame separate from the image UI; withdrawing removes the frame and clears NumisMask-prefixed cookies. No pre-consent events are buffered.

Automated tests use synthetic Measurement IDs and mock Google's script and sibling domains. Verify actual GA Realtime, enhanced measurement settings, shared-cookie propagation and withdrawal on deployed Staging. Finalize draft privacy notices before release.

Analytics cookies are app-specific, so the same GA property does not automatically mean a shared GA visitor identifier.
