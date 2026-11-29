# How to update this knowledge base (procedure for future sessions)

Run this after a project ships or a significant feature/fix lands. Never delete history silently: mark things **DEPRECATED** with a date and the replacement.

## Steps
1. **Diff the engine**: md5 + line count of `web/*.js` and `tools/*` of the new project vs `reference/source/engine3/` and the last delta folder;
   update the matrix in `PROJECT_RELATIONSHIP_MAP.md`.
2. **New project row** in `PROJECT_OVERVIEW.md` (classification, story, characters, systems) and `PROJECT_TIMELINE.md` (dates from mtimes/transcripts).
3. **New systems** → the matching `documentation/*.md` file + `ENGINE_CAPABILITIES.md` status (only with source/test evidence) + `ENGINE_ARCHITECTURE.md` generation table.
4. **Bugs**: append rows to `bugs/BUG_DATABASE.md` with the next free ID (current last: BUG-052); move solved items from `bugs/KNOWN_ISSUES.md` (keep a "resolved on" note);
   add the fix to `bugs/VERIFIED_FIXES.md` only after a shipped render; extend `bugs/BUG_PREVENTION_CHECKLIST.md` if it is a new class of bug.
5. **Preferences**: new user corrections → `prompting/USER_PREFERENCES.md` (quote the user's words + date). New prompts → `prompting/PROMPT_HISTORY.md`.
6. **Versions**: three.js / Playwright / Kokoro / ffmpeg changes → `reference/ENGINE_VERSIONS.md`, `reference/DEPENDENCIES.md`.
7. **Source snapshot**: if the newest project changes engine files, copy only the changed files into `reference/source/<project>-delta/`
   (no textures, sounds, renders, node_modules).
8. **Skins**: new approved skins → `assets/player-skins/` + `documentation/skin-management.md` table.
9. **GitHub skills**: `git ls-remote https://github.com/fahniazz/claude-shorts-skills HEAD`; if changed, update the commit in `reference/GITHUB_REPOSITORY.md` and `workflow/INSTALL_TOOLS.md` (do the same for ponytail, graphify, caveman, remotion; re-check their install commands). Never bundle repo copies in the ZIP.
10. **CHANGELOG.md**: add a dated entry with labels `VERIFIED / EXPERIMENTAL / UNRESOLVED / DEPRECATED`.
11. Re-zip and validate (all files present, relative links resolve — run `python -I workflow/validate_kb.py .` from the KB root).
