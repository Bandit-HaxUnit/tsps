#!/usr/bin/env python3
"""Records a tour's lines with Gemini, once, into server/plugins/areas/<area>/voice.

  voice.py                 record every line that is missing
  voice.py wood king       record these again
  voice.py --lite ...      with the smaller model (its own daily allowance: the free tier gives ten a day each)
  voice.py --area saltmourn ...   the other tour (harrowfield without it)
  voice.py --fish wife ...  with Fish Audio's Drama 3 through OpenRouter (paid), in the voice of the line "wife" that is already there
  voice.py --from DIR      no recording: take DIR/<name>.wav
The words are the captions of the tour. The keys are read from ~/.config/harrowfield/{gemini,openrouter}.key and never stored here.
"""
import base64, json, os, re, subprocess, sys, time, urllib.error, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__))
AREA_NAME = sys.argv.pop(sys.argv.index("--area") + 1) if "--area" in sys.argv else "harrowfield"
if "--area" in sys.argv: sys.argv.remove("--area")
AREA = os.path.join(HERE, "../../server/plugins/areas", AREA_NAME)
OUT = os.path.join(AREA, "voice")
MODEL = "gemini-3.8-flash-tts"
NARRATOR = ("Gacrux", "slow, hushed and warm, a storyteller by a fire, slightly ominous")

def lines():
    tour = open(os.path.join(AREA, f"Tour.{AREA_NAME.title()}.js")).read()
    return {n: (c, *NARRATOR) for n, c in re.findall(r'\{ name: "([a-z]+)",.*?caption: "([^"]+)"', tour)}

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

def record_fish(text, style, wav, like, said):
    """The same narrator from another model: `like` is a line of his that we have, `said` its words."""
    clip = base64.b64encode(open(like, "rb").read()).decode()
    body = {"model": "fish-audio/drama-3", "response_format": "mp3", "speed": 1, "input": f"[{style}] " + text.replace(". ", ". [short pause] "),
            "input_references": [{"type": "input_audio", "input_audio": {"data": "data:audio/mpeg;base64," + clip}, "text": said}]}
    key = open(os.path.expanduser("~/.config/harrowfield/openrouter.key")).read().strip()
    req = urllib.request.Request("https://openrouter.ai/api/v1/audio/speech", json.dumps(body).encode(), {"Authorization": "Bearer " + key, "Content-Type": "application/json"})
    try: reply = urllib.request.urlopen(req, timeout=90)
    except urllib.error.HTTPError as e: sys.exit(f"HTTP {e.code}: {e.read().decode(errors='replace')[:400]}")
    if not reply.headers.get("Content-Type", "").startswith("audio/"): sys.exit("no audio: " + reply.read()[:300].decode(errors="replace"))
    open(wav, "wb").write(reply.read())

def keep(name, wav):
    """Trims the silence at both ends, evens out the loudness and saves a small mp3; returns its length."""
    mp3 = os.path.join(OUT, f"{name}.mp3")
    cut = "silenceremove=start_periods=1:start_threshold=-50dB"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-af", f"{cut},areverse,{cut},areverse,loudnorm=I=-17:TP=-1.5,apad=pad_dur=0.15",
                    "-ar", "24000", "-ac", "1", "-b:a", "64k", mp3], check=True)
    return round(float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp3])), 2)

def main(args):
    global MODEL
    if "--lite" in args: args.remove("--lite"); MODEL = "gemini-3.8-flash-lite-tts"
    os.makedirs(OUT, exist_ok=True); index = os.path.join(OUT, "lines.json"); raw = os.path.join(HERE, "../../tmp/voice/raw"); os.makedirs(raw, exist_ok=True)
    lengths = json.load(open(index)) if os.path.exists(index) else {}
    like = None
    if "--fish" in args: k = args.index("--fish"); like = args[k + 1]; del args[k:k + 2]
    source = args.pop(1) if args[:1] == ["--from"] else None
    names = [] if source else args
    for name, (text, voice, style) in lines().items():
        if source:
            wav = os.path.join(source, f"{name}.wav")
            if not os.path.exists(wav): continue
        else:
            if (names and name not in names) or (not names and name in lengths): continue
            wav = os.path.join(raw, f"{name}.wav"); record_fish(text, style, wav, os.path.join(OUT, f"{like}.mp3"), lines()[like][0]) if like else record(text, voice, style, wav)
        lengths[name] = keep(name, wav); print(name, lengths[name], "s", flush=True)
        json.dump(lengths, open(index, "w"), indent=2, sort_keys=True)
main(sys.argv[1:])
