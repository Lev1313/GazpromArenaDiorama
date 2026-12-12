# Model credits

Stage 7C.1 wheel derivatives: `golf6_red_v2_wheels.glb`, `lexus_rx_deep_blue_mica_wheels.glb` and `mercedes_gl_x166_obsidian_black_wheels.glb` are lossless topology partitions of the corresponding prepared assets below. Whole connected tire/rim/caliper components were assigned separate mesh nodes for animation; triangles, vertex attributes, embedded images and material definitions were preserved. Reproduce with `node tools/prepare-wheel-models.mjs`. Original assets remain intact. Author/source/license attribution below also applies to these derivatives.

All four car assets originate from downloaded Sketchfab source archives. Those ZIPs include `license.txt` files with the attribution below. The GLB conversions may not embed this metadata; keep this credits file with the project and make it discoverable from the public site.

## Volkswagen Golf 6
- Author: **bimboit34** — https://sketchfab.com/bimboit34
- Source: https://sketchfab.com/3d-models/volkswagen-golf-6-2b90c2664b9f447cb0be80c7f4bba26f
- License: **CC BY 4.0** — https://creativecommons.org/licenses/by/4.0/
- Prepared asset: `golf6_red_v2.glb` — recolored red with updated trim/wheels/glazing and removal of stray geometry.

## Lexus RX 2020 — Deep Blue Mica
- Author: **Nieve5677** — https://sketchfab.com/niev
- Source: https://sketchfab.com/3d-models/lexus-rx-2020-cf95f6cf76cf49d7bf660a4c96b05dbd
- License: **CC BY 4.0** — https://creativecommons.org/licenses/by/4.0/
- Prepared asset: `lexus_rx_deep_blue_mica.glb` — recolored, scale/axes normalized, and grouped by materials for the diorama. The site additionally adjusts named black trim materials.
- Production build: the wheel derivative is packed with Meshopt without simplification or texture edits. The source GLB remains in the repository.
- Note: the underlying 3D model depicts a 2020 RX; it is not an exact pre-facelift RX 200t.

## Mercedes-Benz GL 350 2012 — Obsidian Black
- Author: **Doz3** — https://sketchfab.com/Doz3
- Source: https://sketchfab.com/3d-models/mercedes-benz-gl-350-2012-f74b3803425248799902579e10027864
- License: **CC BY 4.0** — https://creativecommons.org/licenses/by/4.0/
- Prepared asset: `mercedes_gl_x166_obsidian_black.glb` — recolored black metallic and normalized to scale/ground for the diorama.

## License notes
## Mercedes-Benz GLA — X156, black
- Author: **ItsDiyor** — https://sketchfab.com/ItsDiyor
- Source: **Mercedes-Benz GLA-Class 2020** — https://sketchfab.com/3d-models/mercedes-benz-gla-class-2020-ab7b5df3ba634f38a14effde3d542466
- License: **CC BY 4.0** — https://creativecommons.org/licenses/by/4.0/
- Prepared asset: `mercedes_gla_x156_black_wheels.glb`. Visually identified as X156; the source title does not confirm H247 or a specific engine/trim.
- Changes: black body paint, four independent rolling wheel assemblies and steering-only calipers, compact indexed geometry, removal of four byte-identical UV channels, textures resized to at most 1024 px and embedded in GLB. All 176,140 source triangles retained. Other material roles preserved. Source ZIP and previous cars are unchanged.
- This work is based on “Mercedes-Benz GLA-Class 2020” by ItsDiyor, licensed under CC BY 4.0. No endorsement is implied.
- Reproduction: extract the original ZIP, run `powershell -ExecutionPolicy Bypass -File tools/prepare-gla-textures.ps1 -Source <extracted-directory>`, then `node tools/prepare-gla-model.mjs <extracted-directory>`. Texture preparation uses Windows System.Drawing; no runtime dependency. Original license: `mercedes_gla_x156_license.txt`.

## License notes
- License attribution obtained from the original `license.txt` included with each source ZIP (the Lexus and Mercedes ZIPs were verified on 2026-10-13).
- Preserve author links and license notices whenever redistributing or modifying the models.
- No affiliation with or endorsement by Volkswagen, Lexus or Mercedes-Benz is claimed.
