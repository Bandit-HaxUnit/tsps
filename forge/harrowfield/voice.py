#!/usr/bin/env python3
"""Records a tour's lines with Gemini, once, into server/plugins/areas/<area>/voice.

  voice.py                 record every line that is missing
  voice.py wood king       record these again
  voice.py --lite ...      with the smaller model (its own daily allowance: the free tier gives ten a day each)
  voice.py --area saltmourn ...   the other tour (harrowfield without it)
  voice.py --fish wife ...  with Fish Audio's Drama 3 through OpenRouter (paid), in the voice of the line "wife" that is already there
  voice.py --area yulemourne --fish saltmourn/wife ...  a line of another area will do as well
  voice.py --area yulemourne --spoken ybread ...  what somebody in <area>/spoken.json says, in the voice described in SPEAKERS
  voice.py --area yulemourne --router eve ...  Gemini through OpenRouter (paid), several lines at once
  voice.py --area lampholm --talk [names]   the pages of a conversation (forge/<area>/talk.cjs lists them) into <area>/talk, through OpenRouter; drops those nobody says any more
  voice.py --from DIR      no recording: take DIR/<name>.wav
The words are the captions of the tour. The keys are read from ~/.config/harrowfield/{gemini,openrouter}.key and never stored here.
"""
import base64, json, os, re, subprocess, sys, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
AREA_NAME = sys.argv.pop(sys.argv.index("--area") + 1) if "--area" in sys.argv else "harrowfield"
if "--area" in sys.argv: sys.argv.remove("--area")
AREA = os.path.join(HERE, "../../server/plugins/areas", AREA_NAME)
OUT = os.path.join(AREA, "voice")
MODEL = "gemini-3.8-flash-tts"
NARRATOR = ("Gacrux", "slow, hushed and warm, a storyteller by a fire, slightly ominous")
"""An area with a narrator of its own; the others share the one above."""
NARRATORS = {"yulemourne": ("Alnilam", "A deep male storyteller telling an old dark tale by the fire: low chest voice, slow, hushed and warm, slightly ominous, unhurried pauses between sentences")}
NARRATORS["mascarelle"] = NARRATORS["asterfell"] = NARRATORS["sanctevere"] = NARRATORS["faelwyn"] = NARRATORS["lampholm"] = NARRATORS["yulemourne"]

"""Who speaks <area>/spoken.json: directions for an invented voice (nobody's recording goes with them), and what is done to it: slower and lower, in a big hall."""
SPEAKERS = {"yulemourne": ("a gigantic, ancient, weary old man, extremely deep gravelly bass, slow and gentle, almost kind, breath like cold wind, very quiet menace",
                           "asetrate=44100*0.84,aresample=44100,atempo=1.06,aecho=0.85:0.55:70|130:0.22|0.12,lowpass=f=6500,bass=g=5:f=95")}
"""Two of them in one area: told apart by the first letter of the line's name."""
SPEAKERS["mascarelle"] = {
    "c": ("a tall thin old plague doctor speaking from inside a leather mask, dry precise reedy baritone, soft and courteous, exhausted, a little unhinged, quiet urgency", "asetrate=44100*0.94,aresample=44100,atempo=1.22,equalizer=f=700:t=q:w=1.1:g=6,equalizer=f=2600:t=q:w=1:g=-5,aecho=0.8:0.4:24|41:0.25|0.15,lowpass=f=5200"),
    "v": ("a charming aristocratic host at a masked ball, velvety theatrical tenor-baritone, amused and gracious, smiling, with something cold and hollow underneath", "aresample=44100,atempo=1.14,aecho=0.85:0.5:90|160:0.20|0.12,equalizer=f=3200:t=q:w=1.2:g=2,bass=g=2:f=110")}
SPEAKERS["asterfell"] = ("a very old village midwife and elder, soft cracked androgynous voice, hushed and tender as if beside a sleeping baby, deeply tired, loving, with something immovable underneath",
    "asetrate=44100*0.95,aresample=44100,atempo=1.08,aecho=0.85:0.5:80|150:0.20|0.12,highpass=f=70,lowpass=f=7500")
