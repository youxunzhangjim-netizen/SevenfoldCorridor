import { sheetKey, type State, type Text, type Wing } from "./model";
import { nearbyFurnishing, type InnDetail } from "../data/innDetails";

export const umbrellaStates = [
  "stand",
  "carried",
  "hung",
  "tickets",
  "signed",
] as const;
export type UmbrellaState = (typeof umbrellaStates)[number];
export const umbrellaName: Text = ["紅布傘", "Red umbrella"];
export const leftAtRail = (u: UmbrellaState) =>
  u === "hung" || u === "tickets" || u === "signed";

interface Reaction {
  action: Text;
  label: Text;
  words: Text;
  next: UmbrellaState;
  sound: "fabric" | "tickets" | "ledger" | "tea" | "rail";
  page?: Text;
}

const ticket: Text = [
  "傘骨上多了一圈銅線，握把的紅漆也磨掉了。傘帶裡夾著兩張打過孔的船票。\n\n一九八九年八月三十一日，末班船。全票一張，兒童票一張。背面是測繪室旅客簿的頁碼。",
  "Someone has tied a broken rib with copper wire. The red lacquer has worn off the handle. Inside the strap are two punched ferry tickets.\n\n31 August 1989. Last sailing. One adult, one child. On the back, a page number from the survey room guest book.",
];
const entry: Text = [
  "二〇四號房，退房兩人。大人的簽名旁邊，有個孩子畫了一把歪歪的傘。\n\n「媽，妳看。我就說他會把傘留在這裡。」",
  "Room 204. Two guests checked out. Beside the signature a child has drawn a lopsided umbrella.\n\n“See, Mum? I told you he’d leave it here.”",
];
export function umbrellaJournal(u: UmbrellaState): Text[] {
  if (u === "signed") return [ticket, entry];
  if (u === "tickets") return [ticket];
  if (u === "hung")
    return [
      [
        "一九八九年，下雨。傘掛在東廊的欄杆上。",
        "Rain, 1989. I left the umbrella on the east railing.",
      ],
    ];
  if (u === "carried")
    return [
      [
        "傘柄有行小字，「下雨就掛在東廊」。",
        "Scratched into the handle, “When it rains, leave it on the east railing.”",
      ],
    ];
  return [];
}

// Only the player in reach can change the past. The present is a projection of
// that choice, so taking the umbrella back retracts the two pieces of evidence.
export function umbrellaReaction(
  s: State,
  w: Wing,
  details: readonly InnDetail[],
): Reaction | undefined {
  if (w.id !== "well" || s.finished) return;
  const item = nearbyFurnishing(s, details);
  if (!item) return;
  const old = sheetKey(s.sheet) === "1:0";
  const u = s.umbrella;
  if (item.id === "stand") {
    if (old && u === "stand")
      return {
        label: umbrellaName,
        action: ["拿傘", "Take"],
        next: "carried",
        sound: "fabric",
        words: [
          "傘柄刻著「下雨就掛在東廊」。",
          "“When it rains, leave it on the east railing.”",
        ],
      };
    if (old && u === "carried")
      return {
        label: umbrellaName,
        action: ["放回", "Return"],
        next: "stand",
        sound: "fabric",
        words: [
          "水珠從傘尖滴進鐵盤。",
          "Water drips from the tip into the tray.",
        ],
      };
    return {
      label: item.label,
      action: item.action,
      next: u,
      sound: "fabric",
      words: leftAtRail(u)
        ? ["一串鞋印通往東廊。", "Footprints lead to the east veranda."]
        : [
            "架上留了一圈紅漆。紙牌寫著「八九年，雨天借用」。",
            "A ring of red paint. The tag reads “Loan umbrellas, wet season 1989.”",
          ],
    };
  }
  if (old && item.id === "tea")
    return {
      label: item.label,
      action: item.action,
      next: u,
      sound: "tea",
      words: [
        "一隻小茶杯還溫著。杯底壓著一張借傘單。",
        "A child’s cup is still warm. Under it lies a slip for a borrowed umbrella.",
      ],
    };
  if (item.id === "rail") {
    if (old && u === "carried")
      return {
        label: ["東廊的銅鉤", "Brass hook"],
        action: ["掛傘", "Hang"],
        next: "hung",
        sound: "fabric",
        words: [
          "傘柄剛好扣住銅鉤。遠處響了一聲汽笛。",
          "The handle fits the hook. A ferry sounds out in the rain.",
        ],
      };
    if (old && leftAtRail(u))
      return {
        label: umbrellaName,
        action: ["取回", "Take back"],
        next: "carried",
        sound: "fabric",
        words: [
          "鉤子又空了。雨把腳印沖掉了。",
          "The hook is bare. Rain washes the footprints away.",
        ],
      };
    if (!old && leftAtRail(u))
      return {
        label: ["補過的紅傘", "Mended umbrella"],
        action: ["解開傘帶", "Unfasten"],
        next: u === "signed" ? u : "tickets",
        sound: "tickets",
        words: ticket,
        page: ["末班船的票根", "Two ticket stubs"],
      };
    return {
      label: item.label,
      action: item.action,
      next: u,
      sound: "rail",
      words: old
        ? [
            "銅鉤下擱著兩雙濕鞋，一大一小。",
            "Two pairs of wet shoes sit below the hook. One pair is tiny.",
          ]
        : [
            "銅鉤早就鏽死了。凹槽裡還有一點紅漆。",
            "The hook has rusted shut. A fleck of red paint clings to it.",
          ],
    };
  }
  if (item.id === "ledger" && !old && (u === "tickets" || u === "signed"))
    return {
      label: item.label,
      action: ["對頁碼", "Find page"],
      next: "signed",
      sound: "ledger",
      words: entry,
      page: ["二〇四號房", "Room 204"],
    };
}
