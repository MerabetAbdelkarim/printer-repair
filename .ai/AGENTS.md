# AI Agent Working Rules

## Project Knowledge

The `.ai` directory is the single source of truth for this project.
`ARCHITECTURE.md` exists only here (the README links to it); do not recreate a copy elsewhere.

The initial full project analysis must happen only once.

After the AI workspace has been created:

- Never rescan the entire project unless explicitly requested.
- Never rebuild PROJECT.md, ARCHITECTURE.md or INDEX.md from scratch unless the user asks for it.
- Update documentation incrementally.
- Trust the information stored in `.ai` unless it becomes outdated — verify against the code before relying
  on a specific file, function or rule, and fix the document when it is wrong.
- Read only the files required for the current task.

## Context Loading Priority

Always load context in this order:

1. AGENTS.md
2. MEMORY.md (conventions, rules that must not be broken, gotchas)
3. INDEX.md
4. PROJECT.md (only if high-level context is needed)
5. ARCHITECTURE.md (only if architectural context, business rules or the API reference are needed)

Do not read PROJECT.md or ARCHITECTURE.md unless the task requires them.

## Documentation Duties After Every Change

| When you… | Update |
|---|---|
| change anything | `CHANGELOG.md` (newest entry on top: files, summary, reason) and `TASKS.md` |
| make a choice with trade-offs | `DECISIONS.md` (decision, reason, impact, alternatives) |
| add, move or delete a source file | `INDEX.md` |
| change a business rule, endpoint, role, model or env variable | `ARCHITECTURE.md` (and `MEMORY.md` if it is a rule that must not be broken) |
| discover a pitfall | `MEMORY.md` → Gotchas |

## Safety

- Take a database backup before any migration that alters existing columns or data.
- Ask before changing data that real users depend on, and before anything irreversible.
- Never commit `backend/.env` or `backend/backups/`.
