import { areaMood } from "../../AreaMood";
import { WeatherConfig, type WeatherKind, type WeatherOptions } from "./WeatherConfig";

/** What a place may ask for; anything else is no weather at all. */
const KINDS: readonly WeatherKind[] = ["Clear", "Light snow", "Snow", "Heavy snow", "Blizzard"];
const made = new Map<WeatherKind, WeatherOptions>();

/** Only what falls and blows: the sky, the fog and the light of the place are its mood's (AreaMood), and the clock is left alone. */
function optionsFor(kind: WeatherKind): WeatherOptions {
    let options = made.get(kind);
    if (!options) {
        const defaults = Object.fromEntries(Object.entries(WeatherConfig.items).map(([key, item]) => [key, item.default])) as unknown as WeatherOptions;
        options = {
            ...defaults, previewWeather: kind, previewTime: "Day", weather: true, extremeWeather: true, regionalLogic: false, showForecast: false,
            lighting: false, fog: false, interactiveFog: false, wetSurfaces: false, snowAccumulation: false, iceGlaze: false, rainbows: false,
            auroraLights: false, ambientMotes: false, lightning: false, weatherDistortion: false, weatherTransitionSeconds: 3,
        };
        made.set(kind, options);
    }
    return options;
}

/** The weather the area the player is in asks for ("mood" channel), or undefined where it asks for none. */
export function areaWeather(): WeatherOptions | undefined {
    const kind = areaMood()?.weather as WeatherKind | undefined;
    return kind && KINDS.includes(kind) ? optionsFor(kind) : undefined;
}
