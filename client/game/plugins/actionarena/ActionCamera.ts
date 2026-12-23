import { DEFAULT_NEAR_CLIP } from "../../Camera";
import { canCrossTiles } from "../../movement/ContinuousMovement";
import type { CameraFollowContext } from "../ClientPluginManager";

const UNITS = 1024 / Math.PI;
/** How far the view turns per pixel of mouse movement, in 2048 a turn. */
const SENSITIVITY = 0.62;
const PITCH = { min: -70, max: 420, start: 125 };
const DISTANCE = { min: 3.5, max: 10, start: 6.5 };
/** What the camera looks at: above the player's head, so that they never stand in front of the crosshair (tiles). */
export const LOOK_HEIGHT = 2.05;
/** The camera stays this far above the floor. */
const CLEARANCE = 0.3;
/** With something in between, nothing is drawn nearer than this far behind the player. */
const BEHIND = 0.5;

/** The camera behind the player: the mouse turns it, the wheel sets its distance. It looks through walls that come in between. */
export class ActionCamera {
    yaw = 0;
    pitch = PITCH.start;
    private distance = DISTANCE.start;
    private shown = DISTANCE.start;
    /** How far what comes in between is cut away: 0 not at all, 1 up to the player. */
    private cut = 0;
    private focus?: { x: number; y: number; z: number };
    private at = 0;
    private shaking = 0;

    begin(yaw: number): void {
        this.yaw = yaw; this.pitch = PITCH.start; this.focus = undefined; this.shown = this.distance; this.cut = 0;
    }
    turn(dx: number, dy: number): void {
        // A browser now and then reports one huge jump just after the pointer is locked.
        if (Math.abs(dx) > 400 || Math.abs(dy) > 400) return;
        this.rotate(dx * SENSITIVITY, dy * SENSITIVITY);
    }
    rotate(yaw: number, pitch: number): void {
        this.yaw = (this.yaw + yaw + 2048) % 2048;
        this.pitch = Math.min(PITCH.max, Math.max(PITCH.min, this.pitch + pitch));
    }
    zoom(wheel: number): void {
        this.distance = Math.min(DISTANCE.max, Math.max(DISTANCE.min, this.distance * Math.exp(wheel * 0.0012)));
    }
    /** Turns towards a point (locked on), quickly but not at once. The mouse still tilts it. */
    face(dx: number, dy: number, dt: number): void {
        const to = (Math.atan2(dx, dy) * UNITS + 2048) % 2048, turn = (to - this.yaw + 3072) % 2048 - 1024;
        this.yaw = (this.yaw + turn * (1 - Math.exp(-dt * 11)) + 2048) % 2048;
    }
    /** A knock, in tiles, that dies away quickly. */
    shake(amount: number): void { this.shaking = Math.min(0.25, Math.max(this.shaking, amount)); }
    /** A held direction (right, forward) as a direction in the world (east, north). */
    toWorld(right: number, forward: number): [number, number] {
        const a = this.yaw / UNITS, sin = Math.sin(a), cos = Math.cos(a);
        return [right * cos + forward * sin, forward * cos - right * sin];
    }

    follow({ camera, playerX, playerY, playerZ, plane = 0, groundHeightAt, collisionFlagAt }: CameraFollowContext): void {
        const now = performance.now(), dt = Math.min(0.1, (now - this.at) / 1000);
        this.at = now;
        const a = this.yaw / UNITS, p = this.pitch / UNITS;
        const forward = { x: Math.cos(p) * Math.sin(a), y: Math.sin(p), z: Math.cos(p) * Math.cos(a) };
        if (playerY !== undefined) {
            const to = { x: playerX, y: playerY - LOOK_HEIGHT, z: playerZ };
            // A short trail behind the player gives starts, stops and rolls their weight.
            if (!this.focus || Math.hypot(to.x - this.focus.x, to.z - this.focus.z) > 4) this.focus = to;
            const near = 1 - Math.exp(-dt * 16), climb = 1 - Math.exp(-dt * 9);
            this.focus.x += (to.x - this.focus.x) * near;
            this.focus.z += (to.z - this.focus.z) * near;
            this.focus.y += (to.y - this.focus.y) * climb;
        }
        if (this.focus) {
            const f = this.focus;
            // Looking up, the camera comes closer instead of going into the floor.
            const wanted = forward.y < 0 ? Math.min(this.distance, (LOOK_HEIGHT - CLEARANCE) / -forward.y) : this.distance;
            this.shown += (wanted - this.shown) * (1 - Math.exp(-dt * 12));
            // What can't be walked through is in the way: walls, scenery and the gates between two tiles.
            const flagAt = (level: number, x: number, y: number) => collisionFlagAt?.(level, x, y) ?? 0;
            let between = false, tileX = Math.floor(f.x), tileZ = Math.floor(f.z);
            for (let d = 0.2; d <= this.shown && !between; d += 0.2) {
                const x = f.x - forward.x * d, y = f.y - forward.y * d, z = f.z - forward.z * d, ground = groundHeightAt?.(x, z);
                const nextX = Math.floor(x), nextZ = Math.floor(z);
                between = ((nextX !== tileX || nextZ !== tileZ) && !canCrossTiles(flagAt, plane, tileX, tileZ, nextX, nextZ)) || (ground !== undefined && y > ground - CLEARANCE / 2);
                tileX = nextX; tileZ = nextZ;
            }
            this.cut += ((between ? 1 : 0) - this.cut) * (1 - Math.exp(-dt * (between ? 30 : 12)));
            camera.nearClip = Math.max(DEFAULT_NEAR_CLIP, (this.shown - BEHIND) * this.cut);
            this.shaking *= Math.exp(-dt * 9);
            const sway = this.shaking * Math.sin(now * 0.075), bob = this.shaking * Math.cos(now * 0.061);
            camera.snapToPosition(f.x - forward.x * this.shown + Math.cos(a) * sway, f.y - forward.y * this.shown + bob, f.z - forward.z * this.shown - Math.sin(a) * sway);
            camera.setFocalPoint(f.x, f.y, f.z);
        }
        camera.snapToYaw(this.yaw);
        camera.setViewPitchOverride(this.pitch);
    }
}
