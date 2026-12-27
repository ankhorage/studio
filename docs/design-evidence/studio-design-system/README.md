# Ankhorage Studio design-reference system

## Scope and authority

This is the single responsive visual direction for the existing Ankhorage Studio workspace. It supersedes isolated Projects and Template Picker recognition notes in `docs/design-evidence/studio-1682/` as the product-level reference; those reports remain historical evidence.

The reference is design documentation only. It changes no manifest, routes, bindings, permissions, package behaviour, or materialization. The adjacent historical decision record remains capability evidence; it was not used as the creative methodology for this render pass.

## Render methodology

The thirty canonical references were individually composed with the installed **Expo Native UI** skill as the primary mobile and responsive-design methodology, then generated as complete PNG user-interface compositions. Each mobile view preserves a meaningful canvas or selected-project context and exposes contextual tools through a native-feeling bottom sheet. Each desktop editor view preserves the screens/layers, canvas and inspector relationship. The approved Social Media Manager references informed visual density, hierarchy, typography, imagery, iconography and responsive composition only.

| Evidence | Design use | Never infer |
| --- | --- | --- |
| Studio `main` (`3b252952`) | existing routes, themes, editor topology, package updater state | routes or actions |
| ZORA 36.7.2 owner inspection | supported components, navigator kinds, themes, diagnostics | local substitutes for owner components |
| Templates PR #1669 | information density, lavender surface quality, type rhythm, icon language, responsive composition | Social Media Manager navigation or workflows |
| Studio #2178/#2181/#2187, Projects #119, APM #318 | merged behaviour that may be shown | unverified acceptance |
| Studio #2179/#2183, ZORA #1933/#1935, Templates #1678 | explicit capability gaps | shipped functionality |

Studio metadata owns the brand seed: **Ankhorage Studio**, light `#5B21E6`, dark `#C4A7E7`, analogous harmony. Every reference uses the same provisional geometric `/\\` symbol beside the wordmark **Ankhorage Studio**. It is never substituted with an Ankh sign, anchor, diamond, or alternative logo.

## One shared shell

| Region | Desktop (>=1024) | Mobile (<1024) |
| --- | --- | --- |
| App bar | 76px; `/\\` mark, breadcrumb/current project, Edit/Preview, contextual utilities | 72px; `/\\` mark/name, current project/screen, Edit/Preview when open |
| Root navigation | One fixed rail: Projects and Templates. Project chapters appear only after a project opens. | One compact root navigation: Projects and Templates. Project chapters are contextual. |
| Editor | Three columns: screen tools 240px, live canvas fluid, inspector 300px. | Canvas primary; one existing tool strip opens the 80% bottom sheet. |
| Surface | Dark-violet navigation, bright ivory/lavender work surfaces, 12–18px radii, low elevation, semantic 1px borders. | Same roles, 16px gutters, full-width cards; bottom-sheet tools use one stable elevated surface. |
| Typography | One compact sans hierarchy: h1 36/44, h2 20/28, body 16/24, metadata 13/18. Monospace only for IDs, paths, versions and operation IDs. | h1 32/40; same body and metadata roles, never tiny status text. |
| Icons | One geometric line-icon family; 20px tools/nav, 16px metadata. | Same icon/label pairs; selected items have labels, not colour alone. |

Brand violet means selection or primary intent only. Status uses text plus icon/shape and semantic tone: neutral for unavailable/unknown, blue for inspectable, amber for review required, green only for owner-reported verified success, red only for owner-reported failure. Do not show invented percentages, progress, permissions, or success.

## Route continuity

`/` remains Projects and Templates remains the existing catalogue route. The only contextual project chapters are editor/root, Build, Operate, Process Engine and Release. This system adds no dashboard, settings, activity feed, command palette, notification centre, global search, or competing mobile navigation.

A selected project remains visible across rail, app bar and project chapters. On mobile, the contextual chapter chooser belongs in the compact navigation/sheet and returns using platform back. Revision canvas mode shows the existing **Back to current** action; it is not a permanent route.

## Desktop and mobile reference pairs

Each pair uses the shared shell. “Unavailable” is explicit owner-capability information, not a disabled control pretending an action exists.

