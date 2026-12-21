# NumisCanvas Tools

Remove the background from one obverse or reverse photograph at a time. Compare the result and check the rim before saving. JPEG, PNG, WebP and HEIC/HEIF still photo input, transparent PNG output. The browser suggests the source folder when both file pickers are available. Otherwise the browser controls the download location.

## Local development

Use Node.js 24.23 or later and Git. In a prepared checkout run `node server.js` and open http://127.0.0.1:3003/. Set PORT to change the port. Restart after a commit to refresh the footer build ID.

For a fresh checkout run `npm install` and `npx playwright install chromium`. Extract the [IMG.LY 1.7.0 resource package](https://staticimgly.com/@imgly/background-removal-data/1.7.0/package.tgz) locally. Supply the directory containing resources.json and its chunks. The second directory must contain numiscanvas-logo.svg, numiscanvas-dummy-obverse-1200px.png and numiscanvas-dummy-reverse-1200px.png. Use authorised local assets or your own substitutes. These files are excluded from Git. The sample loader places the transparent card artwork on white in memory so the demo can remove a background.

```powershell
node assets.js C:\resources\package\dist C:\Projects\numiscanvas\public
npm test
npm run dev
```

The browser test starts its own loopback server and uses real CPU inference on both sample photos. It checks dimensions, fully opaque pixel colours, transparency, download naming, simulated file handles, independent replacement, reset and mobile width. Screenshots go to test-results. Check actual OS picker behaviour and representative coin photographs manually.

## HEIC and HEIF in Dev

Run `npm run setup:heif` in this checkout to install the separate libheif-js fallback. Restart the server and reload after setup. No external decoder requests are made by the browser. Native decoding runs first. If unavailable, the local module decodes the primary still or first image. The app uses an in-memory PNG and keeps the original file handle and basename. HDR, metadata and extra frames are not retained.

Run `npm run test:heif` after installing Playwright. This uses simulated data unless HEIF_PHOTO points to a real local file. With that setting the test imports, removes the background and checks the exported name. Inspect the result against the source for orientation, colour and dimensions, particularly for portrait photos.

Before distributing the decoder, verify the installed package, bundled codecs, patent permissions and notices. Provide matching source and build files for the actual libraries and runtime, and keep the decoder replaceable. See public/heif-notices.txt.

## Dev limitations

- Up to 40 megapixels and 16,384 pixels per edge. Large photos can exhaust browser memory. The model uses a copy scaled to at most 1,536 pixels per edge. Its mask is applied at the original dimensions. Alpha values from 245 upwards become opaque. Partially transparent edges can undergo colour rounding.
- The shorter side of the mask bounding box drives advisory warnings below 280 px for Free and 990 px for 4K.
- Photos remain in the browser. Local assets include the model and runtime. The loopback server permits dynamic JavaScript evaluation for IMG.LY's ndarray dependency. Review this policy before hosting.
- See LICENSE and the generated vendor notices. Before distribution review model, runtime and brand permissions and provide matching source for the deployed build.

## CCAS-58 review checks

On db3300a99622, load the samples, open the AGPL link and go back. Chromium returns to an empty session. The regression test opens the licence in a new tab after processing and checks the original result can still be saved.

Processing time includes first-use model loading and PNG encoding. The activity bar shows work in progress without estimating a percentage. The mask check counts pixels with alpha at least 128. Empty or full masks fail. Coverage under 1%, over 98%, or a foreground pixel on an edge prompts review. These thresholds are provisional. Always inspect details such as rims, shadows and lighting equipment.

## Card layout impact

CCAS-58 runs independently of Designer. It changes no card fields, positions, icons, visibility controls or export formats.
