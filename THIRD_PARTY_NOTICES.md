# Third-party notices for the Agent Lab

This feature uses the following packages from https://github.com/vercel/ai:

| Package | Installed version for this delivery | License | Purpose |
|---|---|---|---|
| ai | 6.0.340 | Apache-2.0 | Bounded tool-call loops and structured output |
| @ai-sdk/openai-compatible | 2.0.96 | Apache-2.0 | Configurable compatible model endpoint adapter |

Copyright 2023 Vercel, Inc.

Package license notices are retained in `licenses/ai-LICENSE.txt` and
`licenses/ai-sdk-openai-compatible-LICENSE.txt`; the Apache 2.0 license text is in
`licenses/Apache-2.0.txt`. Installed transitive packages retain their own notices.
Refer to package-lock.json for exact dependency resolutions.

This project is not affiliated with Sierra and does not embed Sierra proprietary
source code. LangGraph is not installed or used by this implementation.

## Demand Lab（需求采集 → 评分 → 项目方案）

### Agent-Reach

Vendored under `third_party/Agent-Reach/` (upstream:
https://github.com/Panniantong/Agent-Reach, retained `LICENSE` file):

| Item | Value |
|---|---|
| Component | `agent-reach` CLI v1.6.2 (Python ≥3.10) |
| License | MIT — Copyright (c) 2025 Agent Eyes |
| Purpose | Spawned as a subprocess to search/read public channels (web, GitHub, V2EX, Bilibili, YouTube) and emit JSON envelopes parsed by `src/lib/demands/collector.ts` |

The CLI is invoked read-only with fixed argument vectors built in
`CHANNEL_ACTIONS`; no model output is interpolated into shell commands (spawn
without a shell). Local Python dependencies for running the vendored CLI are
not committed (create a virtualenv and `pip install third_party/Agent-Reach`).
Upstream channel availability, rate limits and login requirements are governed
by Agent-Reach's own README and SECURITY notes.

### Agent Researcher (asloth)

Upstream reference: https://github.com/asloth/agent-researcher.

**That repository currently commits no license file** ("No license file is
committed yet"), so all rights are reserved by its author. This project does
**not** copy its source code. The Agent Researcher pipeline implemented in
`src/lib/research/researcher.ts` (planner → parallel workers → synthesizer)
follows the publicly described architecture as an independent implementation
and is released under this repository's own terms. A source-only snapshot may
be kept locally under `third_party/agent-researcher/` for reference; that
directory is git-ignored and must not be redistributed.

The compatible model adapter does not provide a free model service. The deployment
operator must configure and pay for an authorized provider and comply with that
provider's privacy and usage terms. Likewise, Tavily search is an optional external
service, not an included free market database or an open-source data license.
