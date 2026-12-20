# Engine request: object defs for the Testing Meadow (rehearsal / world)

**What:** `meadow_stone` (a mossy waymarker stone) has no entry in the shared `src/data/objects.ts`. The map uses `boulder` as a stand-in.
`warden_hut` is built as a `Building` (house), so no object is needed unless a hut prop is wanted.

**Smallest change:** add one def to `OBJECTS` in `src/data/objects.ts`, then swap `boulder` for it in `src/data/regions/rehearsal/map/meadow.ts` (the `m.obj(16, 19, ...)` line).

```ts
{ id: 'meadow_stone', name: 'Waymarker stone', examine: 'Mossy, leaning, and carved with a rough arrow that points at nothing in particular.', sprite: 'meadow_stone', blocks: true, actions: [] },
```
The sprite `meadow_stone` comes from the Art agent (`src/render/sprites/rehearsal.ts`).
