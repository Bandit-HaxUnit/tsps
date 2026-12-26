import assert from "node:assert/strict";
import { VoiceLines } from "../game/audio/VoiceLines";

const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
const test = (async () => {
    const started: string[] = [], stopped: string[] = [], fetched: string[] = [], levels: number[] = [];
    const sources: any[] = [];
    let release: (() => void) | undefined;
    const context = {
        decodeAudioData: async (bytes: ArrayBuffer) => new TextDecoder().decode(bytes),
        createBufferSource: () => {
            const source: any = { connect() {}, disconnect() {}, start: () => started.push(source.buffer), stop: () => stopped.push(source.buffer) };
            sources.push(source);
            return source;
        },
    };
    const voice = new VoiceLines({
        output: () => ({ context }) as any,
        duckMusic: (level) => { levels.push(level); },
        fetch: async (path) => {
            fetched.push(path);
            if (path.endsWith("slow")) await new Promise<void>((resolve) => { release = resolve; });
            if (path.endsWith("missing")) throw new Error("404");
            return { audio: btoa(path.split("/").pop()!) };
        },
    });
    assert.equal(voice.handle({ channel: "other", data: { play: "a" } }), false);
    assert.equal(voice.handle({ channel: "voice", data: { load: ["a", "../b", 3] } }), true);
    await settle();
    assert.deepEqual(fetched, ["/api/voice/a"], "only proper names are fetched");
    voice.handle({ channel: "voice", data: { play: "a" } });
    await settle();
    assert.deepEqual([started, fetched.length], [["a"], 1], "a loaded line is not fetched again");
    voice.handle({ channel: "voice", data: { play: "b" } });
    await settle();
    assert.deepEqual([started, stopped], [["a", "b"], ["a"]], "one line at a time");
    await new Promise((resolve) => setTimeout(resolve, 500));
    assert.equal(levels.at(-1), 0.35, "the music is down while a line plays");
    sources.at(-1).onended();
    await new Promise((resolve) => setTimeout(resolve, 500));
    assert.equal(levels.at(-1), 1, "and back up after it");

    voice.handle({ channel: "voice", data: { load: ["sv_keeper_f-22c28999ae"] } });
    await settle();
    assert.equal(fetched.at(-1), "/api/voice/sv_keeper_f-22c28999ae", "the keys of people have underscores in them");

    voice.handle({ channel: "voice", data: { play: "slow" } });
    await settle();
    voice.handle({ channel: "voice", data: { stop: true } });
    release!();
    await settle();
    assert.equal(started.length, 2, "a line stopped while it loads never starts");
    voice.handle({ channel: "voice", data: { play: "missing" } });
    await settle();
    voice.handle({ channel: "voice", data: { play: "missing" } });
    await settle();
    assert.equal(fetched.filter((path) => path.endsWith("missing")).length, 2, "a failed line is asked for again");
    voice.dispose();
    console.log("voice lines: ok");
})();
export default test;
