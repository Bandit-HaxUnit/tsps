import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { FIGHTS } from "../../../../server/plugins/minigames/actionarena/Foes.ActionArena.js";
import { SPIN_COST } from "../../../../server/plugins/minigames/actionarena/Motion.ActionArena.js";
import type { ActionArena, Kit } from "./ActionArena";
import { toScreen } from "./ActionFoes";

const TEXT: CSSProperties = { color: "#ffe9a8", font: "600 14px system-ui, sans-serif", textShadow: "0 1px 2px #000, 0 0 6px #000" };
const BOX: CSSProperties = { background: "#1b1508e0", border: "2px solid #8a7440", borderRadius: 4 };
const TRACK: CSSProperties = { background: "#0009", border: "2px solid #1b1508", borderRadius: 3, overflow: "hidden" };
const FILL: CSSProperties = { width: "100%", height: "100%", transformOrigin: "left" };
/** What slot 1 does with the sword, the bow and the staff. */
const SPECIALS = [{ item: 4587, name: "Spin attack" }, { item: 892, name: "Piercing shot" }, { item: 565, name: "Blood spell" }];
/** Shark, water, fire and law runes, as pictures for the slots that never change. */
const SLOTS = [{ key: "2", item: 385, name: "Food" }, { key: "3", item: 555, name: "Ice blast" }, { key: "4", item: 554, name: "Fire area" }, { key: "5", item: 563, name: "Blink" }];
const WEAPON_KEYS = ["Q", "E", "R"], STYLES = ["Sword", "Bow", "Staff"];
const KEYS: [string, string][] = [["Q, E, R", "sword, bow, staff"], ["Left mouse", "swing or cast; hold and let go to shoot"], ["1", "spin, piercing shot or blood spell"], ["2", "eat"], ["3", "ice blast, freezes a group"], ["4", "fire area, where you look"],
    ["5", "blink the way you move"], ["Space", "roll through attacks"], ["Shift", "sprint"], ["Middle mouse", "lock on, flick for the next"], ["C", "cursor and this menu"], ["Enter", "chat"]];

/** Item pictures as the inventory shows them, once the cache has them. */
function useItemPictures(arena: ActionArena, wanted: boolean, items: string): Record<number, string> {
    const [pictures, set] = useState<Record<number, string>>({});
    useEffect(() => {
        if (!wanted) return;
        let stopped = false;
        void (async () => {
            const { objTypeLoader, modelLoader, textureLoader, cacheSystem, js5 } = arena.game;
            const { ItemIconRenderer } = await import("../../../ui/item/ItemIconRenderer");
            const renderer = new ItemIconRenderer(objTypeLoader, modelLoader, textureLoader, cacheSystem), found: Record<number, string> = {};
            for (const item of items.split(",").map(Number)) {
                // Arrows as a full stack: a single one is hardly visible.
                const shown = objTypeLoader.load(item)?.countObj?.filter((id: number) => id > 0).at(-1) ?? item;
                let icon = renderer.renderToCanvas(shown);
                if (!icon && js5) { await js5.settled(); icon = renderer.renderToCanvas(shown); }
                if (icon) found[item] = icon.toDataURL("image/png");
            }
            if (!stopped) set(found);
        })().catch((error) => console.warn("[action arena] no item pictures", error));
        return () => { stopped = true; };
    }, [arena, wanted, items]);
    return pictures;
}

