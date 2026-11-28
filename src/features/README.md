# Planned frontend modules

The feature folders contain a mix of implemented pages and scaffolds. The applications pages are connected to the backend; other planned modules remain disconnected until their backend contracts and authorization rules are implemented.

The current job recommendation page remains in `src/pages/candidate/RecommendedJobs.tsx` and uses the `ai-matching` explanation panel. Job comparison is implemented in `job-comparison`; see `docs/JOB-COMPARISON.md`. The `resume-import` folder contains preparatory components; the active CV upload flow is in the candidate profile page. Scaffolds that are not registered in `src/App.tsx` are not active user flows.

`saved-jobs` stores job selections in the current browser, separately for each candidate account and the guest session. `feed` is connected to the API and requires the backend migration `AddCareerFeed`.