| Reference | Desktop | Mobile | Required states |
| --- | --- | --- | --- |
| Projects | dense project list with revision ID, updated metadata, open action and empty detail surface | compact cards with the same metadata and open action | loading, empty, selected, project-not-found |
| Templates | catalogue plus selected published-artifact preview | one-card-at-a-time existing ContentRail | loading, no templates, selected preview, failure |
| Editor — Edit | three-column editor; selected live-canvas node and Properties inspector | canvas plus tool strip and Properties sheet | no selection, selected node, unavailable surface |
| Editor — Preview | same canvas framing without authoring selection affordance; sole Edit/Preview mode segment | same mode segment, canvas fills body | preview, return-from-revision |
| Screens — List | title, route and selected marker; local List/Cards segment | vertical list in sheet | empty, selected, unavailable browser |
| Screens — Card pile | ZORA card-pile only; opaque/clipped pile remains pending ZORA #1933 | sheet presentation, not an invented carousel | pending owner fix, selected card |
| Inspector — Properties | grouped label/value fields; mutable and read-only values visibly distinct | one section at a time in sheet | selected, no selection, read-only pending ZORA #1935 |
| Inspector — Bindings | property-to-declared-source rows; no synthetic binding chooser | same groups in one column | no bindings, selected binding, no node |
| Inspector — Theme | actual theme surfaces and active-surface selector | existing horizontal section strip | available surfaces, unavailable authoring |
| Inline editing | live type scale; subtle edit boundary; Escape/blur/submit stated | same text-first treatment | active, committed, cancelled, native limitation |
| Component picker | search and insertion cards only for Templates-accepted placement | search, then accepted cards or the explicit empty state in sheet | no target, no accepted component, pending Studio #2183 |
| Media | existing pool/stored revision media with source/provenance | sheet list with thumbnail, type, use context | unavailable, persistence feedback, assignment pending Templates #1678 |
| Revision history | immutable timeline/list; Preview, Compare, Restore, Materialize separated by consequence | revision cards/detail sheet, visible Back to current | loading, selected, preview, compare, restore success/error |
| Materialization | exact revision identity and directory evidence only when returned | same evidence in detail card | not materialized, owner-reported progress, success/failure, legacy needs materialization |
| Package Updater | ordered evidence cards: Inspect → Review → Apply → Verify / Resume recovery | same ordered cards, one relevant next primary action | unknown, inspected, blocker plan, reviewed executable plan, execution, recovery, verification |
| API & Admin | operation table: method, path, intent, protocol plus unavailable owner-lifecycle message | grouped endpoint cards | unavailable only |
| Project operations | Build, Operate, Process Engine, Release as existing compact operation cards | one chapter at a time | idle, loading, returned result, error |

## Visual reference evidence

Each linked PNG is a design reference, not a product capture or an implementation specification. The pair is reviewed together: it preserves the shared shell while showing the appropriate wide or narrow composition. The state language in the matrix above remains authoritative; a reference does not turn a visible concept into a shipped action.

The shared Aurora Launch artwork is an original generated design asset, retained at [`assets/images/aurora-launch-art.png`](assets/images/aurora-launch-art.png). It gives the project, template, canvas and media views a consistent realistic preview without claiming that the image is a persisted runtime media assignment. Runtime media authority remains with the manifest and returned project evidence.

| View | Desktop reference | Mobile reference |
| --- | --- | --- |
| Projects | [Projects desktop](screens/01-projects-desktop.png) | [Projects mobile](screens/02-projects-mobile.png) |
| Templates | [Template picker desktop](screens/03-template-picker-desktop.png) | [Template picker mobile](screens/04-template-picker-mobile.png) |
| Editor — Edit and Preview | [Workspace desktop](screens/05-workspace-desktop.png) | [Workspace mobile](screens/06-workspace-mobile.png) |
| Screens — List and card-pile capability state | [Screens desktop](screens/07-screens-desktop.png) | [Screens mobile](screens/08-screens-mobile.png) |
| Component picker | [Component picker desktop](screens/09-components-desktop.png) | [Component picker mobile](screens/10-components-mobile.png) |
| Inline editing | [Inline editing desktop](screens/11-inline-editing-desktop.png) | [Inline editing mobile](screens/12-inline-editing-mobile.png) |
| Inspector — Properties | [Properties desktop](screens/13-properties-desktop.png) | [Properties mobile](screens/14-properties-mobile.png) |
| Inspector — Bindings | [Bindings desktop](screens/15-bindings-desktop.png) | [Bindings mobile](screens/16-bindings-mobile.png) |
| Inspector — Theme | [Theme desktop](screens/17-theme-desktop.png) | [Theme mobile](screens/18-theme-mobile.png) |
| Media | [Media desktop](screens/19-media-desktop.png) | [Media mobile](screens/20-media-mobile.png) |
| API & Admin | [API and Admin desktop](screens/21-api-admin-desktop.png) | [API and Admin mobile](screens/22-api-admin-mobile.png) |
| Revision history | [Revision history desktop](screens/23-revision-history-desktop.png) | [Revision history mobile](screens/24-revision-history-mobile.png) |
| Materialization | [Materialization desktop](screens/25-materialization-desktop.png) | [Materialization mobile](screens/26-materialization-mobile.png) |
| Package Updater | [Package Updater desktop](screens/27-package-updater-desktop.png) | [Package Updater mobile](screens/28-package-updater-mobile.png) |
| Project operations | [Operations desktop](screens/29-operations-desktop.png) | [Operations mobile](screens/30-operations-mobile.png) |

## Consolidated visual review

