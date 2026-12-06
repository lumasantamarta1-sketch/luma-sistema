<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Skills de video y diseño instaladas en este repositorio

- `.claude/skills/` trae skills de terceros revisadas: el Video Toolkit de Digital Samba (MIT), skills de diseño y desarrollo de Anthropic (Apache 2.0) y las de VideoDB (MIT). Los comandos de VideoDB están en `.claude/commands/videodb/`.
- Las skills del Video Toolkit llaman a scripts como `tools/voiceover.py` o `lib/components`: esas rutas son relativas a `herramientas/video-toolkit/`. Ejecútalas desde esa carpeta (`cd herramientas/video-toolkit && uv sync && uv run tools/...`).
- Claves que necesitan algunas skills (nunca se guardan en el repositorio): `ELEVENLABS_API_KEY` para voz en off, `VIDEO_DB_API_KEY` para VideoDB y las de GPU en la nube (RunPod/Modal) para LTX-2, ACE-Step y Qwen. Van en `herramientas/video-toolkit/.env`, que está ignorado por git.
- Los videos de Lumi y el comercial de ADVANCE están en `videos-lumi/` (Remotion).
