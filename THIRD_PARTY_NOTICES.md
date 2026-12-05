# Third-party notices

The retained legacy Wenlu test implementation uses the following packages from https://github.com/vercel/ai:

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

The compatible model adapter does not provide a free model service. The deployment
operator must configure and pay for an authorized provider and comply with that
provider's privacy and usage terms. Likewise, Tavily search is an optional external
service, not an included free market database or an open-source data license.
