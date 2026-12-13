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
| [SYNC-001](#sync-001) | ASAP syncs right after each change while the sign-in is valid | Agreed | We chose a sync right after each change over a sync 5 seconds after the last change. Changes are few, and each one reaches Drive before the user leaves. We accept one Drive write per change. |
| [SYNC-002](#sync-002) | ASAP uses Drive with the drive.file permission | Agreed | We chose drive.file over wider Drive access. ASAP sees only the files it creates, and the user sees the file in their Drive. We accept that ASAP cannot read other files. |
| [SYNC-003](#sync-003) | Sync keeps the content of the last sync | Agreed | We chose to keep the synced content over a hash of it. The comparison is exact, and the content is the base for a merge. We accept a second copy in browser storage. |
| [SYNC-004](#sync-004) | A conflict ends with the user keeping one copy | Agreed | We chose to let the user keep one copy over a merge. A merge must guess when both sides changed the same text. We accept that the other copy is lost unless the user presses Undo. |
| [SYNC-005](#sync-005) | Only a user action opens the conflict pop-up | Agreed | We chose to open the conflict pop-up only after a user action: a click on Sync, or the start of a change. An automatic sync never interrupts the user. We accept that a conflict found by an automatic sync waits for the next user action. |
| [SYNC-006](#sync-006) | ASAP syncs before each change | Agreed | We chose to sync when a change starts, and to request a Google sign-in first when none is valid. The user edits the latest copy, and needs no Sync click. We accept a Google pop-up at the first change of a visit, and a short wait at each change. |

### UX: User experience

| ID | Decision | Status | Summary |
|---|---|---|---|
| [UX-001](#ux-001) | Only active applications have a color | Agreed | Closed applications are grey. A new application takes the first color slot that no active application uses. A color identifies one application on the screen. |
| [UX-002](#ux-002) | The status says whether this browser matches Drive | Agreed | We chose a status that says Synced only after a sync in this visit, over a status from the last sync alone. Before that, it shows when the last sync was. We accept a status that changes after the first change of a visit. |

### OPS: Hosting

| ID | Decision | Status | Summary |
|---|---|---|---|
| [OPS-001](#ops-001) | ASAP is hosted on GitHub Pages | Agreed | We chose static hosting on GitHub Pages: no cost, no server. We accept the limits of a static host, such as no server-side redirects. |
| [OPS-002](#ops-002) | ASAP uses normal URLs | Agreed | We chose normal URLs over hash URLs. The build writes a copy of the page for each path, so GitHub Pages serves every path. We accept that copy step in the build. |
| [OPS-003](#ops-003) | A version tag deploys the site | Agreed | We chose to deploy on a version tag over a deploy on every push to main. Main is the release candidate, and each tag marks a version that went live. We accept one manual step per release. |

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
## SYNC-001. ASAP syncs right after each change while the sign-in is valid

- **Date:** 2026-12-13
- **Status:** Agreed
- **Summary:** We chose a sync right after each change over a sync 5 seconds after the last change. Changes are few, and each one reaches Drive before the user leaves. We accept one Drive write per change.

### Context and Problem Statement

The first design had a manual Sync button. In daily use the user forgets to press it. The user
makes a few changes per visit, each one a save. A phone freezes a page soon after the user locks
the screen or opens another app, so a sync that starts late may not finish.

### Decision Drivers

- The user does not have to remember to sync.
- A change reaches Drive before the user leaves, also on a phone.
- The user is not interrupted.

### Considered Options

| Option | No need to remember | Reaches Drive before leaving | No interruption |
|---|---|---|---|
| **Right after each change (chosen)** | Yes | Usually: the sync starts at the save | Yes |
| 5 seconds after the last change | Yes | Not always: a quick lock can stop it | Yes |
| Manual Sync button with an amber status | No | Only after a click | Yes |
| Manual Sync button with a reminder bar | No, but the bar reminds | Only after a click | No |

### Decision Outcome

Chosen option: a sync right after each change, because it is the soonest point, and changes are
few.

- A change is a save, a close, a delete or an Undo. No field writes the document while the user
  types.
- Two syncs never run at the same time. A change during a sync starts one more sync after it.
- ASAP also syncs when the tab is hidden, if a change waits, and when the tab becomes visible, while the sign-in is valid. Then a tab that stayed open shows changes made on another device.
- An automatic sync never asks Google for a sign-in. [SYNC-006](#sync-006) says when ASAP asks.

#### Consequences

- Good, because Drive is current after each change without a click.
- Bad, because Drive changes without a click, which the first design avoided.
- Reversal: cheap. The automatic triggers go, and the Sync button already exists.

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

<a id="sync-005"></a>
## SYNC-005. Only a user action opens the conflict pop-up

- **Date:** 2026-12-13
- **Status:** Agreed
- **Summary:** We chose to open the conflict pop-up only after a user action: a click on Sync, or the start of a change. An automatic sync never interrupts the user. We accept that a conflict found by an automatic sync waits for the next user action.

### Decision Outcome

- A conflict found by a click on Sync, or by the sync before a change ([SYNC-006](#sync-006)),
  opens the pop-up at once. The change does not start.
- A conflict found by an automatic sync shows the amber status ([UX-002](#ux-002)).

<a id="sync-006"></a>
## SYNC-006. ASAP syncs before each change

- **Date:** 2026-12-13
- **Status:** Agreed
- **Summary:** We chose to sync when a change starts, and to request a Google sign-in first when none is valid. The user edits the latest copy, and needs no Sync click. We accept a Google pop-up at the first change of a visit, and a short wait at each change.

### Context and Problem Statement

Google's sign-in lives in the page's memory for about an hour. A new visit starts without it, and
Google gives a new one only after a user action. The user can change data on a phone, then open
ASAP on a computer that holds an older copy. An edit there leads to a conflict later.

### Decision Drivers

- The user edits the latest copy.
- No Sync click is needed.
- Few interruptions.

### Considered Options

| Option | Edits the latest copy | No Sync click | Interruption |
|---|---|---|---|
| **Sign in and sync when a change starts (chosen)** | Yes | Yes | A Google pop-up at the first change of a visit |
| Sign in at the first save | No: the edit is done on the old copy | Yes | A Google pop-up at the first save of a visit |
| One click on Sync per visit | Only after the click | No | None |

### Decision Outcome

Chosen option: sign in and sync when a change starts, because it is the only option that checks
Drive before the edit.

- A change starts with a click on Add, Edit, Close application, Reopen, Add round, a round, Add note,
  a note, or Upload.
- Without a valid sign-in, the click requests one, then syncs, then starts the change.
- With a valid sign-in, the click syncs without a pop-up, then starts the change. A tab that stayed open also loads changes made on another device.
- When Drive changed and this browser did not, ASAP loads the Drive copy first.
- When both changed, the conflict pop-up opens ([SYNC-005](#sync-005)).
- When the sign-in or the sync fails, the change starts, and the amber status shows.

#### Consequences

- Good, because "both changed" occurs only when a change did not reach Drive.
- Bad, because each change waits for one Drive request, and about a second for a sign-in.
- Reversal: cheap. The check before a change goes, and the Sync button stays.

<a id="ux-001"></a>
## UX-001. Only active applications have a color

- **Date:** 2026-11-28
- **Status:** Agreed
- **Summary:** Closed applications are grey. A new application takes the first color slot that no active application uses. A color identifies one application on the screen.

<a id="ux-002"></a>
## UX-002. The status says whether this browser matches Drive

- **Date:** 2026-12-13
- **Status:** Agreed
- **Summary:** We chose a status that says Synced only after a sync in this visit, over a status from the last sync alone. Before that, it shows when the last sync was. We accept a status that changes after the first change of a visit.

### Context and Problem Statement

A new visit starts without a sign-in, so ASAP cannot know whether Drive changed since the last
sync. A green "Synced" then claims more than ASAP knows. When ASAP cannot sync, the user must see
it without an interruption.

### Considered Options

| Option | True at the start of a visit | Shows when ASAP cannot sync |
|---|---|---|
| **Synced after a sync in this visit, an amber status when stuck (chosen)** | Yes | Yes, without an interruption |
| Synced from the last sync alone | No | Yes |
| A reminder bar | Yes | Yes, but it interrupts |

### Decision Outcome

- Before a sync in this visit, without local changes: "Last synced" with the time, in a neutral
  color.
- After a sync in this visit, without local changes: "Synced", in green.
- While a sync is due or runs: "Not synced" or "Syncing…", in a neutral color.
- When a sync or a sign-in failed, after a conflict, or with changes and no valid sign-in:
  "Not synced since" with the time of the first change, or of the last sync, in amber.
- A time from another day shows its date too.
- The leave-page warning stays. Browsers show it only after a click in the tab.

<a id="ops-001"></a>
## OPS-001. ASAP is hosted on GitHub Pages

- **Date:** 2026-11-28
- **Status:** Agreed
- **Summary:** We chose static hosting on GitHub Pages: no cost, no server. We accept the limits of a static host, such as no server-side redirects.

<a id="ops-002"></a>
## OPS-002. ASAP uses normal URLs

- **Date:** 2026-11-28
- **Status:** Agreed
- **Summary:** We chose normal URLs over hash URLs. The build writes a copy of the page for each path, so GitHub Pages serves every path. We accept that copy step in the build.

<a id="ops-003"></a>
## OPS-003. A version tag deploys the site

- **Date:** 2026-12-13
- **Status:** Agreed
- **Summary:** We chose to deploy on a version tag over a deploy on every push to main. Main is the release candidate, and each tag marks a version that went live. We accept one manual step per release.

### Context and Problem Statement

Each push to main deployed the site. Merges that changed only tasks or workflows deployed an unchanged app. Main had no line between work that is merged and work that is live.

### Considered Options

| Option | What is live | Cost |
|---|---|---|
| **Deploy on a version tag (chosen)** | The last tag | One tag per release |
| Deploy on every push to main, with a path filter | The last app change on main | None, but no release step |
| A cycle branch, merged into main with a merge commit | Main | A second long-lived branch, a merge method per branch, a second review |

### Decision Outcome

Chosen option: deploy on a version tag, because it gives a release step without a second branch.

- Tags have the form `vMAJOR.MINOR.PATCH`, such as `v1.0.0`.
- MINOR goes up for a change the user notices in use, such as a new behavior or a new state on screen. PATCH goes up for a fix that makes the app do what it already promised.
- A release candidate is a tag such as `v1.1.0-rc.1` on a pull request's branch. It deploys the branch for a live check before the merge. The tag is deleted after the release.
- The developer decides when to tag.
- A manual run of the Deploy workflow on a tag deploys that version again.
- Release branches are not used. A fix for a version that is live while main moved on needs a new decision.

#### Consequences

- Good, because main can hold merged work that is not live yet.
- Good, because the site can go back to an earlier version by a run on its tag.
- Bad, because a merged fix is not live until the next tag.
- Reversal: cheap. The trigger in `deploy.yml` changes back.
