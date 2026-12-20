# Studio #1682 design-recognition handoff

This directory retains the canonical deterministic recognition output used for the Projects and Template Picker implementation. The reports are evidence, not manifest authority. The attached archive and its `README.txt` supplied image identification only; it did not authorize behavior or implementation choices.

## Sources and recognition

The supplied archive SHA-256 is `316c5a870c331b445be29db45bb7db05c254d6f96d414b60e6a8d6458e506489`.

| Source original | Dimensions | SHA-256 | Report |
| --- | ---: | --- | --- |
| `image-gen-1(1).png` (Projects) | 1672 x 941 | `28954d29c65783d4d5d1ffc5570133aa6175bf607b734022711eba7d0d6723f4` | `projects-recognition.json` |
| `image-gen-1(2).png` (Template Picker desktop) | 1672 x 941 | `2904f42ce644353b89f60ee1fb933fe5db5649cfd785e68c888ece6e20826376` | `template-picker-desktop-recognition.json` |
| `image-gen-2(2).png` (Template Picker mobile) | 941 x 1672 | `d988809ed43581187b5ed75cc9ffaad3f00a5fe466a748d295d873ad38f93865` | `template-picker-mobile-recognition.json` |

Recognition was run with `bun .agents/skills/zora-designer/scripts/analyze-screen.ts` against the installed owner metadata: ZORA 33.3.4, Contracts 29.17.0, Templates 13.7.8, Utility 0.5.5, and Color Theory 0.4.0. The raw reports retain every graph, candidate, alternative, unresolved `MissingElement`, and diagnostic from that pass.

The aggregate confidence was 0.12211538461538461 for Projects, 0.1008108108108108 for Template Picker desktop, and 0.11764705882352941 for Template Picker mobile. These low scores reflect the generic geometry matcher, not an absence of installed ZORA capabilities. The implementation therefore preserves the semantic responsibilities visible in the originals with supported nodes: `MasterDetail` for the responsive workspace, `ContentRail` for the mobile/desktop template catalog, and `Card`, `TextInput`, `Button`, and repeated live data bindings for the available interactions.

## Semantic resolutions

- Projects: show the live Projects list, each project's actual draft revision identifier, an explicit empty state, and the existing authorized open operation.
- Template Picker: show every live published Templates entry in a `ContentRail`; selecting a card stores the published `category`, `name`, and `slug` used by the existing create operation.
- Selected-template preview: resolve the selected published template through `resolveTemplate()` and render its `createTemplateArtifact()` manifest through Studio's existing embedded presentation path. The artifact's referenced assets remain canonical owner data; no illustrative preview is fabricated.
- The approved M3 routes remain unchanged. This change does not modify the Studio #967 revision-history implementation.

## Exact capability limits

The following are real owner/runtime limits, so the manifest keeps them visible rather than introducing a Studio-local substitute.

- Full-text catalog search is unavailable. Studio exposes only `GET /templates` with no query input in `src/features/studio-project-host/composition/createStudioApiComposition.ts`; the installed Contracts binding filter supports equality/existence rules only (`node_modules/@ankhorage/contracts/src/bindings.ts`). The workspace renders a disabled `SearchInput` and explains that all published entries are shown.
- Visual template previews use the published Templates artifact. `resolveTemplate()` verifies the selected catalog entry and `createTemplateArtifact()` returns its isolated manifest and referenced assets; Studio exposes that artifact at `GET /templates/:category/:slug` and renders the manifest through `EmbeddedTargetApplication`. It does not manufacture image data or add a second renderer.
- Selected-project persistence across an independent relaunch is unavailable. The installed `AppStateSpec` permits only the in-memory Legend provider with `persistence?: false` (`node_modules/@ankhorage/contracts/src/state.ts`), and Studio declares that exact state provider in `ankh.config.json`. Project routes still load the real selected project from Projects after a URL refresh; no relaunch-persistence claim is made.
