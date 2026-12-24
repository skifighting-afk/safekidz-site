# Website change checks

Start each new task from the repository root with `node .safety/start.cjs site` (or `booking`, `content`). Work only in the new worktree it prints. If already on a task branch, keep that worktree. Preserve existing edits.

Run `node --test .safety/pages.test.cjs` and verify changed screens at desktop and mobile widths using simulated data. Do not send live reservations, messages or payments as tests. Push the task branch first. Verify the site-safety result on the exact commit and retest on the most recent main before release. Keep a pre-change commit for recovery. Only publish within the requested scope.