/** Circles and lanes on the ground where a heavy blow is about to land, and the dot on the enemy locked on. */
function drawGround(arena: ActionArena, canvas: HTMLCanvasElement): void {
    const width = canvas.clientWidth, height = canvas.clientHeight, g = canvas.getContext("2d")!;
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    g.clearRect(0, 0, width, height);
    const ground = arena.groundHeightAt, target = arena.target();
    if (!ground) return;
    const spot = (x: number, y: number) => toScreen(arena.game, x / 128, ground(x / 128, y / 128) ?? 0, y / 128);
    const shape = (points: [number, number][]) => {
        const on = points.map(([x, y]) => spot(x, y));
        if (on.some((p) => !p)) return false;
        g.beginPath(); on.forEach((p, i) => i ? g.lineTo(p!.x, p!.y) : g.moveTo(p!.x, p!.y)); g.closePath();
        return true;
    };
    for (const w of arena.foes.warnings()) {
        const outline = (r: number): [number, number][] => {
            if (!w.lane) return Array.from({ length: 36 }, (_, i) => [w.x + Math.cos(i * Math.PI / 18) * r, w.y + Math.sin(i * Math.PI / 18) * r]);
            const a = w.lane.face * Math.PI / 1024, fx = -Math.sin(a), fy = -Math.cos(a), l = w.lane.length * (r / w.r);
            return [[w.x - fy * w.r, w.y + fx * w.r], [w.x + fx * l - fy * w.r, w.y + fy * l + fx * w.r], [w.x + fx * l + fy * w.r, w.y + fy * l - fx * w.r], [w.x + fy * w.r, w.y - fx * w.r]];
        };
        // The player's own fire is orange and ice blue all over, an enemy's blow red and filling up.
        if (w.mine) { if (shape(outline(w.r))) { const colour = w.mine === "ice" ? "150,220,255" : "255,170,50"; g.fillStyle = `rgba(${colour},.13)`; g.fill(); g.strokeStyle = `rgba(${colour},.8)`; g.lineWidth = 2; g.stroke(); } continue; }
        if (shape(outline(w.r))) { g.fillStyle = "rgba(200,40,20,.14)"; g.fill(); g.strokeStyle = "rgba(255,90,50,.75)"; g.lineWidth = 2; g.stroke(); }
        if (shape(outline(w.r * w.part))) { g.fillStyle = "rgba(230,60,30,.22)"; g.fill(); }
    }
    if (target) {
        const p = toScreen(arena.game, target.x / 128, (ground(target.x / 128, target.y / 128) ?? 0) - (target.def.radius > 0.6 ? 1.7 : 0.9), target.y / 128);
        if (p) { g.beginPath(); g.arc(p.x, p.y, 4, 0, 7); g.fillStyle = "#fff"; g.fill(); g.strokeStyle = "#000"; g.lineWidth = 1.5; g.stroke(); }
    }
}

