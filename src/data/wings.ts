import type { Wing, Room, Text, Memory, Branch } from "../engine/model";
import { roomWalls } from "../engine/geometry";
import { SEASIDE } from "./innGrounds";
const room = (
  id: string,
  name: Text,
  x: number,
  y: number,
  top: boolean,
  open: string[],
  description: Text,
): Room => ({
  id,
  name,
  x,
  y,
  w: 190,
  h: 132,
  door: { x: x + 68, y: top ? y : y + 126, w: 54, h: 6 },
  open,
  description,
});
const memo = (
  id: string,
  name: Text,
  body: Text,
  x: number,
  y: number,
  sheet: string,
  item?: string,
  needs?: string,
): Memory => ({ id, name, body, x, y, sheet, item, needs });
const branch = (
  kind: Branch["kind"],
  label: Text,
  x = 480,
  axis: 0 | 1 = 0,
): Branch => ({ id: kind, kind, label, x, y: 310, axis, angle: Math.PI / 2 });
const all = ["0:0", "1:0", "2:0", "3:0", "4:0", "0:1", "1:1"];
const mk = (x: Omit<Wing, "walls" | "start">): Wing => ({
  ...x,
  start: { x: x.mode === "dual2x2" ? 480 : 340, y: 500 },
  walls: [
    { x: 52, y: 54, w: 856, h: 8 },
    { x: 52, y: 558, w: 856, h: 8 },
    { x: 52, y: 54, w: 8, h: 512 },
    { x: 900, y: 54, w: 8, h: SEASIDE.threshold.y - 54 },
    { x: 900, y: SEASIDE.threshold.y + SEASIDE.threshold.h, w: 8, h: 566 - (SEASIDE.threshold.y + SEASIDE.threshold.h) },
    SEASIDE.rail,
    ...SEASIDE.caps,
    ...x.rooms.flatMap((r) => roomWalls(r, r.y > 300)),
    ...x.branches.map((b) => ({ x: b.x - 45, y: 238, w: 90, h: 144 })),
  ],
});
export const WINGS: Wing[] = [
  mk({
    id: "well",
    title: ["中庭古井", "The courtyard well"],
    subtitle: ["第一幅 · 閉館前夕", "PLATE I · The last evening"],
    intro: [
      "八月三十一日，潮見莊閉館前夕。請替這座旅館留下一張完整的圖。二〇四號房的銅鑰還沒交還；門卻早已受潮卡住。中庭有封信，先去讀讀。",
      "31 August, 1999. Shiomi-so closes at dawn. You have come to draw its last floorplan. The brass key is still in Room 204, behind a door swollen shut. Begin with the letter beside the courtyard.",
    ],
    mode: "cycle2",
    branches: [branch("well", ["古井", "Old well"])],
    rooms: [
      room(
        "204",
        ["二〇四號房", "Room 204"],
        110,
        100,
        false,
        ["1:0"],
        [
          "這扇門在潮濕的十年裡變了形。",
          "Ten damp summers have warped this door.",
        ],
      ),
      room("office", ["測繪室", "Survey room"], 660, 100, false, all, [
        "留給最後一位客人的平面圖。",
        "A plan for the final visitor.",
      ]),
      room("lounge", ["候船間", "Ferry lounge"], 110, 426, true, all, [
        "遠處的汽笛仍按舊時刻響起。",
        "The ferry still keeps its old timetable.",
      ]),
      room("archive", ["帳房", "Office"], 660, 426, true, all, [
        "抽屜已空，窗外的海還在。",
        "Empty drawers; the sea remains.",
      ]),
    ],
    memories: [
      memo(
        "well-letter",
        ["井邊來信", "A letter by the well"],
        [
          "「修門的師傅說，井也記得年歲。從這裡朝北，沿井的右邊繞回來，再看看門。」\n\n銅鑰要交到一九九九年的東門。紙頁變了，腳下的路不會改變。",
          "“Walk north from here, around the right side of the well, and return. Then look at the door again.”\n\nThe key belongs at the east entrance in 1999. The paper changes; the paths beneath your feet remain.",
        ],
        357,
        310,
        "0:0",
      ),
      memo(
        "copper-key",
        ["古井銅鑰", "The well key"],
        [
          "一九八九年。門還開得動。小小的銅鑰掛在窗邊，底下寫著：「閉館後，記得替我鎖好東門。」",
          "1989. The door still slides. A small brass key hangs by the window: “When we close, please lock the east entrance for me.”",
        ],
        205,
        160,
        "1:0",
        "copper",
      ),
      memo(
        "ferry",
        ["最後一班船", "The last ferry"],
        [
          "船票背面畫著兩張旅館平面圖。一九八九年的候船間裡，有人用紅筆圈起了傘架。",
          "Two floorplans on the back of a ticket. On the 1989 plan someone circled the umbrella stand in the ferry lounge in red.",
        ],
        205,
        491,
        "0:0",
      ),
      memo(
        "rain-letter",
        ["未寄出的回信", "An unsent reply"],
        [
          "「她又把傘忘在候船間了。等雨停了，我跟她在東廊等你。」信封沒有郵票。",
          "“She left the umbrella in the ferry lounge again. When the rain stops, we’ll wait for you on the east veranda.” No stamp.",
        ],
        755,
        160,
        "1:0",
      ),
    ],
    goal: { x: 864, y: 310 },
    goalSheet: "0:0",
    goalItems: ["copper"],
    goalNotes: [],
    goalName: ["東門", "East entrance"],
    hints: [
      [
        "先讀井西側的信。繞井一圈後，看看紙頁上的年份。",
        "Read the letter west of the well. Circle the well, then check the year on the paper.",
      ],
      [
        "從井的左側往上，經過上方，再沿右側向下，最後走回左側。進入一九八九年的二〇四號房。",
        "From the west side, walk north, east above the well, south, then west below it. Visit Room 204 in 1989.",
      ],
      [
        "拿到銅鑰後，再繞井一圈回到一九九九年，去右側的東門。",
        "Take the key, circle once more to 1999, then visit the east entrance.",
      ],
    ],
  }),
  mk({
    id: "lantern",
    title: ["三世迴廊", "Three summer evenings"],
    subtitle: ["第二幅 · 祭典留下的空位", "PLATE II · An empty festival seat"],
    intro: [
      "長廊的石燈籠照過三場夏日。南方布草間藏著一把發條鑰；北方茶室的漆盒，等著早十年的主人來打開。",
      "The stone lantern has watched three summers. A winding key rests in the south linen room. A lacquer box in the north tea room waits ten years earlier.",
    ],
    mode: "cycle3",
    branches: [branch("lantern", ["石燈籠", "Stone lantern"])],
    rooms: [
      room(
        "tea",
        ["北茶室", "North tea room"],
        110,
        100,
        false,
        ["2:0"],
        [
          "茶室只在祭典那晚開放。",
          "The tea room opens on the festival evening.",
        ],
      ),
      room("alcove", ["掛軸間", "Scroll alcove"], 660, 100, false, all, [
        "掛軸的落款留在另一個夏天。",
        "Its inscription belongs to another summer.",
      ]),
      room(
        "linen",
        ["南布草間", "South linen room"],
        110,
        426,
        true,
        ["1:0"],
        [
          "窗上有一九八九年的修繕紙條。",
          "A repair notice on the window reads 1989.",
        ],
      ),
      room("dining", ["食事處", "Dining room"], 660, 426, true, all, [
        "最後一席始終沒有收起。",
        "One place setting was never cleared.",
      ]),
    ],
    memories: [
      memo(
        "lantern-letter",
        ["燈籠便箋", "Lantern note"],
        [
          "「三個夏天，同一座庭院。往前走，莫急著折返。」\n一九八九年的布草間有鑰匙；一九七九年的茶室有漆盒。",
          "“Three summers, one courtyard. Keep walking forward.”\nThe linen room holds a key in 1989. The tea room holds its box in 1979.",
        ],
        357,
        310,
        "0:0",
      ),
      memo(
        "wind-key",
        ["漆盒發條鑰", "Lacquer-box key"],
        [
          "鑰匙躺在摺好的浴衣上。標籤寫著「祭典茶室」，年份比浴衣舊十年。",
          "The key lies on a folded yukata. Its label reads “Festival tea room”, dated ten years before the robe.",
        ],
        205,
        491,
        "1:0",
        "winding",
      ),
      memo(
        "festival-tag",
        ["祭典木札", "Festival tag"],
        [
          "漆盒裡是一枚木札：「來年同席。」一九九九年的東廊還掛著相同的缺口。",
          "Inside lies a wooden tag: “The same table, next year.” A matching empty hook remains in the east corridor in 1999.",
        ],
        205,
        160,
        "2:0",
        "tag",
        "winding",
      ),
      memo(
        "festival-letter",
        ["空著的座位", "The empty place"],
        [
          "她每年多擺一副碗筷，讓旅館記得來過的人。",
          "Every year she laid an extra place, so the inn would remember those who had come.",
        ],
        755,
        491,
        "2:0",
      ),
    ],
    goal: { x: 864, y: 310 },
    goalSheet: "0:0",
    goalItems: ["tag"],
    goalNotes: [],
    goalName: ["東廊", "East corridor"],
    hints: [
      [
        "燈籠記得三個年份。每一次順著同一方向繞行，都會走到下一個夏天。",
        "The lantern remembers three years. Circle in the same direction to reach the next summer.",
      ],
      [
        "一九八九年到左下布草間取鑰；一九七九年到左上茶室開盒。",
        "Visit the lower-left linen room in 1989, then the upper-left tea room in 1979.",
      ],
      [
        "帶著木札再繞一圈，回一九九九年東廊。",
        "Circle once more with the tag to return to the east corridor in 1999.",
      ],
    ],
  }),
  mk({
    id: "hall",
    title: ["雨與鐘聲", "Rain and the old clock"],
    subtitle: [
      "第三幅 · 兩個相互錯過的約定",
      "PLATE III · Two missed appointments",
    ],
    intro: [
      "窗邊晾著兩張雨天拍的照片。傘架下有塊銅片，館長在另一張照片裡扶著櫃門。兩張照片隔了二十年。",
      "Two wet-weather photographs are drying by the window. One catches brass under the umbrella rack. In the other, the manager rests a hand on his cabinet. They were taken twenty years apart.",
    ],
    mode: "dual2x2",
    branches: [
      branch("well", ["西井", "West well"], 370),
      branch("clock", ["掛鐘", "Old clock"], 590, 1),
    ],
    rooms: [
      room("porch", ["西客間", "West parlour"], 110, 100, false, all, [
        "井與鐘各自留著一半的約定。",
        "Well and clock each keep half a promise.",
      ]),
      room("gallery", ["寫真間", "Photograph room"], 660, 100, false, all, [
        "雨天與晴天，是同一年份的兩張照片。",
        "Rain and clear skies: two photographs of one year.",
      ]),
      room(
        "umbrella",
        ["雨傘間", "Umbrella alcove"],
        110,
        426,
        true,
        ["0:1"],
        [
          "一九九九年的雨夜，這裡有人來過。",
          "Someone came here on a rainy night in 1999.",
        ],
      ),
      room(
        "manager",
        ["館長室", "Manager’s room"],
        660,
        426,
        true,
        ["1:1"],
        [
          "館長把櫃子留在一九七九年的雨裡。",
          "The cabinet waits in the rain of 1979.",
        ],
      ),
    ],
    memories: [
      memo(
        "hall-note",
        ["兩張照片", "Two photographs"],
        [
          "傘架那張背面寫著一九九九。館長那張沒有日期，只看得見窗上的雨痕，和櫃鎖上四道磨亮的凹口。",
          "1999 is written on the back of the umbrella photograph. The one of the manager is undated. In it, rain streaks the window and four notches in the lock have worn bright.",
        ],
        480,
        200,
        "0:0",
      ),
      memo(
        "plate",
        ["四碼銅片", "Numbered brass plate"],
        [
          "銅片背面有四個凹痕，正好吻合館長櫃子的鎖。",
          "Four notches in the brass plate match the lock on the manager’s cabinet.",
        ],
        205,
        491,
        "0:1",
        "plate",
      ),
      memo(
        "master",
        ["館長總鑰", "The manager’s key"],
        [
          "櫃門打開了。總鑰旁夾著便箋：「等到最後一個晴天，才開北門。」",
          "The cabinet opens. A note beside the key reads: “Open the north door on the final clear day.”",
        ],
        755,
        491,
        "1:1",
        "master",
        "plate",
      ),
      memo(
        "clear-photo",
        ["曬乾的照片", "A dried photograph"],
        [
          "照片裡的人站在同一個位置，背景卻隔了二十年。",
          "The figure stands in the same place. The background is twenty years apart.",
        ],
        755,
        160,
        "1:0",
      ),
    ],
    goal: { x: 480, y: 90 },
    goalSheet: "0:0",
    goalItems: ["master"],
    goalNotes: [],
    goalName: ["北門", "North door"],
    hints: [
      [
        "繞西井時年份會變，繞東鐘時只有晴雨會變。圖框裡可以核對目前的紙頁。",
        "The west well changes the year. The east clock changes only the weather. Check the active sheet in the field panel.",
      ],
      [
        "只繞東鐘：一九九九年雨天，左下取銅片。再只繞西井：一九七九年雨天，右下開櫃。",
        "Circle only the east clock: take the plate in the lower-left room in rainy 1999. Circle only the west well: open the lower-right cabinet in rainy 1979.",
      ],
      [
        "取總鑰後，把西井、東鐘各繞一次，回一九九九年晴天，去北門。",
        "With the key, circle each landmark once to return to clear 1999. Visit the north door.",
      ],
    ],
  }),
  mk({
    id: "sea",
    title: ["海風長廊", "The sea remembers"],
    subtitle: ["第四幅 · 第一根柱子", "PLATE IV · The first pillar"],
    intro: [
      "最後一張圖沒有繞回起點的捷徑。沿檜木柱順時針走，讀完五個年代的便箋，再把旅館最初的名字帶到海邊。",
      "The final drawing does not circle back to its beginning. Walk clockwise around the pillar, read the notes from five decades, then carry the inn’s first name to the sea.",
    ],
    mode: "log_spiral",
    branches: [branch("pillar", ["檜木主柱", "Founding pillar"])],
    rooms: [
      room(
        "study",
        ["創館書房", "Founding study"],
        110,
        100,
        false,
        ["4:0"],
        ["書房留在第一個清晨。", "The study waits at the first dawn."],
      ),
      room("photo", ["寫真室", "Photograph room"], 660, 100, false, all, [
        "五十年的海，沒有移動過。",
        "The sea has not moved in fifty years.",
      ]),
      room("store", ["道具間", "Store room"], 110, 426, true, all, [
        "量尺留在窗臺上。",
        "A measuring tape lies on the sill.",
      ]),
      room("rest", ["海側客室", "Sea room"], 660, 426, true, all, [
        "每一個名字都曾在這裡停留。",
        "Every name once rested here.",
      ]),
    ],
    memories: [
      memo(
        "sea-99",
        ["一九九九 · 最後的圖", "1999 · The last drawing"],
        [
          "「請把窗戶畫大一些。以後想起這裡，就能想起海。」",
          "“Draw the windows a little wider, so remembering this place will mean remembering the sea.”",
        ],
        357,
        310,
        "0:0",
      ),
      memo(
        "sea-89",
        ["一九八九 · 雨季", "1989 · The rainy season"],
        [
          "「屋簷又漏水了。他說，等夏天來，我們一起修。」",
          "“The eaves leak again. He says we will repair them together when summer comes.”",
        ],
        357,
        310,
        "1:0",
      ),
      memo(
        "sea-79",
        ["一九七九 · 祭典", "1979 · The festival"],
        [
          "「今晚多留一盞燈。錯過末班船的人，也該有地方回去。」",
          "“Leave one more light on. Anyone who misses the last ferry should still have somewhere to return.”",
        ],
        357,
        310,
        "2:0",
      ),
      memo(
        "sea-69",
        ["一九六九 · 海風", "1969 · The sea breeze"],
        [
          "「旅館還不大。等孩子長大，這條走廊會通到海邊。」",
          "“The inn is still small. By the time our child grows up, this corridor will reach the sea.”",
        ],
        357,
        310,
        "3:0",
      ),
      memo(
        "sea-49",
        ["一九四九 · 創館", "1949 · The first morning"],
        [
          "「今天立起第一根柱子。名字就叫潮見莊吧，讓每個人都看得到潮水。」",
          "“Today we raised the first pillar. Let us call it Shiomi-so: a place where everyone can see the tide.”",
        ],
        357,
        310,
        "4:0",
      ),
      memo(
        "nameplate",
        ["創館檜木名牌", "The first nameplate"],
        [
          "木牌還有新削的木香。五十年來，變的是房間裡的人；海一直在窗外。",
          "The nameplate smells of freshly cut wood. Over fifty years, the guests changed. The sea stayed outside the window.",
        ],
        205,
        160,
        "4:0",
        "nameplate",
      ),
    ],
    goal: { x: 864, y: 310 },
    goalSheet: "4:0",
    goalItems: ["nameplate"],
    goalNotes: ["sea-99", "sea-89", "sea-79", "sea-69", "sea-49"],
    goalName: ["海側露臺", "Sea terrace"],
    hints: [
      [
        "先讀柱子左側當前年代的便箋，再順時針繞柱。",
        "Read the note west of the pillar in this year, then circle clockwise.",
      ],
      [
        "五張便箋各在一個年代。逆向繞行可以找回漏讀的一頁。",
        "There is a note in each of five decades. Walk anticlockwise to revisit a missed page.",
      ],
      [
        "讀齊五頁，在一九四九年左上書房取名牌，再走到右側露臺。",
        "Read all five notes, collect the nameplate from the upper-left study in 1949, then visit the terrace on the right.",
      ],
    ],
  }),
  mk({
    id:'memory',title:['井與鐘的客房','Rooms between well and clock'],subtitle:['第五幅・沒有交出的兩封信','PLATE V · Two undelivered letters'],
    intro:['井邊留下給母親的信，鐘下留下給孩子的信。先繞誰，旅館就先記起誰。把兩封信帶回同一扇窗。','One letter waits by the well, another beneath the clock. The inn remembers whom you visit first. Bring both letters back to the same window.'],
    mode:'memories',branches:[branch('well',['古井','Old well'],380,0),branch('clock',['老掛鐘','Old clock'],580,1)],
    rooms:[room('mother',['母親的客房','Mother’s room'],110,100,false,['5:0'],['井先於鐘，燈便留在窗邊。','Visit the well before the clock; a lamp waits by the window.']),room('child',['孩子的客房','Child’s room'],660,100,false,['1:0'],['鐘先於井，雨鞋便留在門邊。','Visit the clock before the well; boots wait by the door.']),room('return',['歸客間','Returning room'],110,426,true,all,['兩張船票，沒有日期。','Two ferry tickets without dates.']),room('empty',['空房','Empty room'],660,426,true,all,['窗簾每年都洗得很白。','The curtains are washed every year.'])],
    memories:[memo('mother-letter',['給母親的信','A letter for Mother'],['「井水還很涼。我把燈留著，你晚一點回來也找得到。」','“The well water is still cold. I left the lamp on. You can find us even if you arrive late.”'],205,160,'5:0','mother-letter'),memo('child-letter',['給孩子的信','A letter for the child'],['「鐘停過一次。那天你沒有趕上船，我卻多留了一雙雨鞋。」','“The clock stopped once. You missed the ferry that day. I kept another pair of boots.”'],755,160,'1:0','child-letter')],
    goal:{x:864,y:310},goalSheet:'0:0',goalItems:['mother-letter','child-letter'],goalNotes:[],goalName:['同一扇窗','The same window'],
    hints:[['從井左側起步，先繞井，再繞鐘；按住 Tab 看上一頁。','Start left of the well. Circle it, then the clock. Hold Tab to see the previous page.'],['母親在井後鐘前的路上；孩子等在鐘後井前。反向繞行可退回。','Mother waits on the well-then-clock route; the child on clock-then-well. Reverse your loops to return.'],['帶齊兩封信，沿原路反向繞回一九九九年，走到右側窗邊。','Collect both letters, retrace your loops to 1999, then visit the right-hand window.']]
  }),
  mk({
    id: "veranda",
    title: ["東廊的排水閘", "The east veranda drain"],
    subtitle: ["測繪補頁・候船的地方", "SIDE DRAWING · Where we waited for the boat"],
    intro: [
      "東廊的木板泡在水裡，南端倒著一座告示架。先看看門外的掛勾。井邊那條路，還能帶你回到木廊乾爽的時候。",
      "Water sits on the east veranda, and a notice shelf has fallen across its south end. Look by the hook outside the door. The courtyard path still leads back to a time when the boards were dry.",
    ],
    mode: "cycle2",
    branches: [branch("well", ["古井", "Old well"])],
    rooms: [
      room("office", ["旅館帳房", "Inn office"], 110, 100, false, all, ["櫃子裡有一張畫到一半的排水圖。", "An unfinished drainage drawing lies in the cabinet."]),
      room("window", ["朝海客房", "Seaward room"], 660, 100, false, all, ["開窗就聞得到潮水的鹹味。", "Salt air comes in through the open window."]),
      room("linen", ["南布草間", "South linen room"], 110, 426, true, all, ["晾乾的布已收進抽屜。", "The dry linen has been put away."]),
      room("tea", ["茶間", "Tea room"], 660, 426, true, all, ["最早的一班船不等人，店裡會留一壺熱茶。", "The early boat never waits. The inn keeps a pot of tea ready."]),
    ],
    memories: [],
    eraPuzzle: {
      crank: { x: 946, y: 310 },
      sluice: { x: 946, y: 210 },
      shelf: { x: 946, y: 417 },
      floodedDeck: { x: SEASIDE.deck.x, y: 247, w: SEASIDE.deck.w, h: 13 },
      fallenShelf: { x: SEASIDE.deck.x, y: 366, w: SEASIDE.deck.w, h: 14 },
    },
    goal: { x: 859, y: 310 },
    goalSheet: "0:0",
    goalItems: [],
    goalNotes: [],
    goalName: ["東廊測繪桌", "Veranda survey desk"],
    hints: [
      ["東門外的掛勾有一道亮痕。看看舊木廊，哪裡還留著相同的磨痕。", "Something has worn the hook outside the east door bright. Look for another wear mark on the older veranda."],
      ["把較新紙頁的銅搖柄裝到舊閘。水退後，沿新圖的北廊查找掉落的鐵件。", "Fit the newer drawing’s crank to the old gate. When the water drains, look for the iron fitting on the newer north veranda."],
      ["帶鐵托角回舊圖，裝回南端的告示架。再到新圖讀候客簿，把東廊的圖留在桌上。", "Take the iron bracket back to the old shelf at the south end. Read the register on the newer drawing, then leave the veranda survey on the desk."],
    ],
  }),
];
