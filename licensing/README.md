# NumisMask licensing review — CCAS-58

Status: development only; public deployment remains blocked pending confirmation of model redistribution rights and completion of corresponding-source and dependency checks. The product owner emailed IMG.LY on 21 December 2026.

## Verified notices copied into the served assets

| Component | Pinned source | Git blob SHA |
| --- | --- | --- |
| ONNX Runtime MIT licence | [v1.21.0 LICENSE](https://github.com/microsoft/onnxruntime/blob/v1.21.0/LICENSE) | `48bc6bb4996ac924359e8e28b9ae88970e5ed3fc` |
| ONNX Runtime third-party notices | [v1.21.0 ThirdPartyNotices.txt](https://github.com/microsoft/onnxruntime/blob/v1.21.0/ThirdPartyNotices.txt) | `a449e42f6bf1962f625a3be70345ee187824242d` |
| lodash-es (Lodash upstream) | [4.17.21 LICENSE](https://github.com/lodash/lodash/blob/4.17.21/LICENSE) | `77c42f1408a38a0609cac12c887616cb21bfb736` |
| Zod | [v3.24.2 LICENSE](https://github.com/colinhacks/zod/blob/v3.24.2/LICENSE) | `2c93bb52b93391e665d01947afadde0d98e0ede5` |
| is-buffer | [v1.1.6 LICENSE](https://github.com/feross/is-buffer/blob/v1.1.6/LICENSE) | `0c068ceecbd48fc4e8279e6451793fec2bf12178` |
| ndarray | [1.0.19 release commit LICENSE](https://github.com/scijs/ndarray/blob/58f5d8ca9cd37fa708c3996b0e8bbad0937678fc/LICENSE) | `d6248de4d1796eed2c5caa7f471089500e120eb0` |
| iota-array | [1.0.0 release commit LICENSE](https://github.com/scijs/iota-array/blob/355beb8c0cd9ad35b3f31508cf6161d2b00922bf/LICENSE) | `8ce206a84544ae1623a4c94db88c18c2d9ed8009` |

The IMG.LY package and its own licence/manifest are copied intact. Its source map identifies bundled versions iota-array 1.0.0, is-buffer 1.1.6, ndarray 1.0.19, lodash-es 4.17.21 and zod 3.24.2. Both original JavaScript source maps contain embedded source contents and are copied for inspection; they are not a substitute for complete corresponding source and build scripts. ONNX's upstream notices are retained in full; verify applicability and any additional build-specific requirements for the distributed JS/WASM artifacts.

IMG.LY source candidate: [12f56cc4f2a90d624e165a715748d22efc7a1d93](https://github.com/imgly/background-removal-js/tree/12f56cc4f2a90d624e165a715748d22efc7a1d93). Verified package version 1.7.0, ONNX peer dependency 1.21.0, and Git blob SHA equality for all ten first-party source files embedded in the shipped `index.mjs.map`. This corroborates the matching upstream revision but does not prove complete build reproducibility or fulfilment of corresponding-source obligations. The build scripts and upstream dependency source must still be reviewed and made available as appropriate.

The [web-data package at that revision](https://github.com/imgly/background-removal-js/blob/12f56cc4f2a90d624e165a715748d22efc7a1d93/packages/web-data/package.json) declares ONNX Runtime `1.21.0-dev.20250206-d981b153d3`. The supplied CDN runtime WASM and loader differ from stable 1.21.0. NumisMask now chunks the stable WASM and loader from the same checksum-verified ONNX 1.21.0 npm archive as its JavaScript runtime. Both sample images passed real inference and pixel-preservation checks on the stable candidate; obverse mask counts differed slightly, so repeat representative manual image validation before release. The model itself is unchanged. The [data package manifest](https://github.com/imgly/background-removal-js/blob/12f56cc4f2a90d624e165a715748d22efc7a1d93/packages/web-data/ThirdPartyLicenses.json) is preserved in `imgly-data-ThirdPartyLicenses.txt` (blob `8b0fcdc90ec97ff66f3610e30963f143d8ab90f2`); the upstream data package AGPL licence matches the SDK licence (blob `28a020bf2e4610679d63a05600fb1ae08b3b574c`).

On 21 December 2026 the product owner explicitly approved public publication of the NumisCanvas logo and the two Designer sample coin images only. Those assets are now included in `build-inputs/`. No other Designer files are included. The browser bundles are acquired directly from versioned upstream npm archives with verified SHA256 and pinned resource manifest/chunks; the npm lockfile covers the Playwright test tooling only because the Node server is dependency-free.

## Outstanding before release

- Obtain IMG.LY clarification on the exact `isnet_fp16` weights and model distribution rights, including applicable attributions. The upstream package manifest identifies MIT; the linked DIS repository currently identifies Apache-2.0.
- Verify the complete runtime build notice inventory against exact published artifacts (including WASM build-specific notices); ndarray and iota-array original upstream release notices are now included.
- Confirm matching IMG.LY upstream source revision and corresponding source including scripts and dependencies; preserve the exact inputs and checksums for the runtime/model chunks, including any required source for the WASM binaries.
- Verify independent clean CI installation and build from the checked-in test lockfile, pinned asset downloads, and authorised sample/brand inputs. No private Designer code or user image files are required.
- Publish the exact source commit before any public deployment; ensure the source/notice endpoints are accessible without an account. Review separate authentication integration for AGPL boundaries. Record evidence in Jira and Confluence before release.