"""a: Ansgar. f: the First behind the face, nearly the same voice, only older. z: what was under it."""
SPEAKERS["sanctevere"] = {
    "a": ("a gentle sincere priest of sixty, warm clear baritone, earnest and compassionate, a little frightened, speaking softly in a stone chapel", "aresample=44100,atempo=1.08,aecho=0.85:0.5:90|170:0.24|0.14,highpass=f=80"),
    "f": ("a gentle courteous very old priest, warm clear baritone, perfectly calm, amused, unhurried, kind in a way that is slightly wrong", "asetrate=44100*0.96,aresample=44100,atempo=1.10,aecho=0.85:0.5:90|170:0.24|0.14,highpass=f=70"),
    "z": ("an ancient inhuman sorcerer, dry rasping deep whispering bass, proud, cold, aristocratic, every word tasted slowly, contempt under great weariness", "asetrate=44100*0.82,aresample=44100,atempo=1.14,aecho=0.85:0.6:60|140:0.30|0.18,bass=g=5:f=100,equalizer=f=2400:t=q:w=1.2:g=3,lowpass=f=6800")}
"""i: Ithrenn, First Blade. m: Maevara, Moonspeaker. Old friends of the same age, told apart at once."""
SPEAKERS["faelwyn"] = {
    "i": ("an ageless elven swordsmaster of no certain gender, low clear androgynous voice, dry and weary, a wry smile in it, short breath after long fighting, old grief kept well down", "asetrate=44100*0.97,aresample=44100,atempo=1.10,aecho=0.85:0.5:60|120:0.16|0.09,highpass=f=80,equalizer=f=2600:t=q:w=1.2:g=2"),
    "m": ("an ageless elven sorceress, cool silvery contralto, precise and proud, softly mocking, every word placed like glass, with heartbreak right under the surface", "aresample=44100,atempo=1.10,aecho=0.85:0.55:90|180:0.24|0.15,highpass=f=110,equalizer=f=4200:t=q:w=1.2:g=2")}
"""Who talks in <area>/talk, by the beginning of a recording's name: a voice of Gemini's, directions, and what is done to it."""
TALKERS = {"lampholm": {
    "lk": ("Algenib", "A very old, gentle lamp keeper talking quietly to a visitor: kind, calm, a little amused, slightly absent-minded, soft gravelly voice, natural conversational pace, never ominous", None),
    "lm": ("Orus", "A man in his thirties, an adventurer, in friendly conversation: relaxed low baritone, clear chest voice, curious, natural, brief, everyday tone, not theatrical, not whispering", None),
    "lf": ("Sulafat", "A young adventurer in friendly conversation: curious, open, natural, brief, everyday tone, not theatrical", None)}}
TALKERS["people"] = {
    "pm": TALKERS["lampholm"]["lm"], "pf": TALKERS["lampholm"]["lf"],
    "reeve": ("Gacrux", "The reeve of a farming village, a woman of seventy: brisk, dry, warm underneath, plain-spoken, natural conversational pace, a little stern about superstition because it is true", None),
    "maren": ("Vindemiatrix", "An old woman who keeps a lighthouse and has not slept for eleven years: very tired, soft, slow, slightly slurred with sleep, carrying an old guilt quietly, never theatrical", None),
    "yf_mayor": ("Sadaltager", "The jolly mayor of a snowed-in Christmas village, a man of sixty: hearty and welcoming, a little too cheerful, nervous under it, changing the subject quickly when it gets near the truth", None),
    "m_isaura": ("Despina", "An ageing countess at an endless masked ball: elegant, languid, amused, speaking from behind a porcelain mask, vain and lonely, light aristocratic tone without a foreign accent", None),
    "st_tam": ("Enceladus", "A young, gentle, devout monk who welcomes strangers in the snow: soft and breathy, eager, kind, sincere, believing every word, with a small shiver of fear", None),
    "sv_odile": ("Autonoe", "The keeper of a gallery of portraits, a woman of sixty-five: chatty, fussy, sweet, precise, lowering her voice when she says what she should not", None),
    "fw_orrivane": ("Alnilam", "An elven gate captain: deadpan, dry, firm, very old and very bored, unhurried, with a spark of humour kept strictly under control", None),
    "fw_vespine": ("Kore", "An elven gate captain of the rival house: cool, sharp, precise, teasing, a smile in the voice that is also a warning", None)}
