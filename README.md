# Eneil Pull Request AI Reviewer

> **Status:** 🚧 Under Active Development

An AI-powered code review assistant designed to analyze GitHub pull requests, flag potential bugs or security issues, and deliver actionable inline feedback—starting as a full-stack web service and expanding with a local CLI tool for pre-push reviews.

---

## 🛠 Tech Stack

* **Monorepo & Tooling:** Turborepo, uv
* **Backend & AI Engine:** Python, FastAPI
* **Frontend Dashboard:** React.js, TypeScript, Vite
* **CLI Tool (Planned):** Python

---

## 🗺 Development Roadmap

- [ ] **Phase 1: Core Web Service & GitHub Integration (MVP)**
  - Set up Turborepo monorepo (`apps/server` and `apps/web`)
  - Handle GitHub webhooks for automated PR triggers and diff parsing
  - Integrate LLM prompts to post structured inline PR review comments
  - Build a React dashboard to connect repositories, view review history, and configure custom review rules
- [ ] **Phase 2: Local Pre-Push CLI**
  - Build a Python CLI (`apps/cli`) for reviewing local staged/unstaged `git diff` changes before pushing
  - Connect the CLI to the FastAPI review engine for fast terminal feedback
  - Add CI/CD pipeline support for automated headless checks