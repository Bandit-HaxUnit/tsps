import { strict as assert } from "node:assert";

import { areaMood, clearAreaMood, handleAreaMood } from "../game/AreaMood";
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
console.log("area-mood: ok");
