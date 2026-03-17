# Changelog

## Unreleased

### Added
- Native Google Gemini inference support via the `gemini` endpoint type and blueprint profile
- Gemini provider registration with model catalog and auth metadata
- Google API endpoint egress policy for sandboxed agents
- Gemini-specific model discovery and validation in onboarding flow
- Test script for Gemini inference routing (`scripts/test-inference-gemini.sh`)

### Changed
- Refactored provider creation to use provider-family metadata instead of hardcoded OpenAI assumptions
- Extended onboarding config model to support provider-specific metadata
- Blueprint orchestrator now respects `credential_env` from profile instead of hardcoding `OPENAI_API_KEY`
- Updated CLI to recognize `gemini` as a valid endpoint type
- Enhanced inference profile documentation with Gemini models and setup instructions

### Fixed
- Allow the local OpenClaw dashboard to connect when opened via either `http://localhost:18789` or `http://127.0.0.1:18789`, avoiding the `origin not allowed` gateway error during local NemoClaw runs
