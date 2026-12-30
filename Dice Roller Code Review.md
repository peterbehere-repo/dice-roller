# Dice Roller — code review (2026-12-30)

Scope: `staging/index.html` (v1.2.27, 1928 lines, the dev site and source of truth) and `index.html` (v1.2.21, prod). Line numbers refer to staging unless noted.

## Bugs

### 1. Roll timeouts are 1000× too long (seconds vs milliseconds) — High
`simTime` advances by `1/60` per physics step (seconds), but the settle logic compares it against millisecond constants:

- `staging/index.html:1849` — `(age > 4000 && d.restFrames >= 2) || age > 5500`
- `staging/index.html:1861` — `if (d.nudges < 3 && age < 4200)`
- `staging/index.html:1876` — `if (rolling && (simTime - rollStart > 7000 || ...))`

Same lines exist in prod (`index.html:1582`, `1596`, `1609`). None of these conditions can ever be true: 4000 s, 4200 s, 5500 s and 7000 s.

Consequences:
- The 7 s hard cap never fires. If any die keeps jittering (speed or spin above 0.35) the roll never finishes: `rolling` stays true, the ROLL button stays "ROLLING…" and `roll()` ignores every click. Only a reload recovers.
- The 4 s "quiet for 2 frames" shortcut and the 5.5 s "settle anyway" path are dead; the only exits are `restFrames >= 6`, a sleeping body, or `activeDice.every(done)`.
- The "out of patience → snapFlat" path is driven purely by `nudges >= 3`, not by time.

Fix: use seconds — `age > 4`, `age > 5.5`, `age < 4.2`, `simTime - rollStart > 7`.

### 2. Zooming out past ~55 fogs the whole table to background — High (staging only)
`staging/index.html:1052` — `scene.fog = new THREE.Fog(0x0d1117, 30, 60)` unchanged while `controls.maxDistance` went 30 → 90 in v1.2.27 (`staging/index.html:1060`).

Verified with a headless render: camera at distance 40 the far half of the felt is already dimming; at 60 and 88 the canvas is uniformly the background colour (table completely invisible). Prod (v1.2.21, maxDistance 30) is unaffected. The new mobile default (1.5 × 18.5 = 27.8) also already sits inside the fog ramp on the far wall.

Fix options: cap `maxDistance` at ~55; or make fog `far` track camera distance (e.g. `fog.far = dist + 20`, `fog.near = dist - 5`) in the frame loop; or drop the fog and rely on the background colour.

### 3. Shared cached geometry / atlas is disposed on every roll — Medium
In `roll()` the old dice are torn down with
`d.mesh.traverse(o => { o.geometry?.dispose?.(); o.material?.dispose?.(); if (o.material?.map) o.material.map.dispose(); })`.

`o.geometry` and `o.material.map` are `info.geo` and `info.tex` from `getType()`'s `typeCache` — shared by every die of that type and reused next roll. three r160 recovers (it re-uploads), so nothing is visibly broken, but every roll frees and re-uploads the atlas and VBOs N times (once per die, since each die's traverse hits the same shared objects). Only the per-die decal planes/materials are genuinely per-die and safe to dispose.

### 4. Floater textures are never disposed — Medium (leak)
`animate()` (`:1897`) and `roll()` (`:1451`) remove floater sprites but never call `sprite.material.map.dispose()` / `material.dispose()`. Each roll creates up to N canvas textures (256×256) that stay in the WebGL texture cache.

### 5. Changing Edges for dice already on the table leaves the old atlas — Low
`edges.oninput` (`:1401`) sets `d.info = info` and `d.mesh.geometry = info.geo` but not `d.mesh.material.map = info.tex`. The glyph fits differ per edge mode (see 6), so the texture no longer matches the geometry's layout.

### 6. `poly2` uses the chamfer inset even in "None" edge mode — Low
`chamferGeometry` computes `poly2` from `inset2` (inset by `CHAMFER`) unconditionally (`:517`), though for `CH === 0` the visible face is the full polygon (`inset3` uses the original verts). In "None" mode glyph fitting is therefore assumed on a smaller face than reality — numbers come out ~6% smaller than they could be.

### 7. Weight slider handler calls `saveHistory()` — Low
`:1399` — `weight.oninput` calls `saveHistory()`, which persists roll history, not the weight. No slider value is persisted at all, so every reload resets Weight/Gravity/Momentum/Size/Edges to defaults while the panel still shows the last value before reload.

