import { type PluginMessagePayload } from "../../common/network/PluginMessage";

/** What a voice line needs of the client: somewhere to play, somewhere to fetch from, and the music to turn down. */
export type VoiceLinesHost = {
    output(): GainNode | undefined;
    fetch(path: string): Promise<any>;
    duckMusic(level: number): void;
};

const CHANNEL = "voice", NAME = /^[a-z0-9_-]{1,64}$/, DUCKED = 0.35, RAMP_STEPS = 10, RAMP_STEP_MS = 40, MAX_KEPT = 40;

/**
 * Spoken lines the server asks for on the "voice" plugin channel: { load: [names] }, { play: name } or { stop: true }.
 * The recording comes from /api/voice/<name> as { audio: base64 }. One line plays at a time, at the sound effects volume.
 */
export class VoiceLines {
    private readonly lines = new Map<string, Promise<AudioBuffer | undefined>>();
    private source: AudioBufferSourceNode | undefined;
    private request = 0;
    private level = 1;
    private ramp: ReturnType<typeof setInterval> | undefined;

    constructor(private readonly host: VoiceLinesHost) {}

    /** Returns whether the message was for us. */
    handle({ channel, data }: PluginMessagePayload): boolean {
        if (channel !== CHANNEL) return false;
        if (Array.isArray(data.load)) for (const name of data.load.slice(0, MAX_KEPT)) void this.load(name);
        if (data.stop === true) this.stop();
        if (typeof data.play === "string") void this.play(data.play);
        return true;
    }

    private load(name: unknown): Promise<AudioBuffer | undefined> {
        if (typeof name !== "string" || !NAME.test(name)) return Promise.resolve(undefined);
        const known = this.lines.get(name);
        if (known) return known;
        const line = this.fetchLine(name).catch(() => undefined);
        this.lines.set(name, line);
        if (this.lines.size > MAX_KEPT) this.lines.delete(this.lines.keys().next().value!);
        // A line that failed is asked for again the next time.
        void line.then((buffer) => { if (!buffer && this.lines.get(name) === line) this.lines.delete(name); });
        return line;
    }

    private async fetchLine(name: string): Promise<AudioBuffer | undefined> {
        const audio = (await this.host.fetch(`/api/voice/${name}`))?.audio;
        const context = this.host.output()?.context;
        if (typeof audio !== "string" || !context) return undefined;
        return context.decodeAudioData(Uint8Array.from(atob(audio), (c) => c.charCodeAt(0)).buffer);
    }

    private async play(name: string): Promise<void> {
        this.stop();
        const request = this.request, buffer = await this.load(name), output = this.host.output();
        if (request !== this.request || !buffer || !output) return;      // stopped, or another line, while it loaded
        const source = output.context.createBufferSource();
        source.buffer = buffer;
        source.connect(output);
        source.onended = () => { if (this.source === source) this.stop(); };
        this.source = source;
        this.duck(DUCKED);
        source.start();
    }

    stop(): void {
        this.request++;
        const source = this.source;
        this.source = undefined;
        if (!source) return;
        source.onended = null;
        try { source.stop(); } catch {}
        source.disconnect();
        this.duck(1);
    }

    private duck(target: number): void {
        clearInterval(this.ramp);
        const step = (target - this.level) / RAMP_STEPS;
        let left = RAMP_STEPS;
        this.ramp = setInterval(() => {
            this.level = --left > 0 ? this.level + step : target;
            this.host.duckMusic(this.level);
            if (left <= 0) clearInterval(this.ramp);
        }, RAMP_STEP_MS);
    }

    dispose(): void {
        this.stop();
        clearInterval(this.ramp);
        this.lines.clear();
    }
}
