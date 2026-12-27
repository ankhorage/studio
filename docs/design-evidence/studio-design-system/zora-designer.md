---
{
  "schema": "zora-designer/v1",
  "documentKind": "configuration",
  "status": "resolved-with-gaps",
  "language": "en",
  "source": {
    "mode": "screens",
    "inputs": [
      "Unify all existing Ankhorage Studio desktop and mobile design references without functional implementation.",
      "Use Templates PR #1669 as a visual-quality reference only.",
      "Represent only existing Studio routes, released owner capabilities, and verified PR state."
    ],
    "evidence": [
      "src/ankh.manifest.ts",
      "src/app",
      "src/features/embedded-target-application",
      "src/features/project-updates",
      "docs/manifest-workspace-operation-contracts.md",
      "docs/design-evidence/studio-design-system/screens (15 desktop/mobile PNG pairs)",
      "Templates PR #1669",
      "Studio #2178, #2179, #2181, #2183, #2187; ZORA #1933, #1935; Templates #1678; Projects #119; APM #318"
    ],
    "limitations": [
      "This is design documentation, not a runtime manifest or implementation.",
      "The references use the user-directed provisional geometric /\\ symbol; it is design evidence, not a released runtime asset.",
      "Open pull requests are capability gaps, not released behaviour."
    ]
  },
  "config": {
    "category": { "value": "developer_tools", "origin": "project" },
    "intent": { "value": "author local project workspaces through existing Projects, Templates, Runtime and ZORA boundaries", "origin": "project" },
    "platform": { "value": "responsive desktop and mobile", "origin": "user" },
    "viewport": { "value": { "desktop": "1440x960 minimum", "mobile": "390x844 minimum" }, "origin": "derived" },
    "themeCoverage": { "value": "light and dark owner themes", "origin": "project" },
    "primaryColor": { "value": { "light": "#5B21E6", "dark": "#C4A7E7" }, "origin": "project" },
    "harmony": { "value": "analogous", "origin": "project" },
    "tonePair": { "value": "owner-computed at composition time", "origin": "derived" },
    "typography": { "value": "compact sans hierarchy with monospace limited to technical identifiers", "origin": "derived" },
    "navigator": { "value": "existing Projects/Templates root navigation plus contextual open-project chapters", "origin": "project" }
  },
  "derivation": {
    "provenance": [
      "owner-api inspection ran against the locked Studio dependency graph before the consolidated render pass",
      "Studio manifest uses developer_tools, analogous harmony, #5B21E6 light and #C4A7E7 dark",
      "Approved Social Media Manager design references supplied the visual-quality reference"
    ],
    "diagnostics": [],
    "assumptions": [
      "The user-directed provisional geometric /\\ mark is consistent across the design-reference series.",
      "A reference cannot claim an owner result that has not been returned."
    ],
    "unsupported": [
      "Studio does not own API/admin authorization or lifecycle descriptors.",
      "Native inline text editing parity requires ZORA support.",
      "Media assignment, accepted-only picker placement, opaque card pile, and runtime labelled read-only values depend on open owner PRs."
    ],
    "ownerRuntimeDrift": []
  },
  "tokens": {
    "authority": "Owner-computed Surface themes; no copied token inventory.",
    "sharedShell": "76px desktop app bar, 72px mobile app bar, 240px screen tools, fluid canvas, 300px inspector, 16px mobile gutters."
  },
  "components": {
    "recipeDecisions": {
      "workspace": "existing AppShell and contextual navigation",
      "editor": "existing BottomSheet, SegmentedControl, ScrollView and live target canvas",
      "screenBrowser": "existing vertical-list or card-pile presentation",
      "packageUpdater": "existing Card, Button, TextInput and owner-result evidence"
    },
    "stateRequirements": [
      "Loading, empty, unavailable, error, selected and returned-owner-result states are explicit.",
      "No reference creates actions, permissions, metrics or success states absent from owner results.",
      "Desktop preserves three editor columns and mobile uses the existing bottom-sheet tool model.",
      "Status has text and a non-colour cue."
    ]
  },
  "screens": [
    { "id": "projects", "desktop": "dense list and empty detail surface", "mobile": "compact project cards", "purpose": "Open a real project and show its actual revision." },
    { "id": "templates", "desktop": "catalogue and selected artifact preview", "mobile": "ContentRail catalogue", "purpose": "Choose a published template without fabricated search or media." },
    { "id": "editor", "desktop": "three-column editor", "mobile": "canvas plus tool sheet", "purpose": "Edit or preview through existing mode authority." },
    { "id": "authoring-tools", "desktop": "Screens, Properties, Bindings, Theme, Media and API/admin", "mobile": "same tabs in sheet", "purpose": "Expose current surfaces and gaps." },
    { "id": "revision-materialization", "desktop": "immutable revision evidence and consequence-separated actions", "mobile": "revision cards/detail sheet", "purpose": "Preview, compare, restore and materialize exact revisions." },
    { "id": "package-updater", "desktop": "ordered evidence cards", "mobile": "ordered single-column evidence cards", "purpose": "Inspect, review, apply, verify and resume only from actual APM state." },
    { "id": "api-admin-and-operations", "desktop": "declared operation table and project chapters", "mobile": "endpoint and operation cards", "purpose": "Show declared APIs and existing operations without inventing administration authority." }
  ],
  "assets": {
    "bundlePath": "assets/images/aurora-launch-art.png",
    "status": "complete-for-design-evidence",
    "entries": [
      {
        "mediaId": "aurora-launch-art",
        "role": "image",
        "sourcePath": "assets/images/aurora-launch-art.png",
        "provenance": "Generated for this design-evidence consolidation; original generated source retained by the task environment.",
        "dimensions": "1672x941",
        "usages": "Concept artwork in all 30 PNG references; not a runtime manifest media reference.",
        "visualReview": "Reviewed in the full desktop/mobile reference series."
      }
    ]
  },
  "validation": {
    "scope": "configuration",
    "status": "pass-with-gaps",
    "gates": [
      "owner-api inspection: pass",
      "route and manifest inspection: pass",
      "PR-state inspection: pass",
      "visual reference presence: pass (15 desktop/mobile PNG pairs)",
      "consolidated visual review: pass (30 redrawn PNGs, all desktop/mobile pairs, editor sequence, full system, and approved Social Media Manager reference)",
      "visual/runtime acceptance: not applicable to documentation-only work"
    ],
    "applicationGate": "not-assessable",
    "ownerRuntimeDrift": [],
    "blockers": [
      "Owner design approval before functional implementation.",
      "Open owner PRs must merge and be consumed before their capability is represented as available."
    ]
  },
  "openDecisions": ["Owner design approval."]
}
---

