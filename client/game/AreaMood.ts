import { type PluginMessagePayload } from "../common/network/PluginMessage";

/**
 * The air of a place: its sky colour (0..1 each), where its fog starts and ends, in tiles from the camera's target, and how the
 * light falls: everything, the ground too, is drawn towards a saturation (0-7) and a lightness (0-127; -1 leaves one alone) by
 * `amount` of 128.
 */
export type AreaMood = {
    sky: readonly [number, number, number];
    fog: { mode: "custom"; start: number; end: number };
    tint?: readonly [saturation: number, lightness: number, amount: number];
    /** What falls there, by the name the weather plugin gives it (AreaWeather decides which are allowed). */
    weather?: string;
    /** How far, in tiles, it wants to be seen at the least: for a place with something enormous in the middle of it. */
    view?: number;
};

const CHANNEL = "mood", FURTHEST_VIEW = 90;
let current: AreaMood | undefined;

/** The mood the server asked for, or undefined where a place has none (the native black void, or whatever a plugin draws). */
export function areaMood(): AreaMood | undefined {
    return current;
}

/** The draw distance a frame starts from: the player's own, or what the place they are in asks for if that is further. Device caps come after. */
export const withAreaView = (distance: number): number => Math.max(distance, current?.view ?? 0);

export function clearAreaMood(): void {
    current = undefined;
}

/**
 * The "mood" plugin channel: { sky: 0xRRGGBB, fog: [start, end], tint?: [saturation, lightness, amount], weather?: name,
 * view?: tiles } while the player is somewhere with a sky of its own, and { off: true } when they leave. Returns whether the message was for us.
 */
export function handleAreaMood({ channel, data }: PluginMessagePayload): boolean {
    if (channel !== CHANNEL) return false;
    if (data.off === true) clearAreaMood();
    const { sky, fog, tint, weather, view } = data as { sky?: unknown; fog?: unknown; tint?: unknown; weather?: unknown; view?: unknown };
    if (!Number.isInteger(sky) || !Array.isArray(fog) || fog.length !== 2 || !fog.every((v) => Number.isFinite(v) && v >= 0)) return true;
    const rgb = sky as number;
    current = {
        sky: [((rgb >> 16) & 255) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255],
        fog: { mode: "custom", start: fog[0], end: fog[1] },
        tint: isTint(tint) ? tint : undefined,
        weather: typeof weather === "string" ? weather : undefined,
        view: Number.isInteger(view) && (view as number) > 0 ? Math.min(FURTHEST_VIEW, view as number) : undefined,
    };
    return true;
}

const TINT_LIMITS = [7, 127, 127];
function isTint(tint: unknown): tint is [number, number, number] {
    return Array.isArray(tint) && tint.length === 3 && tint.every((v, i) => Number.isInteger(v) && v >= -1 && v <= TINT_LIMITS[i]);
}

/** The hue of an area's light in the scene's colour override: no hue, and the ground is lit too (decodeVertex in the shaders). */
const AREA_LIGHT = -2;
/** Moves the scene's colour override (hue, saturation, lightness, amount) a frame's `blend` towards what the mood asks for. */
export function easeSceneTint(override: Float32Array | number[], blend: number): void {
    const target = current?.tint;
    if (!target && override[0] !== AREA_LIGHT) return;
    if (target) {
        // From one light to another it glides; one that starts from nothing takes its colour at once.
        const fresh = override[0] !== AREA_LIGHT;
        if (fresh) override[3] = 0;
        override[0] = AREA_LIGHT;
        for (const i of [0, 1]) override[i + 1] = fresh || target[i] < 0 || override[i + 1] < 0 ? target[i] : approach(override[i + 1], target[i], blend);
    }
    override[3] = approach(override[3], target?.[2] ?? 0, blend);
    if (!target && override[3] <= 0) override.fill(-1, 0, 3);
}
const approach = (from: number, to: number, blend: number) => (Math.abs(to - from) < 0.5 ? to : from + (to - from) * blend);
