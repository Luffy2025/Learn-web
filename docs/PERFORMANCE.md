# Performance rules (Sunrise World)

Set by the product owner (December 2026), from how game studios and engines manage it: Unity, Unreal, Meta, Arm, PlayCanvas and Three.js (sources at the end). Every map has to feel smooth on real devices, not just average a good number.

## 1. Budgets: time per frame, on real devices

| | Computer | Phone and tablet |
|---|---|---|
| Frame time (the budget) | **16.6 ms** (60 fps) | **33.3 ms** (30 fps); 16.6 ms if possible |
| Worst 5% of frames | within the budget | within the budget |
| Hitches (one frame over 50 ms) | none while walking about | none while walking about |
| Draw calls a frame | **300 at most** (aim for 150) | **150 at most** (aim for 100) |
| Triangles drawn a frame | 1 million at most | 300,000 at most |
| Shadow-casting lights | the sun only | the sun only |

- **Measure frame time, not average fps.** A world that averages 60 fps but hitches for 100 ms every few seconds feels terrible. Judge by the worst frames.
- **Going over is only allowed while loading** (a fade, a loading screen), never while you're walking, looking round or building.
- **Test on the weakest device we support.** The phone is the budget that matters.

## 2. Measure before fixing

- Find the real cause first. Split the time into processor (JavaScript, preparing draws) and graphics card (drawing).
- Tools:
  - ⋮ → Show speed;
  - Three.js's `renderer.info` (draw calls, triangles);
  - the browser's Performance profiler;
  - a frame-time record while walking through the map at walking and running speed, each spike matched to what caused it.
- Fix the biggest measured cost first. Don't guess.
- The test browser draws in software (about 1 frame a second): it can count draw calls and triangles, but frame time must be measured on a real computer and phone.

## 3. No big jobs in one frame (time slicing)

- Loading a piece of land, redrawing grass and flowers, working out the water's depth, building meshes: **split across frames**, a few milliseconds each frame, so no single frame spikes.
- **Load what's nearest and in view first.**
- Work that doesn't need the screen (generating land, the island maker, the checks) goes in the background (a web worker) or happens before the world is shown.

## 4. Fewer draw calls

- **The same model many times: instancing** (one draw for all of them): trees, grass, flowers, rocks, fences.
- **Different shapes, the same material: merge them** into one draw (BatchedMesh, or joined geometry).
- **Share materials and textures** (texture atlases). Every new material is another draw.
- **Far away: simpler** (level of detail): picture trees, fewer grass tufts, no small things.
- **Out of view: not drawn** (frustum culling).

## 5. Every change keeps to the budget

- Adding a model, a kind of plant or an effect: count its draw calls and triangles, and check the budget still holds (the speed tests: steps67, steps74, steps76).
- Graphics settings (Picture quality Low, Medium, High) fit the budgets. Low is the phone budget. Lower quality means less distance, density and detail, never a cruder art style.

## Sources

- [Meta: Profiling & Optimizing on Mobile Devices](https://developers.meta.com/horizon/blog/tech-note-profiling-optimizing-on-mobile-devices/)
- [Unity: Optimize your mobile game performance](https://unity.com/blog/games/optimize-your-mobile-game-performance-expert-tips-on-graphics-and-assets)
- [Unreal: Optimization best practices for mobile](https://dev.epicgames.com/documentation/en-us/unreal-engine/optimization-and-development-best-practices-for-mobile-projects-in-unreal-engine)
- [PlayCanvas: Optimization guidelines](https://developer.playcanvas.com/user-manual/optimization/guidelines/)
- [Arm: Finding hidden performance problems](https://developer.arm.com/community/arm-community-blogs/b/mobile-graphics-and-gaming-blog/posts/finding-and-fixing-hidden-performance-problems-in-mobile-games-with-arm-performance-studio)
- [Codrops: Building efficient Three.js scenes](https://tympanus.net/codrops/2025/02/11/building-efficient-three-js-scenes-optimize-performance-while-maintaining-quality/)
- [Bugnet: Debugging streaming hitches in open-world games](https://bugnet.io/blog/how-to-debug-streaming-hitches-in-open-world-games)
