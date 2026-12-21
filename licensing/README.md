# NumisCut licensing review — CCAS-58

Status: development only; public deployment remains blocked pending confirmation of model redistribution rights and completion of corresponding-source and dependency checks. The product owner emailed IMG.LY on 21 December 2026.

## Verified notices copied into the served assets

| Component | Pinned source | Git blob SHA |
| --- | --- | --- |
| ONNX Runtime MIT licence | [v1.21.0 LICENSE](https://github.com/microsoft/onnxruntime/blob/v1.21.0/LICENSE) | `48bc6bb4996ac924359e8e28b9ae88970e5ed3fc` |
| ONNX Runtime third-party notices | [v1.21.0 ThirdPartyNotices.txt](https://github.com/microsoft/onnxruntime/blob/v1.21.0/ThirdPartyNotices.txt) | `a449e42f6bf1962f625a3be70345ee187824242d` |
| lodash-es (Lodash upstream) | [4.17.21 LICENSE](https://github.com/lodash/lodash/blob/4.17.21/LICENSE) | `77c42f1408a38a0609cac12c887616cb21bfb736` |
| Zod | [v3.24.2 LICENSE](https://github.com/colinhacks/zod/blob/v3.24.2/LICENSE) | `2c93bb52b93391e665d01947afadde0d98e0ede5` |
| is-buffer | [v1.1.6 LICENSE](https://github.com/feross/is-buffer/blob/v1.1.6/LICENSE) | `0c068ceecbd48fc4e8279e6451793fec2bf12178` |

The IMG.LY package and its own licence/manifest are copied intact. Its source map identifies bundled versions iota-array 1.0.0, is-buffer 1.1.6, ndarray 1.0.19, lodash-es 4.17.21 and zod 3.24.2. Both original JavaScript source maps contain embedded source contents and are copied for inspection; they are not a substitute for complete corresponding source and build scripts. ONNX's upstream notices are retained in full; verify applicability and any additional build-specific requirements for the distributed JS/WASM artifacts.

## Outstanding before release

- Obtain IMG.LY clarification on the exact `isnet_fp16` weights and model distribution rights, including applicable attributions. The upstream package manifest identifies MIT; the linked DIS repository currently identifies Apache-2.0.
- Acquire and check original licences for ndarray 1.0.19 and iota-array 1.0.0, and verify the complete dependency and runtime build notice inventory against exact published artifacts.
- Confirm matching IMG.LY upstream source revision and corresponding source including scripts and dependencies; preserve the exact inputs and checksums for the runtime/model chunks, including any required source for the WASM binaries.
- Generate and commit an npm lockfile; verify independent clean installation and build, with authorised brand/sample images or independent substitutes. Do not expose private Designer code or user image files.
- Publish the exact source commit before any public deployment; ensure the source/notice endpoints are accessible without an account. Review separate authentication integration for AGPL boundaries. Record evidence in Jira and Confluence before release.