### 8. Gravity boost force is added after `world.step()` — Low (fragile)
`physStep()` adds `g.y * m * gBoost` to `body.force` after stepping; it only takes effect because cannon-es clears forces at the end of the next step. If a future change lets `world.step(1/60, 1/60, 4)` run zero substeps in a call, the force is added twice. Cleaner: apply before `world.step()`, or via `world.addEventListener('preStep')`. (Adding it to sleeping bodies is harmless — they don't integrate.)

## Dead code / duplication

| Where | What |
|---|---|
| `:205` | `const TYPES = {...}` — never referenced (die list is hard-coded at `:1389`) |
| `:392` | `buildFaceGeometry()` — unused; and its `const up` (`:395`), `values`/`cols` args are unused |
| `:442` | `outwardFaces` — `const up` unused |
| `:1275`, `:1473` | `settleFrames` assigned but never read |
| `:1165` | `applyWeightTuning` returns `drag`, never used |
| `:281–285` | `fitGlyphInCell`: `uw`, `uy` computed, never used |
| `:1016`, `:1019` | d4 decal block: `const k` and `const up` unused |
| `:477` | `... * (v1 - v0) * 0 + ...` leftover term in `uvOf` |
| `:454` | orphan comment "// stay untouched. Normals are explicit..." |
| `:126` | mobile `#panel.collapsed` rule dead — mobile never toggles the class |
| `:1338` / `:1379` | identical `pointerup/pointercancel` listeners on `$panel` registered twice |
| `:1004` | `makeDieMesh(sides, info, mul)` — `sides` unused |
| `:1372` | `document.getElementById('tabRoll')` — fine, but `#roll` also reachable as `$roll`; mixing `$x` and `getElementById` styles |

Also: `readDie`, `flatDot`, `snapFlat` and `getGeomCheck` each repeat the same "best face-up dot" loop (four copies). One helper `faceUp(d) -> {idx, dot}` would remove all four copies and the three separate `CANNON.Vec3` allocations per call.

## Refactoring suggestions

1. **One source for prod + staging.** The two files are ~1900 lines duplicated with only a title, a version string and `../vendor` differing. The staging/promote workflow already produced one bug (staging shipped without `vendor/`). A 20-line `promote.mjs` that copies staging → root and rewrites the two version strings would remove the drift.
2. **Group the 19 `window.*` test hooks** (`getHistory`, `getGeomCheck`, `satOverlap`, `setSimSpeed`, `stepOnce`, `world`, `CANNON`, …) into one `window.__test = {...}` and gate it behind `location.search.includes('debug')`. They are all live in prod today.
3. **`satOverlap`'s `edges()` builds axes from every vertex pair**, not hull edges — O(V²) axes crossed pairwise. Measured 9 ms for 10×d12 (fine), but it is why a d100 pair would be unusable. Use the edge list from `info.faces`.
4. **`typeCache` is unbounded** — keyed by `sides_edgeMode_sizeMul`; the Size slider steps 0.25 so up to 13 sizes × 3 edge modes × 7 types ≈ 270 builds, each keeping an atlas canvas + geometry. Add a small LRU or drop entries on rebuild.
5. **Move the ~25 scratch scripts** (`d20cap*.mjs`, `shoot*.mjs`, `fairness*.mjs`, …) into `tools/` and un-ignore them, add a README (dev server, browser path, deploy steps). `screenshots/` is 9.4 MB of untracked PNGs in the repo root — ignore it or move it out.
6. **Uncommitted WIP in staging**: the glyph-fit feature (`fitGlyphInCell`, `fitLayouts`, `poly2`, `layouts`), the `typeCache` addition to `__dbg` and `out.layouts` are not committed. Root is at v1.2.21, staging v1.2.27.

## Verified clean

- No console errors or page errors on load or roll (headless Chrome 161 / swiftshader).
- Rolls complete and read correctly for d4, d12 (None/Chamfer/Round) and d100.
- `separateDice()` timing on 10×d12: ~9 ms.
- Shadow frustum does take effect: three r160 calls `shadow.camera.updateProjectionMatrix()` when the map is first created, which happens after the ±22 frustum is set — so no missing-shadow bug despite the missing explicit call.
- Slide-and-drag panel logic, history overlay relocation, and result pop animation read correctly.
