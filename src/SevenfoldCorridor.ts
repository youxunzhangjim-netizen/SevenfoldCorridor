import { umbrellaJournal, umbrellaName, umbrellaReaction } from "./engine/umbrella";
import {ACHIEVEMENTS,NIGHT_CLUE,emptyProgress,parseProgress,record,marks,startNight,visitNight,nightComplete,type NightRun} from './engine/achievements';
import {PERIOD_OBJECTS} from "./data/periodObjects";
import {atmosphere} from "./data/innAtmosphere";
import { furnishings, nearbyClosedDoor, nearbyFurnishing } from "./data/innDetails";
import { inside, onVeranda, SEASIDE } from "./data/innGrounds";
import { WINGS } from "./data/wings";
import { carriedEraParts, nearbyEraObject, useEraObject } from "./engine/eraPuzzle";
import {
  initial,
  move,
  nearest,
  collect,
  complete,
  canEnterWing,
  enter,
  loadSave,
  pathTo,
  ready,
} from "./engine/game";
import {
  tr,
  WORLD,
  era,
  sheetKey,
  type Lang,
  type Text,
  type State,
  type Point,
  type Wing,
} from "./engine/model";
import { Drafting } from "./render/drafting";
import { SURVEY_PLATE } from "./render/coastalPlan";
import { RyokanAudio } from "./audio/ryokan";
const q = <T extends HTMLElement = HTMLElement>(id: string) => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element: ${id}`);
  return el as T;
};
const KEY = "yfind.sevenfold.v1";
const requestedLanguage = new URLSearchParams(location.search).get("lang");
const localeOverride = requestedLanguage === "en" || requestedLanguage === "zh" ? requestedLanguage : null;
const modal = q<HTMLDialogElement>("modal"),
  body = q("modal-content"),
  canvas = q<HTMLCanvasElement>("map");
let state: State = initial(),
  preferredLanguage: Lang = "en",
  lang: Lang = localeOverride ?? preferredLanguage,
  sound = true,
  music = true,
  saved = false,
  storageError = false,
  startMessage = "",
  hints = 0,
  route: Point[] = [],
  destination: Point | null = null,
  keys = new Set<string>(),
  pointerDirection: Point | null = null,
  elapsed = 0,
  stepDistance = 0,
  last = 0,
  lastSave = 0,
  stuck = 0,
  alive = true,
  focused = true,
  onionHeld = false,
  shownWin = false,
  observer: ResizeObserver | undefined;
let progress=emptyProgress(),progressRejected=false,night:NightRun|null=null,campaign:State|null=null,campaignHints=0;
function activeWing(){return night?{...WINGS[0],title:['夜巡','Night rounds'] as Text,intro:NIGHT_CLUE,goalNotes:[],goalItems:[]}:WINGS[state.wing];}
function earn(id:string){progress=record(progress,id);if(!progressRejected)try{localStorage.setItem('sevenfold.progress.v1',JSON.stringify(progress));}catch(error){console.warn('Achievements not saved',error);}}
function restoreAchievements(){try{const raw=localStorage.getItem('sevenfold.progress.v1');progress=parseProgress(raw?JSON.parse(raw):null);}catch(error){progressRejected=true;console.warn('Achievement record retained',error);}for(const i of state.completed)earn('clear:'+i);for(const id of state.notes)earn('read:'+WINGS[state.wing].id+':'+id);}
function leaveNight(){if(campaign){state=campaign;hints=campaignHints;}night=null;campaign=null;onionHeld=false;shownWin=false;save();refresh();}
function beginNight(){if(progressRejected)return;const fresh=startNight(progress);if(!night){campaign=state;campaignHints=hints;}state=fresh.state;night=fresh.run;hints=0;onionHeld=false;shownWin=false;save();refresh();intro();}
function achievementRows(){const earned=marks(progress);for(const [id,zh,en,bodyZh,bodyEn] of ACHIEVEMENTS){const row=el('p',t(zh,en)+' · '+t(bodyZh,bodyEn)+' '+(earned[id]?t('已完成','Completed'):t('未完成','Not yet')));row.dataset.achievement=id;row.dataset.earned=String(earned[id]);}
 el('p',t('查看四件環境物件後可開啟夜巡。夜巡不提供疊影或額外提示，巡查次序可在手帳重讀；原測繪進度保留。','Discover all four objects to unlock night rounds. The overlay and extra hints are disabled; the route list stays in the journal. Your campaign drawing is retained.'));
 if(night){el('p',tr(NIGHT_CLUE,lang));el('p',t('已巡查：','Inspected: ')+night.next+' / 4');button(t('返回原測繪','Return to campaign'),()=>{leaveNight();close();});}
 else{const b=button(t('開始夜巡','Begin night rounds'),beginNight);b.id='startNightRounds';b.disabled=!earned.props;}
 if(progressRejected)button(t('重建無法讀取的成就記錄','Rebuild unreadable achievement record'),()=>confirm(t('清除無法讀取的成就記錄？','Clear the unreadable achievement record?'),()=>{progressRejected=false;progress=emptyProgress();localStorage.setItem('sevenfold.progress.v1',JSON.stringify(progress));journal();}));
}
const t = (zh: string, en: string) => (lang === "zh" ? zh : en);
const text = (id: string, s: string) => {
  const element = q(id);
  if (element.textContent !== s) element.textContent = s;
};
function save() {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({ version: 1, state:campaign??state, lang: preferredLanguage, sound, music,attemptHints:campaign?campaignHints:hints }),
    );
    storageError = false;
  } catch (e) {
    storageError = true;
    console.warn("Local save unavailable", e);
  }
  text(
    "save-state",
    storageError
      ? t("無法儲存；關閉後可能遺失進度", "Cannot save; progress may be lost when you close")
      : t("進度僅存在此瀏覽器", "Saved only in this browser"),
  );
}
function restore() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = loadSave(JSON.parse(raw), WINGS);
      state = d.state;
      preferredLanguage = d.lang;
      lang = localeOverride ?? preferredLanguage;
      sound = d.sound;
      music = d.music;hints=d.attemptHints;
      saved = true;
    }
  } catch (e) {
    startMessage = t(
      "原有進度無法讀取，已安全回到入口。",
      "The saved drawing could not be read. Starting safely at the entrance.",
    );
    console.warn("Save rejected", e);
  }
}
// Reading freezes movement but keeps the room and the object's sound alive.
let reading = false;
function empty(mode: "menu" | "reading") {
  reading = mode === "reading";
  entryView = null;
  terminalView = false;
  body.replaceChildren();
  route = [];
  destination = null;
  keys.clear();
  pointerDirection = null;
  if (!reading) audio.pause();
  if (!modal.open) modal.showModal();
}
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  value: string,
  parent: HTMLElement = body,
) {
  const n = document.createElement(tag);
  n.textContent = value;
  parent.append(n);
  return n;
}
function title(kicker: string, heading: string, mode: "menu" | "reading" = "menu") {
  empty(mode);
  if (/^\d{4}$/.test(kicker)) el("span", kicker).className = "note-year";
  el("h2", heading);
}
function button(
  label: string,
  fn: () => void,
  parent: HTMLElement = body,
  primary = false,
) {
  const b = el("button", label, parent);
  b.type = "button";
  if (primary) b.className = "primary";
  b.addEventListener("click", fn);
  return b;
}
function close() {
  if (entryReturn) { intro(entryReturn === "pause"); return; }
  keys.clear();
  pointerDirection = null;
  reading = false;
  modal.close();
  if (!document.hidden && focused) void audio.resume();
  canvas.focus({ preventScroll: true });
}
function actions() {
  const a = el("div", "");
  a.className = "dialog-actions";
  return a;
}
type EntryView = "opening" | "pause";
let hasEntered = false;
let entryView: EntryView | null = null;
let terminalView = false;
let entryReturn: EntryView | null = null;
function intro(paused = false) {
  const w = activeWing();
  const view = paused ? "pause" : "opening";
  title(paused ? "" : tr(w.subtitle, lang), paused ? t("暫停", "Paused") : tr(w.title, lang));
  entryView = view;
  entryReturn = null;
  if (!paused) {
    el("p", tr(w.intro, lang));
    if (startMessage) el("p", startMessage);
    el(
      "p",
      t(
        "圖上拿著手帳的人就是你。用方向鍵、WASD 或點按地板移動；走近朱紅紙條或門，按 E 或空白鍵互動。",
        "You are the surveyor carrying a notebook. Move with the arrow keys, WASD or a tap on the floor. Approach a red-edged note or door, then press E or Space.",
      ),
    );
  }
  const a = actions();
  a.classList.add("entry-actions");
  const resume = () => {
    hasEntered = true;
    entryView = null;
    entryReturn = null;
    close();
    void audio.unlock();
  };
  if (saved || hasEntered || night) {
    const buttonToResume = button(t("繼續遊戲", "Continue"), resume, a, true);
    buttonToResume.id = "entryContinue";
    if (paused) {
      buttonToResume.setAttribute("aria-keyshortcuts", "Escape");
      buttonToResume.focus();
    }
  }
  button(t("新遊戲", "New game"), () => {
    if (!saved && !hasEntered) { resume(); return; }
    entryReturn = view;
    confirm(t("重新走進第一天的旅館？已取得的成就會保留。", "Begin the first day again? Earned achievements will stay."), () => {
      night = null;
      campaign = null;
      state = initial();
      hints = 0;
      shownWin = false;
      onionHeld = false;
      save();
      refresh();
      resume();
    }, t("新遊戲", "New game"));
  }, a, !saved && !hasEntered).id = "entryNew";
  button(t("設定", "Settings"), () => { entryReturn = view; settings(); }, a).id = "entrySettings";
  button(t("成就", "Achievements"), () => {
    entryReturn = view;
    title("", t("成就", "Achievements"));
    achievementRows();
    button(t("返回", "Back"), close, actions());
  }, a).id = "entryAchievements";
}
function help() {
  title(
    t("測繪員的小冊", "THE SURVEYOR’S NOTES"),
    t("探索旅館", "Exploring the inn"),
  );
  el(
    "p",
    t(
      "① 移動：方向鍵、WASD，或點按想去的地板。手機也有方向按鈕，右下角可縮放。\n② 閱讀：走近朱紅紙條，按 E、空白鍵或「閱讀／開門」。讀過的信會在圖上攤開。也能查門、打水、泡茶或修理東廊物件。\n③ 紙頁：繞過庭院中央的古井或燈籠，觀察年份改變。順向和反向都能走；院子本身不能穿過。\n④ 開門：找到當前年代可以進入的房間，帶上物件到出口。門上的 × 表示它在這一頁關著。\n⑤ 提示：需要時再按「需要一點提示」，會逐步說得更具體。",
      "① Move with arrows, WASD or a tap on the floor. Touch controls and zoom are also available.\n② Approach a red-edged note; press E, Space or Read / open. Letters stay open on the map once you read them. You can check doors, draw water, brew tea or repair fittings on the east veranda with the same action.\n③ Circle a courtyard landmark and watch the paper year change. You can walk in either direction; the courtyard cannot be crossed.\n④ Visit rooms that open in this year and bring the required objects to the exit. An × marks a closed door.\n⑤ Ask for a hint whenever you need one. Each hint is more specific.",
    ),
  );
  el(
    "p",
    t(
      "R：重走本幕　M：靜音　Esc：暫停、繼續或關閉手帳\n開啟手帳、切換分頁或離開畫面時會暫停。進度只保存在這台裝置的此瀏覽器；沒有帳號、雲端上傳或追蹤。",
      "R: restart this wing · M: mute · Esc: pause, resume or close notes\nThe game pauses while a panel is open or the tab is hidden. Progress stays in this browser on this device. No account, cloud uploads or tracking.",
    ),
  );
  achievementRows();
  button(t("回到圖上", "Return to the drawing"), close, actions(), true);
}
function journal() {
  title(
    t("潮見莊 · 測繪手帳", "SHIOMI-SO · FIELD JOURNAL"),
    t("測繪手帳", "Field journal"),
  );
  const w = activeWing();
  const findings = umbrellaJournal(state.umbrella);
  if (findings.length) {
    el("h3", tr(umbrellaName, lang));
    for (const note of findings) el("p", tr(note, lang));
  }
  if (!state.notes.length && !findings.length)
    el(
      "p",
      t(
        "還沒有讀過的便箋。先走近庭院邊的信。",
        "No notes yet. Approach the letter beside the courtyard.",
      ),
    );
  for (const m of w.memories.filter((m) => state.notes.includes(m.id))) {
    el("h3", tr(m.name, lang));
    el("p", tr(m.body, lang));
  }
  achievementRows();
  button(t("回到圖上", "Return to the drawing"), close, actions(), true);
}
function settings() {
  title("SEVENFOLD CORRIDOR", t("隨身設定", "Preferences"));
  const setting = (
    label: string,
    checked: boolean,
    fn: (on: boolean) => void,
  ) => {
    const row = el("label", "");
    row.className = "setting";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = checked;
    row.append(input);
    el("span", label, row);
    input.addEventListener("change", () => fn(input.checked));
  };
  setting(t("環境聲與音效", "Ambience and sound effects"), sound, (on) => {
    sound = on;
    void audio.configure(sound, music);
    save();
  });
  setting(t("材質細節","Material detail"),render.graphicsQuality,(on)=>{render.graphicsQuality=on;});
  setting(t("鋼琴配樂", "Piano soundtrack"), music, (on) => {
    music = on;
    void audio.configure(sound, music);
    save();
  });
  el(
    "p",
    t(
      "配樂：Scott Buckley〈Childhood〉。聲音只會在你開始遊戲後播放。關閉分頁或打開手帳時暫停。",
      "Music: Childhood by Scott Buckley. Sound begins only after you start playing, and pauses when the tab is hidden or a panel opens.",
    ),
  );
  const offlineLink = document.querySelector<HTMLAnchorElement>("footer .offline-download");
  if (offlineLink && location.protocol !== "file:") q("modal-content").append(offlineLink.cloneNode(true));
  const a = actions();
  button(t("重走本幕", "Restart this wing"), restart, a);
  button(
    t("清除全部進度", "Erase all progress"),
    () =>
      confirm(
        t(
          "清除這個瀏覽器的全部測繪進度？",
          "Erase all surveying progress in this browser?",
        ),
        () => {
          if(night)leaveNight();state = initial();progress=emptyProgress();progressRejected=false;
          try{localStorage.setItem("sevenfold.progress.v1",JSON.stringify(progress));}catch(error){progressRejected=true;console.warn("Achievement reset could not be saved",error);}
          hints = 0;
          shownWin = false;
          saved = false;
          save();
          refresh();
          intro();
        },
        t("清除全部進度", "Erase all progress"),
      ),
    a,
  );
  button(t("返回", "Return"), close, a, true);
}
function confirm(message: string, fn: () => void, actionLabel = t("重走本幕", "Restart this wing")) {
  title(t("確認", "PLEASE CONFIRM"), message);
  el(
    "p",
    t("這會取代已儲存的進度，無法復原。", "This replaces your saved progress and cannot be undone."),
  );
  const a = actions();
  button(t("取消", "Cancel"), close, a);
  button(actionLabel, fn, a, true);
}
function restart() {
  if(night){beginNight();return;}
  confirm(t("重新測繪這一幕？", "Survey this wing again?"), () => {
    state = enter(state, state.wing, activeWing());
    shownWin = false;
    hints = 0;
    save();
    refresh();
    intro();
  });
}
function chapters() {
  if(night){journal();return;}
  title(
    t("五幅最後的圖", "FIVE FINAL DRAWINGS"),
    t("測繪目錄", "Survey index"),
  );
  WINGS.forEach((w, i) => {
    const row = el("div", "");
    row.className = "chapter-row";
    row.dataset.chapter = w.id;
    el("span", w.eraPuzzle ? t("補頁 · ", "Supplement · ") + tr(w.title, lang) : (i + 1) + " / " + tr(w.title, lang), row);
    const unlocked = canEnterWing(state, i, WINGS);
    const b = button(
      state.completed.includes(i) ? t("重訪", "Revisit") : t("進入", "Enter"),
      () => {
        if (i === state.wing) {
          close();
          return;
        }
        confirm(
          t(
            "切換這一幕，並保存新的起點？",
            "Switch wings and save at the new entrance?",
          ),
          () => {
            q("field-panel").classList.remove("expanded");
            state = enter(state, i, w);
            shownWin = false;
            hints = 0;
            save();
            refresh();
            intro();
          },
          t("切換章節", "Switch wings"),
        );
      },
      row,
    );
    b.disabled = !unlocked;
  });
  button(t("返回", "Return"), close, actions(), true);
}
function win() {
  shownWin = true;
  const wing = activeWing();
  const final = wing.id === "memory";
  const side = !!wing.eraPuzzle;
  const archive = final || side;
  title(
    t("測繪完成", "DRAWING COMPLETE"),
    final
      ? t("海一直都在", "The sea has always been here")
      : side ? t("東廊的圖可以留下了", "The veranda drawing can stay")
      : t("這一幅，可以留下了", "This drawing can stay"),
  );
  terminalView = true;
  el(
    "p",
    final
      ? t(
          "你把兩封信並排放在窗邊。晨光照過母親與孩子住過的客房，海風翻動最後一頁。\n\n旅館會消失，走過這裡的人不會。",
          "You place the two letters side by side. Dawn reaches the rooms where mother and child stayed; a sea breeze turns the final page.\n\nThe inn will be gone. The lives that passed through it remain.",
        )
      : state.umbrella === "signed" ? t(
          "你把銅鑰交回櫃檯。抽屜裡有一張褪色的照片，母女倆擠在同一把紅傘底下。照片背面寫著「趕上了」。",
          "You return the key. In the till is a faded photograph of a mother and daughter under one red umbrella. On the back, two words in pencil. “Made it.”",
        )
      : side ? t(
          "你把候客簿留在修好的告示架上。雨水流進石溝，木廊留出一條乾路。趕早船的人還能在這裡坐一坐。",
          "You leave the register on the restored shelf. Rain runs down the stone channel, leaving the boards dry. There’s still a place to sit while waiting for the early boat.",
        )
      : t(
          "物件回到了它等待的那一天。收好這張圖，下一條走廊仍留著未說完的話。",
          "The keepsake has reached the day that waited for it. Fold this drawing away; another corridor still holds an unfinished conversation.",
        ),
  );
  el(
    "p",
    t(
      "可以先關閉這一頁，留在當前景色裡。",
      "You may close this page and linger in the scene.",
    ),
  );
  if (!archive && state.wing === 0 && !state.completed.some(index => WINGS[index].eraPuzzle)) {
    el("p", t("東廊補頁已放進測繪目錄。", "The east veranda supplement is now in the Survey index."));
  }
  const a = actions();
  button(t("留下看海", "Stay a little longer"), close, a);
  button(
    archive
      ? t("測繪目錄", "Survey index")
      : t("走向下一幕", "Enter the next wing"),
    () => {
      if (archive) {
        chapters();
        return;
      }
      state = enter(state, state.wing + 1, WINGS[state.wing + 1]);
      hints = 0;
      shownWin = false;
      save();
      refresh();
      intro();
    },
    a,
    true,
  );
}

const propsByWing = WINGS.map(furnishings);
const nightDetails = propsByWing[0].filter(detail => detail.id !== "stand");
const currentDetails = () => night ? nightDetails : propsByWing[state.wing];
let nearbyReply: { words: Text; wing: number; sheet: string; at: Point; expires: number } | undefined;
let outside = false;

function respond(words: Text) {
  nearbyReply = { words, wing: state.wing, sheet: sheetKey(state.sheet), at: state.pos, expires: last + 3600 };
  updateNearby();
}

function animateProp(id: string) {
  render.activeProp = id;
  render.propTime = last / 1000;
}

function periodObject() {
  return PERIOD_OBJECTS.find(p => Math.hypot(p.x - state.pos.x, p.y - state.pos.y) < 43);
}

let lastExposure = 0;
function exposureAt(w: Wing, pos: Point) {
  if (w.rooms.some(room => inside(pos,room))) return -1;
  const distance = Math.hypot(pos.x - SEASIDE.deck.x, pos.y - (SEASIDE.threshold.y + SEASIDE.threshold.h / 2));
  return Math.round(Math.max(0,1-distance/185)*10)/10;
}
function updateAcoustics(w: Wing) {
  const { weather, year } = atmosphere(w.mode, state.sheet);
  outside = onVeranda(state.pos);
  lastExposure = exposureAt(w,state.pos);
  audio.scene(weather, year, w.branches.some(b => b.kind === "clock"), outside, lastExposure);
  canvas.dataset.area = outside ? "veranda" : "inn";
}

function interact() {
  if (modal.open) return;
  if (state.finished) {
    win();
    return;
  }
  const w = activeWing();
  const repair = nearbyEraObject(state, w);
  if (repair) {
    const result = useEraObject(state, w, repair.id);
    if (!result) return;
    const changed = state !== result.state;
    state = result.state;
    if (changed) {
      save();
      animateProp(repair.id);
      if (repair.id === "sluice") audio.object("well");
      else if (!result.note) audio.cue("pickup");
      refresh();
    }
    if (result.note) {
      title(String(era(w.mode, state.sheet)), tr(repair.label, lang), "reading");
      audio.object("ledger");
      el("p", tr(result.note, lang));
      button(t("收好，繼續走", "Close and keep walking"), close, actions(), true);
    } else {
      if (!changed) audio.cue("locked");
      respond(result.response);
    }
    return;
  }
  const prop = periodObject();
  if (prop) {
    earn("prop:" + prop.id);
    if (night) {
      night = visitNight(night, prop.id, sheetKey(state.sheet));
      canvas.dataset.nightStep = String(night.next);
      text("hint-text", tr(NIGHT_CLUE, lang));
    }
    animateProp(prop.id);
    audio.object(prop.id);
    return;
  }
  const m = nearest(state, w);
  if (m) {
    if (m.needs && !state.items.includes(m.needs)) {
      title(tr(m.name, lang), t("鎖還沒有打開", "Still locked"), "reading");
      el(
        "p",
        w.id === "lantern"
          ? t(
              "漆盒要用南布草間的發條鑰打開。",
              "The box needs the winding key from the south linen room.",
            )
          : t(
              "櫃子的凹痕，像是在等雨傘間的銅片。",
              "The cabinet’s notches match the plate in the umbrella alcove.",
            ),
      );
      audio.cue("locked");
    } else {
      state = collect(state, w, m.id);earn('read:'+w.id+':'+m.id);
      audio.cue("pickup");
      title(String(era(w.mode, state.sheet)), tr(m.name, lang), "reading");
      el("p", tr(m.body, lang));
      save();
    }
    button(t("收好，繼續走", "Close and keep walking"), close, actions(), true);
    refresh();
    return;
  }
  if (Math.hypot(state.pos.x - w.goal.x, state.pos.y - w.goal.y) < 43) {
    if(night){if(nightComplete(night,state)){earn('night');leaveNight();title('',t('夜巡完成','Night rounds complete'));el('p',t('四處都已巡查，原來的測繪圖已放回桌上。','All four stops are checked. Your campaign drawing is back on the desk.'));button(t('繼續測繪','Continue surveying'),close,actions(),true);}else{title('',t('巡查還沒結束','The rounds are unfinished'));el('p',tr(NIGHT_CLUE,lang));el('p',t('已巡查：','Inspected: ')+night.next+' / 4');button(t('繼續走','Keep walking'),close,actions(),true);}return;}
    const next = complete(state, w);
    if (next.finished) {
      state = next;earn('clear:'+state.wing);if(hints===0)earn('clean:'+state.wing);
      audio.cue("win");
      save();
      refresh();
      setTimeout(() => {
        if (!shownWin && state.finished) win();
      }, 800);
    } else {
      audio.cue("locked");
      title(
        tr(w.goalName, lang),
        t("還有一件事沒完成", "Something still waits"),
        "reading",
      );
      const correctPage = sheetKey(state.sheet) === w.goalSheet;
      const repair = w.eraPuzzle && correctPage;
      el("p", repair
        ? t("先讓東廊的水退去、把告示架固定好，並讀完架上的候客簿。", "Clear the water, secure the notice shelf and read the register before filing this drawing.")
        : correctPage
          ? t("這一頁還有未歸位的物件或未讀的便箋。", "A keepsake or a note is still missing on this page.")
          : t("門牌上的日期和這張圖對不上。", "The date on the doorplate belongs to another page."));

      if (w.goalNotes.length)
        el(
          "p",
          t(
            `五個年代的便箋：${w.goalNotes.filter((n) => state.notes.includes(n)).length} / 5`,
            `Notes from five decades: ${w.goalNotes.filter((n) => state.notes.includes(n)).length} / 5`,
          ),
        );
      button(t("再去看看", "Look again"), close, actions(), true);
    }
    return;
  }
  const door = nearbyClosedDoor(state, w);
  if (door) {
    audio.cue("locked");
    respond(door.description);
    return;
  }
  const furnishing = nearbyFurnishing(state, currentDetails());
  if (furnishing) {
    animateProp(furnishing.id);
    const effect = umbrellaReaction(state, w, currentDetails());
    if (effect && !night) {
      const changed = state.umbrella !== effect.next;
      if (changed) {
        state = { ...state, umbrella: effect.next };
        if (state.umbrella === "signed") earn("umbrella");
        save();
        refresh();
      }
      audio.object(effect.sound);
      if (effect.next === "hung" && changed) audio.ferry();
      if (effect.page) {
        title(String(era(w.mode,state.sheet)), tr(effect.page,lang), "reading");
        el("p",tr(effect.words,lang));
        button(t("記在手帳", "Keep in journal"), close, actions(), true);
      } else respond(effect.words);
    } else {
      audio.object(furnishing.id);
      respond(furnishing.response);
    }
    return;
  }
  respond(["走近信件、門或身邊的物件再互動。", "Move closer to a letter, door or furnishing."]);
}
function credits() {
  title(
    t("素材與製作", "MATERIALS & CREDITS"),
    t("素材與製作", "Materials and credits"),
  );
  el(
    "p",
    t(
      "遊戲設計與程式：又尋數位工作室 YFind Digital Studio。配音尚未加入。",
      "Game design and code: YFind Digital Studio. No voice-over is included.",
    ),
  );
  const links: [string, string][] = [
    [
      "“Childhood” by Scott Buckley — CC BY 4.0. Complete composition; re-encoded, played at reduced volume.",
      "https://www.scottbuckley.com.au/library/childhood/",
    ],
    [
      "Creative Commons Attribution 4.0",
      "https://creativecommons.org/licenses/by/4.0/",
    ],
    [
      "Sea: Waves — DenisChardonnet / BigSoundBank · CC0",
      "https://bigsoundbank.com/sea-waves-s0266.html",
    ],
    [
      "Rain, clock, paper, pouring water and splashes — Joseph SARDIN / BigSoundBank · CC0",
      "https://bigsoundbank.com/",
    ],
    [
      "Tatami Mat — Charlotte Baglioni / Poly Haven · CC0",
      "https://polyhaven.com/a/tatami_mat",
    ],
    [
      "Wood Floor — Dimitrios Savva / Poly Haven · CC0",
      "https://polyhaven.com/a/wood_floor",
    ],
  ];
  for (const [name, url] of links) {
    const p = el("p", "");
    p.className = "credit";
    const a = el("a", name, p);
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
  }
  el(
    "p",
    "Noto Serif TC · Cormorant · IBM Plex Mono — SIL Open Font License 1.1.",
  );
  el(
    "p",
    t(
      "實錄聲音依情境重新混合，並非在虛構旅館現場錄製。材質縮圖與調色；腳步與鐘聲採用 Kenney 音效，提示音由程式合成。若分享遊戲影片，請在說明中保留 Scott Buckley 的配樂署名與授權連結。",
      "Field recordings are adapted for this fictional inn, not recordings from its location. Textures are resized and tinted. Footsteps and bell sounds use Kenney samples. Other cues are synthesized. When sharing gameplay videos, include Scott Buckley’s music credit and license link in the description.",
    ),
  );
  button(t("返回", "Return"), close, actions(), true);
}
function refresh() {
  (q('hint') as HTMLButtonElement).disabled=!!night;(q('blueprint') as HTMLButtonElement).disabled=!!night;canvas.dataset.night=String(!!night);
  const w = activeWing();
  document.documentElement.lang = lang === "zh" ? "zh-Hant" : "en";
  text("brand", t("回廊七日", "Sevenfold Corridor"));
  for (const [id, zh, en] of [
    ["journal", "手帳", "Journal"],
    ["blueprint",matchMedia("(pointer: coarse)").matches ? "疊影" : "疊影 · Tab",matchMedia("(pointer: coarse)").matches ? "Trace" : "Trace · Tab"],
    ["field-notes","圖框","Field notes"],
    ["help", "說明", "Guide"],
    ["settings", "設定", "Settings"],
    ["credits", "素材鳴謝", "Credits"],
    ["report", "回報問題", "Report"],
    ["paper-label", "當前紙頁", "Current paper"],
    ["objective-label", "這一幅的委託", "The commission"],
    ["pocket-label", "隨身物件", "Keepsakes"],
    ["chapters", "測繪目錄", "Survey index"],
    ["hint", "需要一點提示", "A little hint"],
    ["zoom-in", "放大", "Closer"],
    ["zoom-out", "縮小", "Wider"],
  ] as const)
    text(id, t(zh, en));
  text("language", t("EN", "繁中"));
  q("language").setAttribute("aria-label", t("切換為英文", "Switch to Traditional Chinese"));
  q("home").setAttribute("aria-label", t("遊戲說明", "Game guide"));
  canvas.setAttribute("aria-label", t("旅館平面圖，方向鍵移動，E 互動", "Inn floor plan. Use the arrow keys to move and E to interact."));
  text("chapter", tr(w.subtitle, lang));
  text("wing-title", tr(w.title, lang));
  text(
    "survey-stamp",
    state.finished ? t("已歸檔", "SURVEYED") : t("測繪中", "FIELD NOTES"),
  );
  const {year, weather} = atmosphere(w.mode, state.sheet);
  text("year", String(year));
  text(
    "weather",
    weather === "rain"
      ? t("簷下的雨", "Rain on the eaves")
      : weather === "overcast"
        ? t("窗外陰天", "Overcast")
        : year === 1949
          ? t("創館清晨", "The first dawn")
          : t("海風與暮色", "Sea breeze & evening"),
  );
  canvas.dataset.weather = weather;
  text("objective", tr(w.intro, lang));
  text("hint-text", night?tr(NIGHT_CLUE,lang):hints ? tr(w.hints[Math.min(hints - 1, 2)], lang) : "");
  const names = w.memories
    .filter(m => m.item && state.items.includes(m.item))
    .map(m => m.name);
  names.push(...carriedEraParts(state, w));
  if (state.umbrella === "carried") names.push(umbrellaName);
  text(
    "items",
    names.length ? names.map(name => tr(name, lang)).join(" / ")
      : t("口袋裡還沒有物件。", "Your pockets are empty."),
  );
  const surveyed = state.completed.filter(index => !WINGS[index].eraPuzzle).length;
  text(
    "progress",
    w.eraPuzzle
      ? state.finished ? t("補頁已歸檔", "Supplement filed") : t("東廊補頁", "Veranda supplement")
      : surveyed + " / " + WINGS.filter(wing => !wing.eraPuzzle).length + " · " + t("已完成", "surveyed"),
  );
  text(
    "touch-tip",
    t(
      "點按地板走路，靠近紙條再閱讀。可縮放查看整張圖。",
      "Tap the floor to walk; approach a note to read. Zoom out for the whole plan.",
    ),
  );
  canvas.setAttribute(
    "aria-label",
    t(
      "旅館平面圖。方向鍵移動，E 與附近的信件、門和物件互動。",
      "Inn floorplan. Arrow keys to move; E to interact with nearby notes, doors and objects.",
    ),
  );
  q("home").setAttribute("aria-label", t("遊戲說明", "Game guide"));
  q("papers").replaceChildren();
  const rows =
    w.mode === "dual2x2"
      ? [
          [0, 0],
          [0, 1],
          [1, 0],
          [1, 1],
        ]
      : Array.from(
          { length: w.mode === "cycle2" ? 2 : w.mode === "cycle3" ? 3 : w.mode==="memories"?6:5 },
          (_, i) => [i, 0],
        );
  for (const [b0, b1] of rows) {
    const s = { b0, b1 };
    const label =
      String(era(w.mode, s)).slice(2) +
      (w.mode === "dual2x2" ? (b1 ? t("雨", " R") : t("晴", " C")) : "");
    const a = el("span", label, q("papers"));
    a.tabIndex=0;const notes=w.memories.filter(m=>m.sheet===sheetKey(s)&&state.notes.includes(m.id));a.title=notes.map(m=>tr(m.name,lang)+'\n'+tr(m.body,lang)).join('\n\n')||label;a.setAttribute('aria-label',a.title);
    a.className =
      "paper" + (sheetKey(s) === sheetKey(state.sheet) ? " active" : "");
    if (sheetKey(s) === sheetKey(state.sheet))
      a.setAttribute("aria-current", "true");
  }
  updateAcoustics(w);
  updateNearby();
}
function updateNearby() {
  const w = activeWing();
  const repair = nearbyEraObject(state, w);
  const prop = periodObject();
  const letter = nearest(state, w);
  const exit = Math.hypot(state.pos.x - w.goal.x, state.pos.y - w.goal.y) < 43;
  const door = nearbyClosedDoor(state, w);
  const furnishing = nearbyFurnishing(state, currentDetails());
  const effect = furnishing && !night ? umbrellaReaction(state,w,currentDetails()) : undefined;
  const button = q<HTMLButtonElement>("interact");
  const action = state.finished ? t("完成頁", "Completion")
    : repair ? tr(repair.action, lang)
    : prop ? t("輕觸", "Touch")
    : letter ? t("閱讀", "Read")
    : exit ? t("開門", "Open")
    : door ? t("檢查", "Check")
    : effect ? tr(effect.action,lang)
    : furnishing ? tr(furnishing.action, lang)
    : t("互動", "Interact");
  const label = state.finished ? t("這一幕已完成，可以繼續停留。", "This wing is complete. You may linger.")
    : repair ? tr(repair.label, lang)
    : prop ? tr(prop.name, lang)
    : letter ? tr(letter.name, lang)
    : exit ? tr(w.goalName, lang)
    : door ? tr(door.name, lang)
    : effect ? tr(effect.label,lang)
    : furnishing ? tr(furnishing.label, lang)
    : state.umbrella === "carried" ? (state.sheet.b0 === 1
      ? t("傘尖還在滴水。", "Water drips from the tip.")
      : t("雨停了。銅鉤已經生鏽。", "The rain has stopped. The hook is rusted shut."))
    : outside ? t("木廊通往欄杆，石岸在下方。", "The veranda leads to the railing above the seawall.")
    : w.id === "well" && !night && !state.notes.length
      ? t("井的左邊有封信。", "A letter lies to the left of the well.") : "";
  const reply = nearbyReply;
  const keepReply = reply && reply.wing === state.wing && reply.sheet === sheetKey(state.sheet)
    && reply.expires >= last && Math.hypot(reply.at.x - state.pos.x, reply.at.y - state.pos.y) < 26;
  text("nearby", keepReply ? tr(reply.words, lang) : label);
  text("interact", state.finished || matchMedia("(pointer: coarse)").matches ? action : action + " · E");
  button.disabled = !state.finished && !repair && !prop && !letter && !exit && !door && !furnishing;
  canvas.dataset.position = `${state.pos.x.toFixed(2)},${state.pos.y.toFixed(2)}`;
  canvas.dataset.sheet = sheetKey(state.sheet);
  canvas.dataset.wing = String(state.wing);
  canvas.dataset.umbrella = state.umbrella;
  if (w.eraPuzzle) {
    canvas.dataset.repairCrank = state.eraWork.crank;
    canvas.dataset.repairBracket = state.eraWork.bracket;
    canvas.dataset.repairRegister = String(state.eraWork.readRegister);
  } else {
    delete canvas.dataset.repairCrank;
    delete canvas.dataset.repairBracket;
    delete canvas.dataset.repairRegister;
  }
}
const audio = new RyokanAudio((message) => {
  console.warn("Audio", message);
  text(
    "save-state",
    t("音訊未能播放；遊戲仍可繼續。", "Audio unavailable; you can still play."),
  );
});
let render: Drafting;
function fail(error: unknown) {
  alive = false;
  audio.pause();
  q("app").hidden = true;
  q("error-boundary").hidden = false;
  text("error-message", error instanceof Error ? error.message : String(error));
  console.error("ErrorBoundary", error);
}
function frame(time: number) {
  if (!alive) return;
  try {
    const dt = Math.min(0.05, Math.max(0, (time - last) / 1000));
    last = time;
    const w = activeWing();
    if (!modal.open && !document.hidden && focused && !state.finished) {
      elapsed += dt;
      state.seconds += dt;
      let dir = pointerDirection ?? {
        x:
          (keys.has("d") || keys.has("arrowright") ? 1 : 0) -
          (keys.has("a") || keys.has("arrowleft") ? 1 : 0),
        y:
          (keys.has("s") || keys.has("arrowdown") ? 1 : 0) -
          (keys.has("w") || keys.has("arrowup") ? 1 : 0),
      };
      if (dir.x || dir.y) {
        route = [];
        destination = null;
      } else if (route.length) {
        let next = route[0];
        if (Math.hypot(next.x - state.pos.x, next.y - state.pos.y) < .03) {
          route.shift();
          next = route[0];
        }
        if (next) dir = { x: next.x - state.pos.x, y: next.y - state.pos.y };
      }
      const stepTime=route.length?Math.min(dt,Math.hypot(dir.x,dir.y)/WORLD.speed):dt;
      const result = move(state, w, dir, stepTime);
      if(result.shifted)render.previousSheet={...state.sheet};
      state = result.state;
      if (result.moved && (onVeranda(state.pos) !== outside || lastExposure !== exposureAt(w,state.pos))) updateAcoustics(w);
      stepDistance += result.moved;
      if (stepDistance > 32) {
        const surface = outside ? "veranda" : w.rooms.some(room => inside(state.pos, room)) ? "tatami" : "wood";
        audio.cue("step", surface);
        stepDistance = 0;
      }
      if (result.shifted) {
        audio.cue("turn");
        if (destination) route = pathTo(state, w, destination);
        refresh();
        save();
      }
      if ((dir.x || dir.y) && result.moved < 0.1) {
        stuck += dt;
        if (stuck > 0.3) {
          route = [];
          destination = null;
          stuck = 0;
        }
      } else stuck = 0;
      if (time - lastSave > 2500) {
        save();
        lastSave = time;
      }
      updateNearby();
    }
    render.render(state, w, lang, time / 1000, route, currentDetails(), onionHeld);
    canvas.dataset.onion=String(onionHeld);
    requestAnimationFrame(frame);
  } catch (e) {
    fail(e);
  }
}
try {
  restore();restoreAchievements();
  render = new Drafting(canvas);
  canvas.dataset.world = `${SURVEY_PLATE.w},${SURVEY_PLATE.h}`;
  // Fit the paper to the available portrait height while keeping a room,
  // its doorway and the next stretch of corridor within a single view.
  const maxZoom = 4;
  let manualZoom = false;
  function fitPaper() {
    if (manualZoom) return;
    const {width,height} = canvas.getBoundingClientRect();
    if (height <= 0 || width <= 0) return;
    const heightFit = (height / SURVEY_PLATE.h) / (width / SURVEY_PLATE.w);
    render.zoom = width < 640 && height > width
      ? Math.min(maxZoom, Math.max(1, heightFit * .98)) : 1;
  }
  fitPaper();
  audio.enabled = sound;
  audio.music = music;
  refresh();
  q("home").addEventListener("click", (e) => {
    e.preventDefault();
    intro(hasEntered && !state.finished);
  });
  q("help").onclick = help;
  q('blueprint').onclick=()=>{if(night)return;onionHeld=!onionHeld;q('blueprint').setAttribute('aria-pressed',String(onionHeld));};
  q('field-notes').onclick=()=>{q('field-panel').classList.toggle('expanded');};
  q("journal").onclick = journal;
  q("settings").onclick = settings;
  q("chapters").onclick = chapters;
  q("credits").onclick = credits;
  q("interact").onclick = interact;
  q("hint").onclick = () => {
    if(night)return;
    hints = Math.min(3, hints + 1);save();
    refresh();
  };
  q("language").onclick = () => {
    lang = lang === "zh" ? "en" : "zh";
    preferredLanguage = lang;
    if (localeOverride) {
      const url = new URL(location.href);
      url.searchParams.set("lang", lang);
      history.replaceState(null, "", url);
    }
    refresh();
    save();
  };
  q("zoom-in").onclick = () => {
    manualZoom = true;
    render.zoom = Math.min(maxZoom, render.zoom + 0.25);
  };
  q("zoom-out").onclick = () => {
    manualZoom = true;
    render.zoom = Math.max(1, render.zoom - (render.zoom > 2.5 ? 0.5 : 0.25));
  };
  function escapePanel() {
    if (entryReturn || entryView === "pause" || (!entryView && !terminalView)) close();
  }
  modal.addEventListener("cancel", e => {
    e.preventDefault();
    escapePanel();
  });
  modal.addEventListener("close", () => {
    if (!modal.open && !document.hidden && focused) void audio.resume();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      if (e.repeat) return;
      if (modal.open) escapePanel();
      else if (hasEntered && !state.finished) intro(true);
      return;
    }
    if (modal.open) return;
    if (
      ["INPUT", "TEXTAREA", "SELECT"].includes(
        (e.target as HTMLElement).tagName,
      )
    )
      return;
    const k = e.key.toLowerCase();
    if(k==='tab'&&document.activeElement===canvas){e.preventDefault();onionHeld=!night;return;}
    if (
      (k === " " || k === "enter") &&
      (e.target as HTMLElement).closest("button,a")
    )
      return;
    if (
      [
        "arrowup",
        "arrowdown",
        "arrowleft",
        "arrowright",
        "w",
        "a",
        "s",
        "d",
        " ",
        "e",
        "r",
        "m",
      ].includes(k)
    )
      e.preventDefault();
    if (k === "e" || k === " ") {
      if (!e.repeat) interact();
      return;
    }
    if (k === "r" && !e.repeat) {
      restart();
      return;
    }
    if (k === "m" && !e.repeat) {
      sound = !sound;
      void audio.configure(sound, music, true);
      save();
      return;
    }
    keys.add(k);
  });
  document.addEventListener("keyup", (e) => {keys.delete(e.key.toLowerCase());if(e.key==='Tab')onionHeld=false;});
  window.addEventListener("blur", () => {
    focused = false;onionHeld=false;
    keys.clear();
    pointerDirection = null;
    route = [];
    audio.pause();
    save();
  });
  window.addEventListener("focus", () => {
    focused = true;
    if ((!modal.open || reading) && !document.hidden) void audio.resume();
  });
  document.addEventListener("visibilitychange", () => {
    keys.clear();
    pointerDirection = null;
    if (document.hidden) {
      audio.pause();
      save();
    } else if ((!modal.open || reading) && focused) void audio.resume();
  });
  canvas.addEventListener("pointerdown", (e) => {
    if (modal.open || state.finished) return;
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    destination = render.world(e.clientX, e.clientY);
    // Stop beside the cloth. A tap on the handle must not target the solid rail.
    if (!night && activeWing().id === "well") {
      const rack = currentDetails().find(d => d.id === "stand");
      const rail = currentDetails().find(d => d.id === "rail");
      if (rack && Math.hypot(destination.x-rack.x, destination.y-rack.y) < 23)
        destination = {x:rack.x-27, y:rack.y+9};
      if (rail && Math.hypot(destination.x-rail.x, destination.y-rail.y+20) < 28)
        destination = {x:rail.x-18, y:rail.y+4};
    }
    route = pathTo(state, activeWing(), destination);
    if (!route.length && Math.hypot(destination.x-state.pos.x,destination.y-state.pos.y)>16) respond(["這裡走不通，試試旁邊的走廊。", "That spot is blocked. Try the corridor beside it."]);
    void audio.resume();
  });
  document.querySelectorAll<HTMLButtonElement>("[data-dir]").forEach((b) => {
    const directions: Record<string, Point> = {
      up: { x: 0, y: -1 },
      down: { x: 0, y: 1 },
      left: { x: -1, y: 0 },
      right: { x: 1, y: 0 },
    };
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      pointerDirection = directions[b.dataset.dir!];
      void audio.resume();
    });
    for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
      b.addEventListener(event, () => (pointerDirection = null));
  });
  if (typeof ResizeObserver !== "undefined") {
    observer = new ResizeObserver(() => {
      fitPaper();
      render.render(state, activeWing(), lang, last / 1000, route, currentDetails(), onionHeld);
    });
    observer.observe(q("blueprintFrame"));
  }
  q("reload").onclick = () => location.reload();
  q("clear-save").onclick = () => {
    try {
      localStorage.removeItem(KEY);
      location.reload();
    } catch (e) {
      text("error-message", String(e));
    }
  };
  window.addEventListener("error", (e) => fail(e.error ?? e.message));
  window.addEventListener("pagehide", () => {
    save();
    audio.destroy();
    observer?.disconnect();
  });
  intro();
  requestAnimationFrame(frame);
} catch (e) {
  fail(e);
}
