# corp-teamwork

An open-source (MIT), token-efficient 5-role multi-agent teamwork protocol plugin for Antigravity (`agy`).

## Roles

1. **Lead / Orchestrator**: Answers pure Q&A directly, performs targeted read-only triage (`rg -n`/line ranges), delegates to workers (`model: inherit`), and reports final results to the user.
2. **Architect & Researcher**: Designs system architecture, investigates complex bugs, and writes blueprints.
3. **Builder**: Implements clean, modular code changes according to the brief.
4. **Guardian**: Verifies builds/tests, reviews code quality, checks security, and runs the UI/Unslop gate.
5. **Executive Assistant**: Tool-heavy lightweight ops worker (`model: inherit`) for status/git/log checks, fast repo triage, docs/release notes/lightweight config edits (1–2 files), and `MEMORY.md` pruning.

## Installation

```bash
git clone https://github.com/<your-org>/corp-teamwork.git
agy plugin install ./corp-teamwork
agy plugin enable corp-teamwork
```

> Note: `<your-org>` is an intentional placeholder for forks/self-hosted clones (replace with `Faris072` for upstream).

## License

[MIT](./LICENSE)