export function ActionHud({ arena }: { arena: ActionArena }) {
    const mode = useSyncExternalStore(arena.subscribe, arena.mode), result = useSyncExternalStore(arena.subscribe, () => arena.result);
    const weapons = useSyncExternalStore(arena.subscribe, arena.weapons);
    const pictures = useItemPictures(arena, mode !== "off", [...SPECIALS, ...SLOTS, ...(weapons ?? [])].map(({ item }) => item).join());
    const root = useRef<HTMLDivElement>(null), ground = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        if (mode === "off") return;
        let frame = 0, refused = arena.view().refused, flashUntil = 0;
        const part = (name: string) => root.current?.querySelector<HTMLElement>(`[data-part="${name}"]`);
        const draw = () => {
            frame = requestAnimationFrame(draw);
            const v = arena.view(), now = performance.now();
            const text = (name: string, value: string) => { const e = part(name); if (e && e.textContent !== value) e.textContent = value; };
            if (v.refused !== refused) { refused = v.refused; flashUntil = now + 260; }
            const scale = (name: string, value: number, colour?: string) => { const e = part(name); if (e) { e.style.transform = `scaleX(${Math.max(0, Math.min(1, value))})`; if (colour) e.style.background = colour; } };
            scale("health", v.hp / v.maxHp); scale("stamina", v.stamina / 100, v.winded ? "#a8763a" : "#7fce5b"); scale("energy", v.energy / 100, v.energy >= SPIN_COST ? "#4fb3e8" : "#35607a");
            text("hp", `${v.hp} / ${v.maxHp}`); text("food", String(v.food));
            const bars = part("bars"); if (bars) bars.style.borderColor = now < flashUntil ? "#ff5a4a" : "transparent";
            const spin = part("slot-1"), food = part("slot-2"), ring = part("draw");
            for (let i = 0; i < 3; i++) {
                const weapon = part(`weapon-${i}`), special = part(`special-${i}`), slot = part(`slot-${i + 3}`), left = v.cooldowns[i];
                if (weapon) { weapon.style.borderColor = i === v.style ? "#ffd35a" : "#8a7440"; weapon.style.opacity = i === v.style ? "1" : "0.6"; }
                if (special) special.style.visibility = i === v.style ? "visible" : "hidden";
                if (slot) slot.style.opacity = left > 0 ? "0.55" : "1";
                const cover = part(`cover-${i + 3}`); if (cover) cover.style.transform = `scaleY(${left / v.coolest[i]})`;
                text(`left-${i + 3}`, left > 0 ? String(Math.ceil(left / 1000)) : "");
            }
            if (ring) { ring.style.opacity = v.draw >= 0 ? "1" : "0"; const size = 34 - 20 * Math.max(0, v.draw); ring.style.width = ring.style.height = `${size}px`; ring.style.borderColor = v.draw >= 1 ? "#ffd35a" : "#fff"; }
            if (spin) spin.style.opacity = v.energy >= SPIN_COST ? "1" : "0.45";
            if (food) { food.style.opacity = v.food > 0 ? "1" : "0.4"; food.style.boxShadow = v.weak > 0 ? "inset 0 0 0 3px #c9702a" : "none"; }
            const red = part("red"); if (red) red.style.opacity = String(Math.max(v.hp / v.maxHp < 0.3 && !arena.result ? 0.35 : 0, 0.8 - v.hurt / 350));
            const target = arena.target() ?? (arena.foes.foes.length === 1 ? arena.foes.foes[0] : undefined), frameBox = part("target");
            if (frameBox) frameBox.style.visibility = target && !target.dead ? "visible" : "hidden";
            if (target) { text("target-name", target.def.endless ? `${target.def.name}, ${arena.foes.rate().toFixed(1)} damage per second` : target.def.name); scale("target-health", target.hp / target.def.hp); }
            if (ground.current) drawGround(arena, ground.current);
        };
        draw();
        return () => cancelAnimationFrame(frame);
    }, [mode, arena]);
    if (mode === "off") return null;
    return (
        <div ref={root} data-testid="action-hud" style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 5, overflow: "hidden" }}>
            <canvas ref={ground} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
            <div data-part="red" style={{ position: "absolute", inset: 0, opacity: 0, boxShadow: "inset 0 0 120px 30px #a01008" }} />
            {mode === "look" && <div data-part="draw" style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)", borderRadius: "50%", border: "2px solid #fff", opacity: 0, boxSizing: "border-box", boxShadow: "0 0 3px #000" }} />}
            {mode === "look" && <div style={{ position: "absolute", left: "50%", top: "50%", width: 5, height: 5, margin: -3, borderRadius: 9, background: "#fff", border: "1px solid #000", opacity: 0.85 }} />}
            <div data-part="target" style={{ position: "absolute", left: "50%", top: 14, width: 300, marginLeft: -150, visibility: "hidden", textAlign: "center" }}>
                <span data-part="target-name" style={{ ...TEXT, whiteSpace: "nowrap" }} />
                <div style={{ ...TRACK, height: 10, marginTop: 3 }}><div data-part="target-health" style={{ ...FILL, background: "#c93a2b" }} /></div>
            </div>
            <Bars pictures={pictures} weapons={weapons} />
            {mode === "chat" && <div style={{ ...TEXT, position: "absolute", left: 0, right: 0, bottom: 150, textAlign: "center" }}>Typing in chat. Enter sends, Escape goes back.</div>}
            {mode !== "cursor" && result && <div data-testid="action-result" style={{ ...TEXT, position: "absolute", left: 0, right: 0, top: "26%", textAlign: "center", lineHeight: 1.7 }}>
                <div style={{ fontSize: 34, color: result.won ? "#ffe07a" : "#ff6a55" }}>{result.won ? "Victory" : "Defeated"}</div>
                {(result.ms / 1000).toFixed(1)} seconds · {result.dealt} damage dealt · {result.taken} taken<br />
                Space or click: again · C: pick another fight
            </div>}
            {mode === "cursor" && <Menu arena={arena} weapons={weapons} />}
        </div>
    );
}

