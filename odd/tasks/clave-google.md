# Claves de IA: Google (y WaveSpeed)

Goal: a member pastes their own provider key in Configuración › Claves de IA, and the images and
videos they make with that provider's models are made with, and charged to, that key.

Authorized scope: settings section, per-member encrypted key storage, routing inside `tregCall`.
Not in scope: the credit check (another branch owns it), push, deploy, any real provider call.

## Decisions
- One store for all providers: `member_provider_keys` (member + provider), AES-256-GCM, member and
  provider in the AAD. Master secret from `PARALLAX_SECRETS_KEY` or `<data dir>/secrets.key` (0600).
- Routing is inside `tregCall` / `tregTask`: callers are unchanged. No key means the gateway, as before.
  A member with a key never silently falls back to the gateway.
- Veo 3.1 preview models were shut down in the Gemini API on 2026-10-22; Google names
  `gemini-omni-1.2-flash` as the replacement. The three Veo entries therefore run on Omni with a
  member's own Google key (single constant `OMNI` in `src/server/google/api.ts`).
- Google TTS and Lyria stay on the gateway: the TTS request shape changed (`speech_metadata`) and no
  doc confirmed Lyria's method, so routing them would be a guess.

- WaveSpeed: submit POST /api/v3/{model}, poll GET /api/v3/predictions/{id}/result, files uploaded with
  its ticket + PUT flow (no key to the storage host), results downloaded without the key, https only.
  The docs show no cost field, so jobs.provider_cost_micro stays empty for these jobs.
- Models with `requires: "wavespeed"` are refused (403 provider_key_required) for members without the
  key, and show as offline with a pointer to settings in the public API and MCP.

## Tasks
- [x] T1 Encrypted per-member key store, settings routes, «Claves de IA» section
- [x] T2 Google routing: images (generateContent), video (Omni, uri delivery, file poll, header download)
- [x] T3 Tests against a fake Google and a fake gateway: `tests/google_key.py`
- [x] T4 WaveSpeed: three models (Seedream 5.5, MiniMax H3, Wan 3.0), one id each, run only on the member's own key
- [x] T5 Tests: `tests/wavespeed_key.py` (shop sequence over /api/v1, restart safety, errors, key never to the file host)

## Checks
- `npm run typecheck`, `npm run lint`, `npm run build`
- `python3 tests/run.py tests/google_key.py`

## Evidence
- RED: first run before any code: 404 on the key routes, missing table.
- GREEN: `66/66 checks passed` (Google), `63/63 checks passed` (WaveSpeed; written after the code, so no RED run).
- Regression: account 91/91, developer 94/94, core_e2e 49/49, library 96/96. core_recovery 9/10, apps 60/62,
  cinema 94/95, ads 68/69 fail identically on 627634a (English-vs-Spanish text and one search filter): not ours.
- Settings screenshots were taken at 390 and 1440 px. The app has no light theme, so only dark was captured.

## Round 3: Omni model, pickers, MiniMax shape, security review fixes

- Done: Gemini Omni Flash published under its own id (`google-omni-flash`), only for members with a Google key; Veo 3.1 answers as retired (409, nothing sent) for them and is unchanged for everyone else.
- Done: pickers show models that need a missing key as unavailable with a link to Configuración › Claves de IA.
- Done: MiniMax H3 with a first frame keeps that frame's shape; stated in the model text (the app ships no server-side image library, so no padding).
- Done (security review): per-member daily limit on own-key jobs (rolling 24 h, defaults 30 images / 6 videos per provider, 0 to 500, browser session only), checked inside the job-creation transaction; own-key jobs excluded from the shared spend cap; every provider error text scrubbed; no retry when it is unknown whether the provider ran; 18 MB inline-image cap; missing or damaged `secrets.key` no longer invents a new one on read; result downloads and uploads connect only to addresses that passed the check (checked at connect time); more blocked ranges; the test base-URL override needs a harness marker in production builds.
- Removed later (owner's decision): there is no daily limit of images or videos on a member's own key. Usage of the last 24 hours is still shown. The `daily_images` / `daily_videos` columns stay, unused.
- Evidence: `tests/google_key.py` 103/103, `tests/wavespeed_key.py` 64/64, account 91/91, developer 94/94, core_e2e 49/49, library 96/96.
