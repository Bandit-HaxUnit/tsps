import type { Location } from "./model/Location";

interface PlanePolicy {
    supportsPlane(plane: number): boolean;
    canSeeAcrossPlanes(viewer: number, target: number): boolean;
    combatEnabled(): boolean;
}

/** A box of land whose floors see and shoot each other, whatever the world's own setting is. */
export interface CrossFloorZone { minX: number; minY: number; maxX: number; maxY: number }

/** Plane checks shared by entity synchronisation, interactions and combat. */
export class CrossFloor {
    private static policy?: PlanePolicy;
    private static readonly zones: CrossFloorZone[] = [];

    /** Returns what takes the zone away again. */
    static registerZone(zone: CrossFloorZone): () => void {
        CrossFloor.zones.push(zone);
        return () => { const at = CrossFloor.zones.indexOf(zone); if (at >= 0) CrossFloor.zones.splice(at, 1); };
    }

    /** Whether a tile lies in a zone where every floor sees, and is seen from, the others. */
    static inZone(at?: Location): boolean {
        if (!at || CrossFloor.zones.length === 0) return false;
        const x = at.getX(), y = at.getY();
        return CrossFloor.zones.some((zone) => x >= zone.minX && x <= zone.maxX && y >= zone.minY && y <= zone.maxY);
    }

    static registerPolicy(policy: PlanePolicy): void {
        CrossFloor.policy = policy;
    }

    static enabled(at?: Location): boolean {
        return CrossFloor.policy !== undefined || CrossFloor.inZone(at);
    }

    static combatEnabled(): boolean {
        return CrossFloor.policy?.combatEnabled() ?? false;
    }

    static includesOtherPlanes(plane: number, at?: Location): boolean {
        return CrossFloor.inZone(at) || (CrossFloor.policy?.supportsPlane(plane) ?? false);
    }

    static visibleOnPlane(viewer: number, target: number): boolean {
        return viewer === target || (CrossFloor.policy?.canSeeAcrossPlanes(viewer, target) ?? false);
    }

    static distance(a: Location, b: Location): number {
        return Math.max(Math.abs(a.getX() - b.getX()), Math.abs(a.getY() - b.getY()));
    }
    /** Projectile travel follows OSRS's horizontal Chebyshev tile distance on every floor. */
    static projectileDistance(a: Location, b: Location): number {
        return CrossFloor.distance(a, b);
    }
    static canCross(a: Location, b: Location): boolean {
        if (CrossFloor.inZone(a) && CrossFloor.inZone(b)) return true;
        return CrossFloor.combatEnabled() && CrossFloor.includesOtherPlanes(a.getZ()) && CrossFloor.includesOtherPlanes(b.getZ());
    }
    static visible(viewer: Location, target: Location, range: number): boolean {
        return (CrossFloor.visibleOnPlane(viewer.getZ(), target.getZ()) || (CrossFloor.inZone(viewer) && CrossFloor.inZone(target))) &&
            CrossFloor.distance(viewer, target) <= range;
    }

    static projectileVisible(viewer: Location, target: Location, range: number): boolean {
        return CrossFloor.visible(viewer, target, range);
    }
}
