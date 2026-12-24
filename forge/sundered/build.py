"""Builds everything of the Sundered God fight into out/.
    blender -b --python-exit-code 1 -P forge/sundered/build.py -- <toolkit>/asset-process [god] [arena] [sky] [effects] [--preview]
"""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.dirname(HERE), HERE]; sys.dont_write_bytecode = True
import kit
OUT = os.path.join(HERE, "out"); want = set(a for a in sys.argv[sys.argv.index("--") + 2:]); every = not want - {"--preview"}
info = {}; p = os.path.join(OUT, "info.json")
if os.path.exists(p): info = json.load(open(p))
if every or "god" in want:
    import god
    made = {n: f().save(os.path.join(OUT, "model", n + ".bin")) for n, f in (("god_base", god.base), ("god_hand_r", lambda: god.arm(-1, "aR", "hR")), ("god_hand_l", lambda: god.arm(1, "aL", "hL")), ("god_crown", god.crown), ("shard_hand", god.crawler), ("shard_crown", god.wheel))}
    god.animate(os.path.join(OUT, "anim")); god.animate_shards(os.path.join(OUT, "anim"))
    cols = sorted({c for m in made.values() for c in m.colours}); print("colours", len(cols), "slots", len(god.RIG.slots))
    info["god_recolour"] = [[(h << 10) | (s << 7) | l for h, s, l in cols], [(h << 10) | (s << 7) | l for h, s, l in map(god.void_colour, cols)]]
    if "--preview" in want:
        full = [made[n] for n in ("god_base", "god_hand_r", "god_hand_l", "god_crown")]; at = lambda n, t: kit.ANIMS[n]["pose"](t)
        shots = [(full, god.drift(0), 0), (full, god.drift(.3), 40), (full, at("sundered_magic", .52), 20), (full, at("sundered_ranged", .52), -20), (full, at("sundered_slam", .54), 20), (full, at("sundered_slam", .65), 30), (full, at("sundered_blade", .4), 0), (full, at("sundered_stars", .6), 20),
                 (full, at("sundered_flip", .5), 0), (full, at("sundered_flip", .75), 0), (full, at("sundered_annihilate", .6), 20), (full, at("sundered_pieces", .2), 20), (full, at("sundered_swallow", .6), 20), (full, at("sundered_death", .6), 20), ([made["shard_hand"]], at("sundered_shard_crawl", .1), 30), ([made["shard_crown"]], at("sundered_wheel_roll", .1), 20)]
        kit.preview(os.path.join(OUT, "preview-god-%02d.png"), shots, size=330, ortho=13.5, look=(0, 0, 3.4), samples=5)
if every or "arena" in want: import arena; info.update(arena.build(OUT, "--preview" in want))
if every or "sky" in want: import sky; info.update(sky.build(OUT))
if every or "effects" in want: import effects; info.update(effects.build(OUT, "--preview" in want))
os.makedirs(OUT, exist_ok=True); json.dump(info, open(p, "w"))
