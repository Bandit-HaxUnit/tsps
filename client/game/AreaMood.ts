import { type PluginMessagePayload } from "../common/network/PluginMessage";

/** The air of a place: its sky colour (0..1 each) and where its fog starts and ends, in tiles from the camera's target. */
export type AreaMood = { sky: readonly [number, number, number]; fog: { mode: "custom"; start: number; end: number } };

const CHANNEL = "mood";
let current: AreaMood | undefined;

/** The mood the server asked for, or undefined where a place has none (the native black void, or whatever a plugin draws). */
export function areaMood(): AreaMood | undefined {
    return current;
}

export function clearAreaMood(): void {
    current = undefined;
}

/**
 * The "mood" plugin channel: { sky: 0xRRGGBB, fog: [start, end] } while the player is somewhere with a sky of its own, and
 * { off: true } when they leave. Returns whether the message was for us.
 */
export function handleAreaMood({ channel, data }: PluginMessagePayload): boolean {
    if (channel !== CHANNEL) return false;
    if (data.off === true) clearAreaMood();
    const { sky, fog } = data as { sky?: unknown; fog?: unknown };
    if (!Number.isInteger(sky) || !Array.isArray(fog) || fog.length !== 2 || !fog.every((v) => Number.isFinite(v) && v >= 0)) return true;
    const rgb = sky as number;
    current = {
        sky: [((rgb >> 16) & 255) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255],
        fog: { mode: "custom", start: fog[0], end: fog[1] },
    };
    return true;
}