def speaker(name):
    if AREA_NAME == "faelwyn": return SPEAKERS["faelwyn"]["m" if "mae" in name else "i"]
    who = SPEAKERS[AREA_NAME]; return who[name[0]] if isinstance(who, dict) else who
def spoken(): return {n: (t, None, speaker(n)[0]) for n, t in json.load(open(os.path.join(AREA, "spoken.json"))).items()}

def lines(area=None):
    area = area or AREA_NAME; tour = open(os.path.join(AREA, "..", area, f"Tour.{area.title()}.js")).read()
    return {n: (c, *NARRATORS.get(area, NARRATOR)) for n, c in re.findall(r'\{ name: "([a-z]+)",.*?caption: "([^"]+)"', tour)}

def record(text, voice, style, wav):
    body = {"model": MODEL, "response_format": {"type": "audio"}, "generation_config": {"speech_config": [{"voice": voice}]},
            "input": [{"type": "user_input", "content": [{"type": "text", "text": text.replace(". ", ". <short pause> "),
                       "annotations": [{"type": "speech_metadata", "style": style}]}]}]}
    key = open(os.path.expanduser("~/.config/harrowfield/gemini.key")).read().strip()
    req = urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/interactions", json.dumps(body).encode(),
                                 {"x-goog-api-key": key, "Content-Type": "application/json"})
    for _ in range(4):
        try: reply = json.load(urllib.request.urlopen(req, timeout=60)); break
        except urllib.error.HTTPError as e:
            said = e.read().decode(errors="replace")
            if e.code != 429 or "per minute" not in said: sys.exit(f"HTTP {e.code}: {said[:400]}")
            time.sleep(61)                                    # the free tier: three a minute
    else: sys.exit("still refused after four tries")
    audio = [c for s in reply["steps"] if s["type"] == "model_output" for c in s["content"] if c["type"] == "audio"]
    open(wav, "wb").write(base64.b64decode(audio[-1]["data"]))

def record_fish(text, style, wav, like=None, said=None, speed=1):
    """The same narrator from another model: `like` is a line of his that we have, `said` its words. Without them it is a voice made from the directions alone."""
    body = {"model": "fish-audio/drama-3", "response_format": "mp3", "speed": speed, "input": f"[{style}] " + text.replace(". ", ". [short pause] ")}
    if like: body["input_references"] = [{"type": "input_audio", "input_audio": {"data": "data:audio/mpeg;base64," + base64.b64encode(open(like, "rb").read()).decode()}, "text": said}]
    key = open(os.path.expanduser("~/.config/harrowfield/openrouter.key")).read().strip()
    req = urllib.request.Request("https://openrouter.ai/api/v1/audio/speech", json.dumps(body).encode(), {"Authorization": "Bearer " + key, "Content-Type": "application/json"})
    try: reply = urllib.request.urlopen(req, timeout=90)
    except urllib.error.HTTPError as e: sys.exit(f"HTTP {e.code}: {e.read().decode(errors='replace')[:400]}")
    if not reply.headers.get("Content-Type", "").startswith("audio/"): sys.exit("no audio: " + reply.read()[:300].decode(errors="replace"))
    open(wav, "wb").write(reply.read())

def record_router(text, voice, style, wav):
    """The same Gemini model through OpenRouter: the style goes in `instructions`, the text is read as it stands."""
    body = {"model": "google/gemini-3.8-flash-tts", "voice": voice, "instructions": style, "response_format": "wav", "input": text}
    key = open(os.path.expanduser("~/.config/harrowfield/openrouter.key")).read().strip()
    req = urllib.request.Request("https://openrouter.ai/api/v1/audio/speech", json.dumps(body).encode(), {"Authorization": "Bearer " + key, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=90) as reply:
        if not reply.headers.get("Content-Type", "").startswith("audio/"): raise RuntimeError("no audio: " + reply.read()[:300].decode(errors="replace"))
        open(wav, "wb").write(reply.read())

def keep(name, wav, shape=None):
    """Trims the silence at both ends, evens out the loudness and saves a small mp3; returns its length."""
    mp3 = os.path.join(OUT, f"{name}.mp3")
    cut = "silenceremove=start_periods=1:start_threshold=-50dB"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-af", f"{cut},areverse,{cut},areverse,{shape + ',' if shape else ''}loudnorm=I=-17:TP=-1.5,apad=pad_dur=0.15",
                    "-ar", "24000", "-ac", "1", "-b:a", "64k", mp3], check=True)
    return round(float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp3])), 2)

