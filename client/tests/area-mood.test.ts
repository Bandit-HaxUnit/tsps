import { strict as assert } from "node:assert";

import { areaMood, clearAreaMood, easeSceneTint, handleAreaMood, withAreaView } from "../game/AreaMood";
import { areaWeather } from "../game/plugins/realweather/AreaWeather";
import { skyColorTarget } from "../render/render/environment";
import { fogSettings, resolveFogRange } from "../render/RenderDistancePolicy";

const host = {
    osrsClient: { clientPlugins: { gpuSettings: () => undefined } },
    autoFogDepth: true, autoFogDepthFactor: 0.5, fogDepth: 0,
};
const view = { instanceActive: false, instanceTemplateChunks: null, instanceRegionX: 0, instanceRegionY: 0 } as any;
const range = (renderDistance: number) => resolveFogRange({ renderDistance, ...fogSettings(host), hd: false } as any);
const sky = () => [...skyColorTarget(view, host.osrsClient.clientPlugins as any, 3200, 3200)];
const plainSky = sky(), plainFog = range(40);

assert.equal(handleAreaMood({ channel: "voice", data: { stop: true } } as any), false, "other channels are left alone");
assert.equal(areaMood(), undefined);

// A place's own air: its sky and its fog, never further than what is drawn.
assert.equal(handleAreaMood({ channel: "mood", data: { sky: 0x336699, fog: [8, 30] } } as any), true);
assert.deepEqual(sky(), [0x33 / 255, 0x66 / 255, 0x99 / 255]);
assert.deepEqual(range(40), { fogEnd: 30, fogDepth: 8 });
assert.deepEqual(range(20), { fogEnd: 20, fogDepth: 8 });

// Nonsense changes nothing.
for (const data of [{}, { sky: "teal", fog: [1, 2] }, { sky: 1, fog: [1] }, { sky: 1, fog: [NaN, 4] }, { sky: 1, fog: [-1, 4] }]) handleAreaMood({ channel: "mood", data } as any);
assert.deepEqual(range(40), { fogEnd: 30, fogDepth: 8 });

// Leaving it brings back what was there.
handleAreaMood({ channel: "mood", data: { off: true } } as any);
assert.deepEqual(sky(), plainSky);
assert.deepEqual(range(40), plainFog);
handleAreaMood({ channel: "mood", data: { sky: 1, fog: [1, 2] } } as any);
clearAreaMood();
assert.equal(areaMood(), undefined);

// Its light: eased in, eased out, and nothing is left of it afterwards.
const tint = new Float32Array([-1, -1, -1, 0]), untouched = [...tint];
easeSceneTint(tint, 0.1);
assert.deepEqual([...tint], untouched, "a place without a mood is left alone");
handleAreaMood({ channel: "mood", data: { sky: 1, fog: [1, 2], tint: [-1, 10, 60] } } as any);
easeSceneTint(tint, 0.1);
assert.ok(tint[2] === 10 && tint[3] > 0 && tint[3] < 60, "it comes on slowly");
for (let k = 0; k < 200; k++) easeSceneTint(tint, 0.1);
assert.deepEqual([...tint], [-2, -1, 10, 60], "marked as an area's own light");
clearAreaMood();
for (let k = 0; k < 200; k++) easeSceneTint(tint, 0.1);
assert.deepEqual([...tint], untouched);
for (const bad of [[1, 2], [9, 1, 1], "dark", [0, 0, 200]]) {
    handleAreaMood({ channel: "mood", data: { sky: 1, fog: [1, 2], tint: bad } } as any);
    assert.equal(areaMood()?.tint, undefined);
}
clearAreaMood();

// How far it wants to be seen: never nearer than the player's own distance, never beyond what the game draws.
assert.equal(withAreaView(25), 25);
for (const [view, own, drawn] of [[70, 25, 70], [40, 60, 60], [500, 25, 90], ["far", 25, 25], [-5, 25, 25], [undefined, 25, 25]] as const) {
    handleAreaMood({ channel: "mood", data: { sky: 1, fog: [1, 80], view } } as any);
    assert.equal(withAreaView(own), drawn, `view ${view}`);
}
clearAreaMood();
assert.equal(withAreaView(25), 25);
console.log("area-mood: ok");

// A place may bring its own weather, from a short list; the sky and the clock stay as they are.
{
    clearAreaMood();
    assert.equal(areaWeather(), undefined);
    const mood = (weather: unknown) => { handleAreaMood({ channel: "mood", data: { sky: 1, fog: [1, 2], weather } } as any); return areaWeather(); };
    assert.equal(mood("Blizzard")?.previewWeather, "Blizzard");
    assert.equal(mood("Blizzard")?.lighting, false);
    assert.equal(mood("Blizzard"), mood("Blizzard"), "one object per kind, so that nothing is rebuilt every frame");
    for (const nonsense of ["Hurricane", 4, undefined]) assert.equal(mood(nonsense), undefined);
    clearAreaMood();
}
