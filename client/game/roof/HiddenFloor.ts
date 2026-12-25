/**
 * An NPC on a floor above the player's (a server zone whose floors see each other sends those) isn't drawn while that
 * floor is hidden as a roof: it would stand in the air. Actors on the player's own floor are never above the limit.
 */
export function onHiddenFloor(
    npcs: { getLevel(id: number): number; getWorldViewId(id: number): number },
    id: number,
    roofPlaneLimit: () => number,
): boolean {
    const level = npcs.getLevel(id) | 0;
    return level > 0 && (npcs.getWorldViewId(id) | 0) < 0 && level > roofPlaneLimit();
}
