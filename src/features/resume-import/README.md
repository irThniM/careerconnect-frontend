# Resume import — dormant frontend skeleton

CV auto-fill and avatar upload are implemented in
`src/pages/candidate/CandidateProfile.tsx`, the candidate profile components and
`src/api/candidateAvatar.ts`. The reusable selection preview in this folder remains
unmounted; it is not the active automatic import flow. Backend setup is documented
in `README.md` in the backend repository.

This folder prepares a future CV-to-profile and CV-portrait preview. It contains the reusable preview and its proposed types.

## Files

- `types.ts`: proposed UI draft, source revision, field evidence/warnings, portrait candidates and apply selection contracts.
- `components/ResumeImportPreview.tsx`: controlled preview of profile fields and zero/one/multiple portrait results; no data fetching or automatic submission.

The TypeScript types are a UI proposal, **not a claim that a working HTTP contract already exists**. A future adapter must map backend `Candidates/ResumeImport` contracts into these objects. Backend draft `ResumeProcessingResult` data becomes the field list; server-side portrait bytes become an authorized preview URL, never a raw base64 image in this contract. Map server status values to the lower-case string unions here.

## Intended integration later

1. Keep the active upload path until the local analyzer/portrait extraction pipeline has been implemented and verified. After a future draft endpoint completes, pass its validated result to this preview; do not infer a ready draft from the existing `COMPLETED` CV status.
2. Add ownership-checked draft/apply endpoints and an API client only after their contracts are final. There are intentionally no guessed endpoint URLs here.
3. The parent controls `selection`, `isApplying` and `applyError`, catches submission failures and refreshes the authoritative profile after success. `applyReady` defaults to false; an eligible ready draft, valid source/profile revision, selected changes and an `onApply` callback are also required before the button enables. A callback invocation does not show a success message.
4. Keep email extracted from a CV informational. It must never change the login email through profile import.
5. Preserve user edits on reprocessing. The UI can preselect only eligible fields according to the eventual backend policy. A checkbox/`canApply` in this component does not establish data validity or permission.
6. For avatar extraction, no portrait or a failed extraction preserves the current avatar. One unambiguous candidate can later be selected according to the requested auto-avatar policy; multiple/uncertain candidates need a choice. This component itself never automatically selects or replaces an image. Validate that the selected candidate belongs to the draft and CV revision on the server.
7. The active candidate entity already has `AvatarUrl`, but the current candidate response/profile types and profile screens do not expose the complete avatar flow. Later add the authorized avatar URL to the response/mapping, show it in the overview/header, and connect portrait storage/apply without accepting an arbitrary avatar URL from the client.

## Backend authority and unfinished work

The future apply request must be checked against the authenticated owner, persisted draft, current CV version and profile revision. Do not trust candidate IDs, eligible field lists or revision strings merely because the UI supplied them. Reject stale drafts, preserve the old avatar/CV on failed storage or analysis, and avoid creating global skill entries from unverified model text.

Preview URLs must be server-issued URLs scoped to authorized candidate images; the component only renders HTTP(S) or root-relative URLs and rejects data/script URLs. There is no HTML rendering of extracted content. Add expiry/error handling when the actual image serving contract exists.

Before activation, verify missing fields, conflicting education/time data, invalid contact strings, stale drafts, changed CV/profile, model offline/timeout, no/multiple/incorrect portraits, failed upload/apply, preserving manual edits and avatar, and unchanged login email/embedding provider. No package/model download, route, migration, worker or live API call is introduced by this skeleton.