def talk(names):
    global OUT
    OUT = os.path.join(AREA, "talk"); os.makedirs(OUT, exist_ok=True); index = os.path.join(OUT, "lines.json"); raw = os.path.join(HERE, "../../tmp/voice/raw", AREA_NAME + "-talk"); os.makedirs(raw, exist_ok=True)
    said = json.loads(subprocess.check_output(["node", os.path.join(HERE, "..", AREA_NAME, "talk.cjs")])); lengths = json.load(open(index)) if os.path.exists(index) else {}
    for old in [n for n in lengths if n not in said]:
        del lengths[old]; mp3 = os.path.join(OUT, f"{old}.mp3"); os.path.exists(mp3) and os.remove(mp3)
    def one(name):
        who, text = said[name]; voice, style, shape = TALKERS[AREA_NAME][who]; wav = os.path.join(raw, f"{name}.wav")
        for left in (2, 1, 0):
            try: record_router(text, voice, style, wav); return keep(name, wav, shape)
            except Exception:
                if not left: raise
                time.sleep(2)
    todo = [n for n in said if (n in names if names else n not in lengths)]
    with ThreadPoolExecutor(4) as pool:
        for n, job in [(n, pool.submit(one, n)) for n in todo]:
            if job.exception(): print("not recorded:", n, job.exception()); continue
            lengths[n] = job.result(); print(n, lengths[n], "s", said[n][1][:60], flush=True)
    json.dump(lengths, open(index, "w"), indent=2, sort_keys=True); print(len(lengths), "of", len(said))

def main(args):
    if "--talk" in args: args.remove("--talk"); return talk(args)
    global MODEL
    if "--lite" in args: args.remove("--lite"); MODEL = "gemini-3.8-flash-lite-tts"
    os.makedirs(OUT, exist_ok=True); index = os.path.join(OUT, "lines.json"); raw = os.path.join(HERE, "../../tmp/voice/raw"); os.makedirs(raw, exist_ok=True)
    lengths = json.load(open(index)) if os.path.exists(index) else {}
    like = None
    if "--fish" in args: k = args.index("--fish"); like = args[k + 1].split("/") if "/" in args[k + 1] else [AREA_NAME, args[k + 1]]; del args[k:k + 2]
    source = args.pop(1) if args[:1] == ["--from"] else None
    his = "--spoken" in args
    if his: args.remove("--spoken")
    if "--router" in args:                                    # all recordings first, then saved in one go
        args.remove("--router"); todo = {n: l for n, l in lines().items() if (n in args if args else n not in lengths)}; source = os.path.join(raw, AREA_NAME); os.makedirs(source, exist_ok=True)
        for old in os.listdir(source): os.remove(os.path.join(source, old))
        with ThreadPoolExecutor(3) as pool:
            for n, job in [(n, pool.submit(record_router, *l, os.path.join(source, n + ".wav"))) for n, l in todo.items()]:
                if job.exception(): print("not recorded:", n, job.exception())
    names = [] if source else args
    for name, (text, voice, style) in (spoken() if his else lines()).items():
        if source:
            wav = os.path.join(source, f"{name}.wav")
            if not os.path.exists(wav): continue
        else:
            if (names and name not in names) or (not names and name in lengths): continue
            wav = os.path.join(raw, f"{name}.wav")
            if his: record_fish(text, style, wav, speed=0.9)
            else: record_fish(text, style, wav, os.path.join(AREA, "..", like[0], "voice", like[1] + ".mp3"), lines(like[0])[like[1]][0]) if like else record(text, voice, style, wav)
        lengths[name] = keep(name, wav, speaker(name)[1] if his else None); print(name, lengths[name], "s", flush=True)
        json.dump(lengths, open(index, "w"), indent=2, sort_keys=True)
main(sys.argv[1:])
