import { era, rainy, type Mode, type Sheet } from "../engine/model";

export type InnWeather = "clear" | "overcast" | "rain";

export function atmosphere(mode: Mode, sheet: Sheet) {
  const year = era(mode, sheet);
  const weather: InnWeather = rainy(mode, sheet)
    ? "rain"
    : mode !== "dual2x2" && (year === 1959 || year === 1969 || year === 1989)
      ? "overcast"
      : "clear";
  return { year, weather };
}