function Picture({ src, name, part }: { src?: string; name: string; part?: string }) {
    return src ? <img data-part={part} alt={name} src={src} style={{ position: "absolute", left: 3, top: 5, width: 36, height: 32, imageRendering: "pixelated" }} /> : null;
}
function Bars({ pictures, weapons }: { pictures: Record<number, string>; weapons?: Kit[] }) {
    const slot: CSSProperties = { ...BOX, position: "relative", width: 42, height: 42, overflow: "hidden" }, corner: CSSProperties = { ...TEXT, position: "absolute", left: 3, top: 0, fontSize: 11 };
    return (
        <div data-part="bars" style={{ position: "absolute", left: "max(calc(50% - 126px), 528px)", bottom: 30, width: 252, padding: 3, border: "2px solid transparent", borderRadius: 5 }}>
            <div style={{ display: "flex", gap: 5, marginBottom: 5 }}>
                {weapons?.map((kit, i) => <div key={WEAPON_KEYS[i]} data-part={`weapon-${i}`} title={kit.name} style={slot}>
                    <Picture src={pictures[kit.item]} name={kit.name} /><span style={corner}>{WEAPON_KEYS[i]}</span>
                </div>)}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                <div data-part="slot-1" style={slot}>{SPECIALS.map(({ item, name }, i) => <Picture key={name} part={`special-${i}`} src={pictures[item]} name={name} />)}<span style={corner}>1</span></div>
                {SLOTS.map(({ key, item, name }) => <div key={key} data-part={`slot-${key}`} title={name} style={slot}>
                    <Picture src={pictures[item]} name={name} />
                    {key !== "2" && <div data-part={`cover-${key}`} style={{ position: "absolute", inset: 0, background: "#000a", transformOrigin: "bottom", transform: "scaleY(0)" }} />}
                    <span style={corner}>{key}</span>
                    {key === "2" ? <span data-part="food" style={{ ...TEXT, position: "absolute", right: 3, bottom: 0, fontSize: 12, color: "#fff" }} />
                        : <span data-part={`left-${key}`} style={{ ...TEXT, position: "absolute", inset: 0, textAlign: "center", lineHeight: "42px", fontSize: 17, color: "#fff" }} />}
                </div>)}
            </div>
            <div style={{ ...TRACK, height: 15, position: "relative" }}>
                <div data-part="health" style={{ ...FILL, background: "#c02a20" }} />
                <span data-part="hp" style={{ ...TEXT, position: "absolute", inset: 0, textAlign: "center", fontSize: 11, lineHeight: "15px", color: "#fff" }} />
            </div>
            <div style={{ ...TRACK, height: 8, marginTop: 2 }}><div data-part="stamina" style={FILL} /></div>
            <div style={{ ...TRACK, height: 6, marginTop: 2 }}><div data-part="energy" style={FILL} /></div>
        </div>
    );
}

function Menu({ arena, weapons }: { arena: ActionArena; weapons?: Kit[] }) {
    const button: CSSProperties = { ...TEXT, ...BOX, display: "block", width: "100%", margin: "0 0 5px", padding: "5px 10px", cursor: "pointer", textAlign: "left" };
    const going = arena.fight && !arena.result;
    return (
        <div data-testid="action-menu" style={{ ...TEXT, ...BOX, position: "absolute", left: "50%", top: 12, width: 520, marginLeft: -260, padding: 12, zIndex: 1, pointerEvents: "auto", maxHeight: "calc(100% - 24px)", overflowY: "auto", boxSizing: "border-box" }}>
            <div style={{ fontSize: 18, marginBottom: 8 }}>{going ? "The fight goes on!" : "Who do you want to fight?"}</div>
            {going && <button type="button" onClick={() => arena.look()} style={{ ...button, borderColor: "#ffd35a" }}>Back to the fight</button>}
            {Object.entries(FIGHTS).map(([name, { title, text }]) => <button key={name} type="button" data-fight={name} style={button}
                onClick={() => { arena.look(); arena.choose(name); }}>{title}<span style={{ fontWeight: 400, opacity: 0.8 }}> · {text}</span></button>)}
            {weapons && <div data-testid="action-weapons" style={{ margin: "10px 0 0", fontSize: 12, fontWeight: 400, lineHeight: 1.5 }}>
                {weapons.map((kit, i) => <div key={STYLES[i]}><b>{STYLES[i]}:</b> {kit.name}{kit.lent ? " (lent by the arena)" : ""}{kit.spell ? `, casts ${kit.spell}` : ""}{kit.spell && !kit.chosen ? ". Choose another with R and the autocast button on the combat tab." : ""}</div>)}
                Wield another weapon from your backpack to fight with it.
            </div>}
            <div style={{ display: "grid", gridTemplateColumns: "auto 1fr auto 1fr", gap: "3px 8px", margin: "10px 0", fontSize: 12, fontWeight: 400 }}>
                {KEYS.map(([key, does]) => [<b key={key}>{key}</b>, <span key={`${key}-does`}>{does}</span>])}
            </div>
            <div style={{ display: "flex", gap: 6 }}>
                {!going && <button type="button" onClick={() => arena.look()} style={{ ...button, margin: 0 }}>Just look around</button>}
                <button type="button" onClick={() => arena.leave()} style={{ ...button, margin: 0 }}>Leave the arena</button>
            </div>
        </div>
    );
}
