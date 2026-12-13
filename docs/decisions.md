# Decisions

## Index

### ARCH: Architecture

| ID | Decision | Status | Summary |
|---|---|---|---|
| [ARCH-001](#arch-001) | ASAP runs without a server | Agreed | We chose a static app with no server or database over a hosted backend. The data is small and belongs to one person. We accept that sync runs from the browser. |
| [ARCH-002](#arch-002) | The app is written in SolidJS 2 with TypeScript | Agreed | We chose SolidJS 2 for its fine-grained updates: one document shows in many places. We accept a new major version with few examples. |

### DATA: Data

| ID | Decision | Status | Summary |
|---|---|---|---|
| [DATA-001](#data-001) | All data is one JSON document | Agreed | We chose one JSON document with a format version over separate records. The user can download, keep and move one file. We accept writing the whole document on each save. |
| [DATA-002](#data-002) | The browser copy is the working copy | Agreed | We chose the browser copy as the one data path, with Drive sync as a layer on top. The app works without sign-in or a connection. We accept that changes stay on one device until a sync. |
| [DATA-003](#data-003) | The rounds give the stage of an application | Agreed | We chose to derive the stage from the rounds over a stage set by hand. Only the end of an application is stored. A stage set by hand repeats the rounds and drifts. |
| [DATA-004](#data-004) | An application ends with one of five results | Agreed | Hired, Rejected, Withdrew, No reply or Position closed. These are the ends that occur. Position closed is for an end that is not about the user. |
| [DATA-005](#data-005) | A round has one of four types | Agreed | Screening, Technical, Offer or Other. These are the usual steps. Other is for all other rounds. |

### SYNC: Drive sync

| ID | Decision | Status | Summary |
|---|---|---|---|
| [SYNC-001](#sync-001) | The user syncs with a Sync button | Agreed | We chose a manual Sync button over automatic sync. The user decides when Drive changes. We accept that the user can forget to sync. |
| [SYNC-002](#sync-002) | ASAP uses Drive with the drive.file permission | Agreed | We chose drive.file over wider Drive access. ASAP sees only the files it creates, and the user sees the file in their Drive. We accept that ASAP cannot read other files. |
| [SYNC-003](#sync-003) | Sync keeps the content of the last sync | Agreed | We chose to keep the synced content over a hash of it. The comparison is exact, and the content is the base for a merge. We accept a second copy in browser storage. |
| [SYNC-004](#sync-004) | A conflict ends with the user keeping one copy | Agreed | We chose to let the user keep one copy over a merge. A merge must guess when both sides changed the same text. We accept that the other copy is lost unless the user presses Undo. |

### UX: User experience

| ID | Decision | Status | Summary |
|---|---|---|---|
| [UX-001](#ux-001) | Only active applications have a color | Agreed | Closed applications are grey. A new application takes the first color slot that no active application uses. A color identifies one application on the screen. |

### OPS: Hosting

| ID | Decision | Status | Summary |
|---|---|---|---|
| [OPS-001](#ops-001) | ASAP is hosted on GitHub Pages | Agreed | We chose static hosting on GitHub Pages: no cost, no server. A push to main that changes the app deploys after its checks pass. |
| [OPS-002](#ops-002) | ASAP uses normal URLs | Agreed | We chose normal URLs over hash URLs. The build writes a copy of the page for each path, so GitHub Pages serves every path. We accept that copy step in the build. |

<a id="arch-001"></a>
## ARCH-001. ASAP runs without a server

- **Date:** 2026-11-28
- **Status:** Agreed
- **Summary:** We chose a static app with no server or database over a hosted backend. The data is small and belongs to one person. We accept that sync runs from the browser.

<a id="arch-002"></a>
## ARCH-002. The app is written in SolidJS 2 with TypeScript

- **Date:** 2026-11-28
- **Status:** Agreed
- **Summary:** We chose SolidJS 2 for its fine-grained updates: one document shows in many places. We accept a new major version with few examples.

<a id="data-001"></a>
## DATA-001. All data is one JSON document

- **Date:** 2026-11-28
- **Status:** Agreed
- **Summary:** We chose one JSON document with a format version over separate records. The user can download, keep and move one file. We accept writing the whole document on each save.

<a id="data-002"></a>
## DATA-002. The browser copy is the working copy

- **Date:** 2026-11-28
- **Status:** Agreed
- **Summary:** We chose the browser copy as the one data path, with Drive sync as a layer on top. The app works without sign-in or a connection. We accept that changes stay on one device until a sync.

<a id="data-003"></a>
## DATA-003. The rounds give the stage of an application

- **Date:** 2026-11-28
- **Status:** Agreed
- **Summary:** We chose to derive the stage from the rounds over a stage set by hand. Only the end of an application is stored. A stage set by hand repeats the rounds and drifts.

<a id="data-004"></a>
## DATA-004. An application ends with one of five results

- **Date:** 2026-11-28
- **Status:** Agreed
- **Summary:** Hired, Rejected, Withdrew, No reply or Position closed. These are the ends that occur. Position closed is for an end that is not about the user.

<a id="data-005"></a>
## DATA-005. A round has one of four types

- **Date:** 2026-11-28
- **Status:** Agreed
- **Summary:** Screening, Technical, Offer or Other. These are the usual steps. Other is for all other rounds.

<a id="sync-001"></a>
## SYNC-001. The user syncs with a Sync button

- **Date:** 2026-11-28
- **Status:** Agreed
- **Summary:** We chose a manual Sync button over automatic sync. The user decides when Drive changes. We accept that the user can forget to sync.

<a id="sync-002"></a>
## SYNC-002. ASAP uses Drive with the drive.file permission

- **Date:** 2026-11-28
- **Status:** Agreed
- **Summary:** We chose drive.file over wider Drive access. ASAP sees only the files it creates, and the user sees the file in their Drive. We accept that ASAP cannot read other files.

<a id="sync-003"></a>
## SYNC-003. Sync keeps the content of the last sync

- **Date:** 2026-12-01
- **Status:** Agreed
- **Summary:** We chose to keep the synced content over a hash of it. The comparison is exact, and the content is the base for a merge. We accept a second copy in browser storage.

### Context and Problem Statement

Sync must tell whether each side changed since the last sync. The local side compares the
document now with what was synced. A 32-bit hash of the synced content was the first design.

### Decision Drivers

- The comparison is exact.
- The developer can read what was synced.
- A three-way merge needs the synced content as its base.
- Browser storage use stays small.

### Considered Options

| Option | Exact | Readable | Base for a merge | Storage |
|---|---|---|---|---|
| **Content of the last sync (chosen)** | Yes | Yes | Yes | One more copy of the document |
| Hash of the content | Almost: a change can give the same hash | No | No | 8 characters |

### Decision Outcome

Chosen option: content of the last sync, because it is exact, readable and ready for a merge. The
storage cost is small next to the browser limit.

- The content is canonical JSON: keys in sorted order, without `savedAt`.
- Drive has changed when its version differs and its content is not the synced content.

#### Consequences

- Good, because two copies with the same data always compare equal.
- Bad, because the sync state holds a copy of the document, written on each sync.
- Reversal: cheap. One field in the sync state changes, and one Sync rebuilds it.

<a id="sync-004"></a>
## SYNC-004. A conflict ends with the user keeping one copy

- **Date:** 2026-11-28
- **Status:** Agreed
- **Summary:** We chose to let the user keep one copy over a merge. A merge must guess when both sides changed the same text. We accept that the other copy is lost unless the user presses Undo.

### Context and Problem Statement

A conflict occurs when this browser and Drive both changed since the last sync. The conflict
pop-up lists the applications that differ. The user then needs a way to end the conflict.

### Decision Drivers

- No change is lost without the user's decision.
- Few decisions for the user per conflict.
- Little code to build and test.

### Considered Options

| Option | No silent loss | User decisions | Code |
|---|---|---|---|
| **Keep one copy, with Undo (chosen)** | Yes | One per conflict | Small |
| Pick a copy per application | Yes | One per differing application | About 150 lines |
| Three-way merge with the synced content as base | Yes, if only one side changed an application | Only where both sides changed one application | About 300 lines |

### Decision Outcome

Chosen option: keep one copy, with Undo, because conflicts are rare with one device. The
three-way merge is the next step if real conflicts happen.

- The pop-up offers Keep this browser's, Keep Drive's and Cancel.
- After a choice, Undo puts the other copy back in this browser.

#### Consequences

- Good, because the rule is simple to explain.
- Bad, because a change on one side is lost unless the user presses Undo.
- Reversal: medium. A merge adds about 300 lines and a test table, on top of SYNC-003.

<a id="ux-001"></a>
## UX-001. Only active applications have a color

- **Date:** 2026-11-28
- **Status:** Agreed
- **Summary:** Closed applications are grey. A new application takes the first color slot that no active application uses. A color identifies one application on the screen.

<a id="ops-001"></a>
## OPS-001. ASAP is hosted on GitHub Pages

- **Date:** 2026-11-28
- **Status:** Agreed
- **Summary:** We chose static hosting on GitHub Pages: no cost, no server. A push to main that changes the app deploys after its checks pass.

<a id="ops-002"></a>
## OPS-002. ASAP uses normal URLs

- **Date:** 2026-11-28
- **Status:** Agreed
- **Summary:** We chose normal URLs over hash URLs. The build writes a copy of the page for each path, so GitHub Pages serves every path. We accept that copy step in the build.
