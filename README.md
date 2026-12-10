# Eneil Pull Request AI Reviewer

> **Status:** 🚧 Under Active Development

An AI-powered code review assistant designed to analyze pull requests, flag potential bugs or security issues, and deliver actionable feedback—starting as a local CLI tool and evolving into a full-stack web service.

---

## 🛠 Tech Stack

* **Core & AI Logic:** Python
* **Backend API:** FastAPI
* **Frontend Dashboard:** React.js

---

## 🗺 Development Roadmap

- [ ] **Phase 1: MVP CLI**
  - Parse local Git diffs and pull request metadata
  - Integrate LLM prompts for automated code review feedback
  - Output structured terminal reports
- [ ] **Phase 2: Backend Server (FastAPI)**
  - Expose REST endpoints for PR analysis and review history
  - Add webhook support for automated PR triggers (e.g., GitHub)
  - Implement authentication and rate limiting
- [ ] **Phase 3: Web Dashboard (React.js)**
  - Build a UI to browse repositories, PRs, and inline AI review comments
  - Add customizable review rules, severity filters, and prompt settings

---