All 30 PNG references were reviewed as 15 adjacent desktop/mobile pairs. The review checks the shared `/\\` mark and **Ankhorage Studio** wordmark, violet/ivory surface roles, compact type scale, context-specific controls, Aurora Launch/r3 content continuity, realistic project art, and explicit capability-state treatment. It also checks the editor sequence as one workflow: desktop preserves screen navigation, canvas and inspector; mobile preserves the same canvas context with contextual inspector content rather than changing application shells. The Workspace and Component Insertion mobile references were refined in this final pass to remove physical handset frames and OS chrome while retaining their native application headers and bottom sheets. The Inline Text Editing, Properties Inspector, and Bindings Inspector pairs now carry matching use-case labels in their application headers.

| Pair | Final visual review |
| --- | --- |
| Projects | Editorial project imagery, selected-project detail and compact mobile cards retain the same Aurora Launch/r3 context. |
| Templates | Catalogue density, preview artwork and template metadata remain equivalent without adding catalogue actions. |
| Workspace | Desktop keeps the three-part editor; mobile is now an edge-to-edge application surface with the same selected heading and Properties sheet. |
| Screens & Routes | Route selection, canvas preview and the explicit card-pile limitation remain aligned on both sizes. |
| Component Insertion | The accepted-only target and empty accepted set stay visible; mobile is now edge-to-edge rather than a device mockup. |
| Inline Text Editing | The active canvas text, typography controls and commit/cancel state describe one direct-editing state. |
| Properties Inspector | Grouped values, owner-provided status and the selected heading correspond across the pair. |
| Bindings Inspector | The selected element, declared source rows and no-bindings state remain explicit without a synthetic chooser. |
| Theme | Shared violet/ivory surface previews and the unavailable-authoring distinction are preserved. |
| Media Library | Asset imagery, inspection hierarchy and pending-assignment treatment remain clear and consistent. |
| API & Admin Information | Method, path, intent and protocol stay informational; no lifecycle or authorization capability is implied. |
| Revision History | Current draft, immutable revisions, comparison and restoration consequences remain visually separated. |
| Materialization | Exact revision identity and owner-returned-evidence boundaries remain visible without fabricated progress. |
| Package Updater | The ordered inspect, review, apply, verify and conditional recovery sequence retains its factual state language. |
| Operations | Capability cards, executable-operation boundaries and returned-result states remain distinct at both densities. |

The approved Social Media Manager reference was used as a quality comparison for density, card hierarchy, spacing rhythm, and responsive composition only. Its Calendar, Analytics, and Team navigation is intentionally absent. This is visible design-evidence review, not a claim of runtime behaviour, semantic accessibility, responsive implementation, or owner-returned execution outcomes.

## Package Updater: exact state language

| Stage | Display | Do not display |
| --- | --- | --- |
| Inspect | “Inspect updates” plus returned inventory/status. Show package names and installed/offered versions only when the result supplies them. | update counts, compatibility grades, percentage progress |
| Review | returned plan ID, actions, blockers and exact package/version changes. “Confirm plan review” is local acknowledgement. | invented plan, risk score or approval |
| Apply | enabled only after a returned complete blocker-free plan was reviewed. Explicit permission toggles begin “not allowed”. | prechecked owner-code, lifecycle-script, external-effects permission; auto-apply |
| Verify | operation ID and returned verification evidence. | Verified before owner output says so |
| Recovery | “Resume recovery” only with operation ID; it continues an operation. | rollback, reset, recovery-success claim |

Known evidence may be shown as release facts, never as a generated project plan: Projects `^2.3.0` declares Bun and emits `bun.lock`; Studio uses APM `^0.8.96`; APM #318 excludes large `ankh.config.json` from dependency evidence. Materialization requires Bun and registry access; it does not imply an update was applied.

## Capability ledger

| Capability | Reference treatment | Basis |
| --- | --- | --- |
| Web inline typography | available | Studio #2178 merged |
| Revision return/restored-project continuity | available | Studio #2181 merged |
| Repeat materialization and update planning basis | available | Studio #2187, Projects #119, APM #318 merged |
| Inspector tab retained after save | pending, never promised | Studio #2179 open |
| Accepted-only component insertion | pending / current empty state | Studio #2183 open |
| Opaque clipped card pile | explicit gap, no completed pile claim | ZORA #1933 open |
| Labelled read-only value runtime | explicit pending support | ZORA #1935 draft |
| Image media assignment | browsing/storage only; assignment pending | Templates #1678 draft |
| API/admin lifecycle | unavailable information surface | Studio declares operations, not authorization/lifecycle descriptors |

## Review gate

Design approval should check every pair against one shell: the exact `/\\` mark and **Ankhorage Studio** wordmark, one navigation model, desktop three-column editor, mobile sheet-only tools, actual route continuity, shared type/icon system, legible high density, explicit empty/loading/error states, and no unsupported interaction treated as real. These references are not runtime, responsive-rendering, or accessibility acceptance evidence.
