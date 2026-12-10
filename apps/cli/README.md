# Pull Request AI Reviewer CLI

Python CLI workspace app for the Pull Request AI Reviewer monorepo.

## Requirements

- Python 3.12 or newer
- [uv](https://docs.astral.sh/uv/)
- pnpm (to run through the monorepo)

## Setup

From the repository root, install Python dependencies and create the local environment:

```sh
cd apps/cli
uv sync --group dev
```

Run the CLI with `uv run pr-review --help`. From the repository root, use `pnpm --filter @repo/cli dev`.

## Checks

```sh
uv run --group dev ruff check .
uv run --group dev mypy src
uv run --group dev pytest
```