# ZORA Designer

## Design direction

Ankhorage Studio is a precise, high-density authoring environment: dark-violet navigation, bright ivory/lavender work surfaces, deliberate grouping and technical evidence without dashboard theatre. It adopts the visual maturity of the approved Social Media Manager references—editorial cards, typography, surface discipline, icon grammar and responsive rhythm—without borrowing their business navigation or workflow.

## Resolved decisions and origins

Category, name, colour seeds, harmony and root routes come from Studio. Responsive coverage, the `/\\` provisional mark, and design-only scope come from the request. The three-column editor and mobile bottom-sheet composition come from the existing authoring workspace. State language derives only from current owner capability and PR evidence.

## Color system

Use owner-computed Surface tokens. Light starts from `#5B21E6`; dark starts from `#C4A7E7`; neither is an inversion. Violet denotes selection and primary intent, not health. Owner-returned status determines semantic colour, accompanied by text and a non-colour cue. Every reference uses the same geometric `/\\` mark and **Ankhorage Studio** wordmark; no Ankh sign, anchor, diamond, or alternate logo is permitted.

## Typography

Use a compact sans hierarchy. Technical strings—revision IDs, paths, versions and APM operation IDs—use restrained monospace. Canvas typography belongs to the target application. Inline web editing follows rendered type after Studio #2178; native parity remains an owner gap.

## Layout, shape, elevation, and motion

Desktop has one app bar, one root rail and one 240px / fluid / 300px editor layout. Mobile keeps the canvas primary and existing tools in the supported bottom sheet. Cards use low elevation, quiet borders and 12px radii. Motion expresses opening, selection and owner-reported async activity; no non-existent progress is animated.

## Component and interaction states

Use published ZORA AppShell/AppBar, Card, Button, SegmentedControl, BottomSheet, ScrollView, ContentRail, MasterDetail, EmptyState, Skeleton, DataTable and authoring elements where metadata supports them. Unsupported surfaces remain explicit. API/admin is unavailable information, not invented administration controls.

## Screen specifications

The complete desktop/mobile pair matrix, shell, Package Updater lifecycle contract and capability ledger are in `README.md` beside this record. Every listed surface maps to an existing Studio route or authoring tab.

The linked `screens/` directory provides 15 paired PNG references: Projects, Templates, Workspace, Screens, Component picker, Inline editing, Properties, Bindings, Theme, Media, API & Admin, Revision history, Materialization, Package Updater and Project operations. `assets/images/aurora-launch-art.png` is the original Aurora Launch artwork used for the reference previews; it remains design evidence only. The documented capability ledger and current owner/runtime evidence remain authoritative.

## Accessibility and validation

The reference requires headings, visible labels, 44px mobile targets, focus/selected/disabled/loading/error states, readable metadata, non-colour status cues and preserved exits. It is not runtime, assistive-tech, text-scaling or responsive-rendering proof.

## Audit summary

Not an audit: this is a configuration/design-reference record.

## Findings and remediation

The system consolidates fragmented recognition and authoring evidence without adding product behaviour. Open owner work stays a gap, not a Studio-local workaround.

## Risks needing verification

Actual brand-asset delivery, visual implementation, responsive rendering, accessibility behaviour and owner-result states need evidence after design approval.

## Not assessable

Runtime behaviour, API authorization, arbitrary project update output and open owner PR behaviour are not assessable here.

## Open decisions

Owner design approval is required before any functional implementation.

## User notes
