import { describe, expect, it } from "vitest";
import { innMix } from "../src/audio/mix";

describe("Seaside inn sound balance", () => {
  it("shelters the piano on a rainy night without losing the sound of the veranda", () => {
    const room = innMix("rain", 1999, true, false);
    const deck = innMix("rain", 1999, true, true);
    expect(room.levels).toEqual({
      sea: 0.024,
      rain: 0.023,
      clock: 0.034,
      piano: 0.18,
    });
    expect(deck.levels).toEqual({
      sea: 0.044,
      rain: 0.053,
      clock: 0.011,
      piano: 0.158,
    });
    expect(room.rainCutoff).toBeLessThan(deck.rainCutoff);
    expect(room.seaCutoff).toBeLessThan(deck.seaCutoff);
  });
  it("keeps the sea below the score in every era and stops rain in dry weather", () => {
    for (const year of [1949, 1979, 1989, 1999]) {
      for (const outside of [false, true]) {
        for (const weather of ["rain", "clear", "overcast"] as const) {
          const { levels } = innMix(weather, year, false, outside);
          expect(levels.clock).toBe(0);
          expect(levels.rain > 0).toBe(weather === "rain");
          expect(levels.piano).toBeGreaterThan(
            2 * (levels.sea + levels.rain * 0.4),
          );
        }
      }
    }
  });
  it("bounds era changes and keeps malformed years out of Web Audio", () => {
    const room = (year: number) => innMix("clear", year, true, false);
    expect(room(NaN)).toEqual(room(1999));
    expect(room(5000)).toEqual(room(1999));
    expect(room(-1)).toEqual(room(1949));
    expect(room(1949).stepRate).toBeCloseTo(0.87);
  });
});
