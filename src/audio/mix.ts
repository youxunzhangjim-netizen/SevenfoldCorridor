import type { InnWeather } from "../data/innAtmosphere";

// v1 · Relative to the embedded recordings. The sea is about 9 LU louder
// than the rain, so keep it below the piano even on the open veranda.
const shore = {
  clear: { inn: 0.038, veranda: 0.065 },
  overcast: { inn: 0.032, veranda: 0.056 },
  rain: { inn: 0.024, veranda: 0.044 },
} as const;

export function innMix(
  weather: InnWeather,
  year: number,
  clock: boolean,
  outside: boolean,
) {
  const age = Number.isFinite(year)
    ? Math.max(0, Math.min(1, (1999 - year) / 50))
    : 0;
  const place = outside ? "veranda" : "inn";
  const surf = shore[weather] ?? shore.clear;
  return {
    levels: {
      sea: surf[place],
      rain: weather === "rain" ? (outside ? 0.053 : 0.023) : 0,
      clock: clock ? (outside ? 0.011 : 0.034 + age * 0.012) : 0,
      piano: (outside ? 0.158 : 0.18) + age * 0.022,
    },
    seaCutoff: outside ? 3700 : 1550,
    rainCutoff: outside ? 4800 : 1850,
    stepRate: 1 - age * 0.13,
    stepCutoff:
      weather === "rain" ? 2400 : weather === "overcast" ? 3000 : 4300,
  };
}
