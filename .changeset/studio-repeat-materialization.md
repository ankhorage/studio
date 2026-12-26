---
'ankhorage-studio': patch
---

Materialize each project revision into its own local directory, so materializing again no longer fails. Existing directories are never deleted; projects materialized before this change need materializing once before updates can be inspected.
