import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Art, artUrl } from '../components/Art';
import { Cursor, Pic } from './Cursor';
import { type Look } from './draw';
import { dollUrl, playerClothes, playerFace, playerKid, playerWear, useDollReady, type ViewName } from './doll';
import { IconClose, IconMenu, IconSoundOff, IconSoundOn, IconZoomIn, IconZoomOut } from '../components/Icons';
import { changeLocale, fmt, getLocale, LANGUAGE_NAMES, LOCALES, useT, type Locale } from '../i18n';
import { setAmbience, type Place as SoundPlace } from '../lib/ambience';
import { play, setSoundEnabled } from '../lib/sound';
import { useWindowSize } from '../lib/useWindowSize';
import { loadProgress, saveProgress } from '../state/progress';
import { GhostHand, type Spot } from './GhostHand';
import { ScreenGuide } from './ScreenGuide';
import { carryPic } from './useDemo';
import { Engine, loadSave, PET_NAME_MAX, portrait, seedOpen, type Hud, type Prize } from './engine';
import { KanjerEngine } from './kanjer';
import { FarmEngine } from './farm';
import { IceEngine } from './ice';
import { IsleEngine } from './isle';
import { Compost } from './Compost';
import { BeeHotel } from './BeeHotel';
import { BuildSnowman } from './BuildSnowman';
import { Slagerij } from './Slagerij';
import { Kaas } from './Kaas';
import { Melken } from './Melken';
import { Slakken } from './Slakken';
import { Market } from './Market';
import { Truck } from './Truck';
import { Sum } from './Sum';
import { StakeRead } from './StakeRead';
import { Board } from './Board';
import { IceCore } from './IceCore';
import { Albedo } from './Albedo';
import { Glass } from './Glass';
import { IceCave } from './IceCave';
import { Match } from './Match';
import { ThenNow } from './ThenNow';
import { LakeIce } from './LakeIce';
import { Logbook } from './Logbook';
import { Radio } from './Radio';
import { Race } from './Race';
import { SledRun } from './SledRun';
import { Thermo } from './Thermo';
import { Power } from './Power';
import { ISLES } from './isles';
import { WaterEngine } from './water';
import { ReefEngine } from './reef';
import { ReefScreens } from './reef/Screens';
import { WaterScreens } from './water/Screens';
import { HeightPole } from './HeightPole';
import { Meter } from './Meter';
import { DriftJam } from './DriftJam';
import { WeatherBook } from './WeatherBook';
import { Book } from './Book';
import { bookPages } from './doeboek';
import { canWearHere, CLOTHES_ISLE, dressFor, isWinterPart, loadStyle, lookOf, partOf, PRESETS, PRICES, putOn, saveStyle, WARDROBE, type Part, type Style } from './looks';
import { COLD, SEEDS, SHOPS, sellsHere, surprisePrice } from './map';
import { PuzzleRoom } from './PuzzleRoom';
import { House } from './House';
import type { Room } from './rooms';
import { SeaMap } from './SeaMap';
import { Workshop } from './Workshop';
import { WEATHERS, WX_ART } from './weather';

/** The wardrobe in parts: who you are, your hair, your clothes. */
const LOOK_TABS: { id: 'me' | 'hair' | 'clothes'; parts: Part[] }[] = [
  { id: 'me', parts: ['skin'] },
  { id: 'hair', parts: ['cut', 'hair'] },
  { id: 'clothes', parts: ['hat', 'top', 'shirt', 'bottom', 'pants'] },
];

/** Rows whose choices are pictures of the kid instead of colour dots. */
const PICTURED: Part[] = ['hat', 'cut', 'top', 'bottom'];

type ShopTab = 'fresh' | 'flowers' | 'clothes' | 'colours';
type Panel = 'book' | 'boat' | 'shop' | 'workshop' | 'puzzle' | 'house' | 'market' | 'compost' | 'hotel' | 'truck' | 'kaas' | 'melken' | 'slagerij' | 'slakken' | 'sum' | 'stake' | 'board' | 'core' | 'albedo' | 'glass' | 'cave' | 'match' | 'thennow' | 'lake' | 'race' | 'sledrun' | 'logbook' | 'radio' | 'thermo' | 'power' | 'snowman' | 'pole' | 'meter' | 'diary' | 'jam' | 'water' | 'reef' | 'look' | 'info' | 'debug' | 'name' | null;

// Testing tools (jump ahead, solve a puzzle at once). Always there while developing;
// in a built app they appear after tapping the title of the parents screen five times.
const DEBUG_KEY = 'klimaatkanjers.debug';
const debugSaved = () => {
  try {
    return localStorage.getItem(DEBUG_KEY) === '1';
  } catch {
    return false;
  }
};
/** What each island sounds like (see ambience.ts); Kanjereiland is a meadow by the sea. */
const PLACE_SOUND: Record<string, SoundPlace> = { stad: 'city', boer: 'farm', ijs: 'ice', water: 'delta', koraal: 'reef' };

/** Where the debug screen can jump to (labels are for the makers, so not in the language files). */
const JUMPS = [
  ['litter', 'Begin: afval'],
  ['trees', 'Afval klaar: bos'],
  ['wind', 'Bos klaar: windmolens'],
  ['factory', 'Windmolens klaar: kolencentrale'],
  ['done', 'Alles klaar'],
] as const;

/** The leaf coin that stands for a climate point. */
function Leaf() {
  return <Art id="point" className="leaf" />;
}

/** The island: a canvas with the game, and the buttons and texts on top of it. */
export function World({ onSwitch }: { onSwitch: () => void }) {
  useDollReady();
  const t = useT();
  const w = t.world;
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const [hud, setHud] = useState<Hud | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  /** Closing a learning screen of the Koraalzee (the same function every time, so the screen does not close itself again). */
  const closeReef = useCallback(() => setPanel(null), []);
  /** Bumped when the market customer gets a new deal with the screen still open (see FarmEngine.marketDone). */
  const [dealNo, setDealNo] = useState(0);
  /** Bumped when the puzzle room switches level, so it is drawn again. */
  const [, setLevelTick] = useState(0);
  /** An island the sea map points at when it opens. */
  const [mapHint, setMapHint] = useState<number | null>(null);
  /** The island the game started on, if it was already healthy then (see `onward`). */
  const healthyAtLaunch = useRef<number | null | undefined>(undefined);
  if (hud && healthyAtLaunch.current === undefined) healthyAtLaunch.current = hud.isles[hud.isle].health >= 100 ? hud.isle : null;
  const [onwardOff, setOnwardOff] = useState(false);
  /** On a small screen: the job whose whole checklist is open (it folds again for the next job). */
  /** On a small screen: the menu with the map, sound, zoom, the Doe-boek and the wardrobe is open. */
  const [menuOpen, setMenuOpen] = useState(false);
  /** The building the player went into (its key on this island), and what its game is. */
  const [house, setHouse] = useState<{ key: string; room: Room; plays: number } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [sound, setSound] = useState(() => loadProgress().sound);
  const [style, setStyle] = useState<Style>(loadStyle);
  /** Which part of the wardrobe is open. */
  const [lookTab, setLookTab] = useState(0);
  // Which shelf of Oma Tine's shop is open; null is the first one.
  const [shopTab, setShopTab] = useState<ShopTab | null>(null);
  const shopBody = useRef<HTMLDivElement>(null);
  const [shopNote, setShopNote] = useState('');
  /** The note says no (hands full, too few points): shown in red. */
  const [shopBad, setShopBad] = useState(false);
  /** What just came out of a surprise package, while the shop shows it. */
  const [prize, setPrize] = useState<Prize | null>(null);
  /** The animal that is getting a name, what is typed so far, and whether we came here from the animal book. */
  const [naming, setNaming] = useState<{ id: string; draft: string; fromBook: boolean } | null>(null);
  /** The island the player is on: 0 is Kanjereiland. Every island runs its own game. */
  const [at, setAt] = useState(() => loadSave().at);
  /** A boat trip that is under way, shown on the sea map. */
  const [trip, setTrip] = useState<{ from: number; to: number } | null>(null);
  /** The next island opens with the boat sailing in. */
  const arriving = useRef(false);
  const [debug, setDebug] = useState(() => import.meta.env.DEV || debugSaved());

  // The see-through hand on the island (engine demo()): once the player has stood still a moment, it shows
  // the next move, each kind once, until the child touches the screen or a key.
  const [hand, setHand] = useState<{ key: string; from: Spot; to: Spot; art?: string } | null>(null);
  const handSeen = useRef(new Set<string>());
  const busy = !!(panel || house || naming || prize || confirmReset || trip);
  useEffect(() => {
    let first: { key: string; since: number } | null = null;
    const id = window.setInterval(() => {
      const d = busy ? null : engine.current?.demo() ?? null;
      if (!d || handSeen.current.has(d.key)) {
        first = null;
        setHand(null);
        return;
      }
      const now = performance.now();
      if (first?.key !== d.key) first = { key: d.key, since: now };
      if (now - first.since >= 900) setHand((h) => (h && h.key === d.key && Math.hypot(h.to.x - d.to.x, h.to.y - d.to.y) < 8 ? h : d));
    }, 300);
    return () => window.clearInterval(id);
  }, [busy]);
  useEffect(() => {
    if (!hand) return;
    const seen = () => {
      handSeen.current.add(hand.key);
      setHand(null);
    };
    window.addEventListener('pointerdown', seen);
    window.addEventListener('keydown', seen);
    return () => {
      window.removeEventListener('pointerdown', seen);
      window.removeEventListener('keydown', seen);
    };
  }, [hand?.key]);
  const titleTaps = useRef(0);
  /** Five taps on the title of the parents screen switch the testing tools on or off. */
  const tapTitle = () => {
    titleTaps.current += 1;
    if (titleTaps.current < 5) return;
    titleTaps.current = 0;
    const next = !debug;
    setDebug(next);
    try {
      localStorage.setItem(DEBUG_KEY, next ? '1' : '0');
    } catch {
      // Without storage it just lasts until the app closes.
    }
  };
  /** Back to the screen with every player, with this game saved. */
  const switchPlayer = () => {
    play('tap');
    engine.current?.saveNow();
    onSwitch();
  };
  const firstStyle = useRef(style);
  // On a big screen everything on top of the game is enlarged, so it is not a phone layout lost in a corner.
  const { vw, vh } = useWindowSize();
  const ui = Math.max(1, Math.min(1.6, Math.min(vw, vh) / 520));
  const uiNow = useRef(ui);

  useEffect(() => {
    const onPlace = (place: Panel, animal?: string) => {
      setShopNote('');
      if (place === 'shop') setShopTab(null);
      // Just said hello to an animal: it may get a name now.
      if (place === 'name') setNaming(animal ? { id: animal, draft: '', fromBook: false } : null);
      // For a building, the second value says which one.
      if (place === 'house') {
        const info = animal ? engine.current?.roomOf(animal) : null;
        if (!info) return;
        setHouse({ key: animal!, ...info });
      }
      setPanel(place === 'name' && !animal ? null : place);
    };
    const def = ISLES[at - 1];
    const e = def?.farm
      ? new FarmEngine(canvas.current!, t, firstStyle.current, setHud, onPlace, def, at)
      : def?.ice
      ? new IceEngine(canvas.current!, t, firstStyle.current, setHud, onPlace, def, at)
      : def?.water
      ? new WaterEngine(canvas.current!, t, firstStyle.current, setHud, onPlace, def, at)
      : def?.reef
      ? new ReefEngine(canvas.current!, t, firstStyle.current, setHud, onPlace, def, at)
      : def
      ? new IsleEngine(canvas.current!, t, firstStyle.current, setHud, onPlace, def, at)
      : new KanjerEngine(canvas.current!, t, firstStyle.current, setHud, onPlace);
    engine.current = e;
    e.setUi(uiNow.current);
    // Handy while developing: lets you poke the game from the browser console.
    if (import.meta.env.DEV) (window as unknown as { __engine?: Engine }).__engine = e;
    if (import.meta.env.DEV) void import('./devbot').then((bot) => bot.installBot(() => engine.current, () => setPanel(null)));
    if (arriving.current) e.sailIn();
    arriving.current = false;
    e.start();
    return () => e.stop();
  }, [t, at]);

  useEffect(() => {
    setSoundEnabled(sound);
    saveProgress({ ...loadProgress(), sound });
  }, [sound]);

  // The sounds of the island itself (see ambience.ts): they follow the island, its weather and how healthy
  // it is, and move to the background while a screen is open on top of the island.
  const soundPlace = hud ? (hud.isle === 0 ? 'meadow' : PLACE_SOUND[ISLES[hud.isle - 1].id]) : null;
  const soundHealth = hud ? Math.round(hud.health / 10) / 10 : 0;
  const soundWeather = hud?.weather ?? 'sun';
  useEffect(() => {
    if (soundPlace) setAmbience({ place: soundPlace, weather: soundWeather, health: soundHealth, inside: panel !== null });
  }, [soundPlace, soundWeather, soundHealth, panel]);
  useEffect(() => () => setAmbience(null), []);

  // The goal and its checklist sit in the top left, over the game. When the kid walks up to them (or
  // the yellow arrow and its goal are under them, or the mouse goes there) they make way: see-through, and folded to the step at hand, so nothing on
  // the map stays hidden under them. Measured against the panel's full size, so folding it does not
  // make it spring open again.
  const sideEl = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    let full: DOMRect | null = null;
    const look = () => {
      frame = requestAnimationFrame(look);
      const el = sideEl.current;
      const c = canvas.current;
      const e = engine.current;
      if (!el || !c || !e) return;
      const tucked = el.classList.contains('is-tucked');
      if (!tucked || !full) full = el.getBoundingClientRect();
      const box = c.getBoundingClientRect();
      const { boxes, mouse } = e.hudAvoid();
      const air = 40;
      const r = { l: full.left - box.left - air, t: full.top - box.top - air, r: full.right - box.left + air, b: full.bottom - box.top + air };
      const near =
        boxes.some((k) => k.x < r.r && k.x + k.w > r.l && k.y < r.b && k.y + k.h > r.t) ||
        (mouse !== null && mouse.x < r.r - air && mouse.y < r.b - air && mouse.x > r.l + air && mouse.y > r.t + air);
      if (near !== tucked) el.classList.toggle('is-tucked', near);
    };
    frame = requestAnimationFrame(look);
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    engine.current?.setPaused(panel !== null || trip !== null);
  }, [panel, trip]);

  useEffect(() => {
    uiNow.current = ui;
    engine.current?.setUi(ui);
  }, [ui]);

  useEffect(() => {
    firstStyle.current = style;
    engine.current?.setStyle(style);
    saveStyle(style);
  }, [style]);

  // On a cold island (IJseiland) the kid wears winter clothes, and the wardrobe only offers those.
  const cold = hud ? COLD.has(hud.isle) : false;
  const worn = dressFor(style, cold);
  const wear = (part: Part, id: string) => {
    // Clothes rustle as they go on.
    play('rustle', { vol: 0.6 });
    setStyle((now) => (isWinterPart(part) ? putOn(now, id, cold) : { ...now, [part]: id }));
  };
  /** Closes the wardrobe; the very first time the story starts right after. */
  const closeLook = () => {
    engine.current?.deed('look', true);
    setPanel(null);
    setLookTab(0);
    if (hud && !hud.started) engine.current?.begin();
  };
  /** The surprise package costs more with every island the boat may sail to. */
  const surpriseCost = surprisePrice(hud ? hud.isles.reduce((last, isle, i) => (isle.open ? i : last), 0) : 0);
  /** The shop says no: your hands are full, or you do not have the points yet (it says how many are still missing). */
  const shopNo = (why: 'hands' | 'poor', price: number) => {
    play('hmm');
    const short = price - (hud?.points ?? 0);
    setShopBad(true);
    setShopNote(why === 'hands' ? w.shop.hands : short === 1 ? w.shop.poorOne : short > 1 ? fmt(w.shop.poorBy, { n: short }) : w.shop.poor);
  };
  const buySeed = (art: string) => {
    const result = engine.current?.buySeed(art);
    if (result === 'ok') {
      play('coins');
      setPanel(null);
    }
    else if (result) shopNo(result, SEEDS.find((seed) => seed.art === art)?.price ?? 0);
  };
  const buySurprise = () => {
    const result = engine.current?.buySurprise();
    if (!result) return;
    if (result === 'hands' || result === 'poor') return shopNo(result, surpriseCost);
    play('coins');
    setShopNote('');
    // Clothes go on at once, so the child sees them when the package opens.
    if (result.kind === 'clothes') setStyle((now) => ({ ...now, [partOf(result.id)]: result.id }));
    setPrize(result);
    // The cheer comes when the box pops open (see .w-gift in the styles).
    play('pop', { at: 0.9 });
    play('sparkle', { at: 0.95 });
    play('win', { at: 1.05 });
  };
  /** Done looking at the surprise: the shop closes. A plant goes along outside, clothes are already on. */
  const closePrize = () => {
    const plant = prize?.kind === 'plant';
    setPrize(null);
    if (plant) engine.current?.takeSurprise();
    setPanel(null);
  };
  const buyClothes = (id: string) => {
    if (engine.current?.buyClothes(id)) {
      setStyle((now) => putOn(now, id, cold));
      setShopBad(false);
      setShopNote(w.shop.bought);
    } else {
      shopNo('poor', PRICES[id] ?? 0);
    }
  };

  /** From the animal book: give an animal a name, or change the one it has. */
  /** The page the Doe-boek opens at again after giving an animal a name from it. */
  const [bookAt, setBookAt] = useState<number | null>(null);
  /** Opens the Doe-boek, with everything that was just done in it. */
  const openBook = () => {
    engine.current?.saveNow();
    engine.current?.bookOpened();
    open('book');
  };
  const rename = (id: string) => {
    play('tap');
    setNaming({ id, draft: hud?.names[id] ?? '', fromBook: true });
    setPanel('name');
  };
  /**
   * Leaves the naming screen. `name` is what the animal is called from now on (empty: no name);
   * without it nothing changes.
   */
  const closeNaming = (name?: string) => {
    if (!naming) return setPanel(null);
    if (name === undefined || !name.trim()) play('tap');
    if (name !== undefined) engine.current?.nameAnimal(naming.id, name);
    setPanel(naming.fromBook ? 'book' : null);
    setNaming(null);
  };

  /** The game of a later island, when that is where we are. */
  const isle = engine.current instanceof IsleEngine ? engine.current : null;
  /** Sails to another island. */
  const sail = (to: number) => {
    play('good');
    setPanel(null);
    // First you hop on board and the boat leaves; then the sea map shows the trip.
    engine.current?.depart(() => {
      engine.current?.travel(to);
      setTrip({ from: at, to });
    });
  };
  /** The boat has reached the other island: that island's game starts, with the boat sailing in. */
  const land = () => {
    if (!trip) return;
    arriving.current = true;
    setAt(trip.to);
    setTrip(null);
  };
  /** Every island: its name, and what is the matter there. */
  const isleNames = [w.boat.islands[0], ...ISLES.map((def) => t.isles[def.id])];

  const open = (next: Panel) => {
    play(next === 'book' ? 'page' : 'tap');
    setConfirmReset(false);
    setMapHint(null);
    setPanel(next);
  };
  /** The sea map, with one island already pointed at. */
  const openMap = (hint: number) => {
    open('boat');
    setMapHint(hint);
  };
  /**
   * The next island, when the game starts on an island that is already healthy and the next one
   * is open but not healthy yet. A quiet hint, once per launch: closing or using it puts it away.
   * (Healing an island while playing has its own screen with the way onwards.)
   */
  const onward = (() => {
    if (!hud || onwardOff || hud.isle !== healthyAtLaunch.current || hud.isles[hud.isle].health < 100) return null;
    const next = hud.isle + 1;
    return next < hud.isles.length && hud.isles[next].open && hud.isles[next].health < 100 ? next : null;
  })();
  const mood = hud?.weather === 'heat' ? 'hot' : !hud || hud.health < 50 ? 'sad' : 'happy';
  const name = style.name.trim() || w.wardrobe.noName;
  const action = hud?.action;
  const speaker = hud?.dialog?.who;

  // The message has its own place on the screen, but the action button goes wherever the thing is.
  // When they would cover each other, the message moves to just above the button (or below it
  // when there is no room above), so it reads as the button's answer.
  const toastEl = useRef<HTMLDivElement>(null);
  const actEl = useRef<HTMLDivElement>(null);
  // A long label ("Praat met Boer Bram") can stick out past the edge of the screen: slide the button
  // back in, while its little pointer stays on the thing it is about.
  useLayoutEffect(() => {
    const button = actEl.current?.querySelector<HTMLElement>('.w-action');
    if (!button) return;
    button.style.translate = '';
    const r = button.getBoundingClientRect();
    const box = actEl.current!.offsetParent?.getBoundingClientRect();
    if (!box) return;
    const edge = 8 * ui;
    const shift = r.left < box.left + edge ? box.left + edge - r.left : r.right > box.right - edge ? box.right - edge - r.right : 0;
    if (shift) button.style.translate = `${shift / ui}px 0`;
  }, [action?.x, action?.label, ui]);
  const toastShift = useRef(0); // in screen pixels
  const toastWas = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const el = toastEl.current;
    // Every new message is a new element, which starts where messages normally are.
    if (el !== toastWas.current) toastShift.current = 0;
    toastWas.current = el;
    if (!el) return;
    const button = actEl.current?.querySelector('.w-action');
    let shift = 0;
    if (button) {
      const r = el.getBoundingClientRect();
      const top = r.top - toastShift.current;
      const bottom = r.bottom - toastShift.current;
      const b = button.getBoundingClientRect();
      const gap = 10 * ui;
      if (top < b.bottom + gap && bottom > b.top - gap && r.left < b.right && r.right > b.left) {
        const room = (el.offsetParent?.getBoundingClientRect().top ?? 0) + 8;
        const up = b.top - gap - bottom;
        shift = top + up >= room ? up : b.bottom + gap - top;
      }
    }
    if (shift !== toastShift.current) {
      toastShift.current = shift;
      el.style.translate = shift ? `0 ${shift / ui}px` : '';
    }
  });

  // A colour for the hair, shirt or trousers: the tile shows the colour itself too, as in the wardrobe.
  const colourOf = (id: string) => {
    const part = partOf(id);
    return part === 'hair' || part === 'shirt' || part === 'pants' ? WARDROBE[part].find((o) => o.id === id)!.colour : undefined;
  };
  // Which shop picture (public/art/wear-*.webp) shows a piece, and the colour its grey fabric takes:
  // a cap its own colour, a top the kid's shirt colour, dungarees the trouser colour.
  const wearPic = (id: string) => {
    const part = partOf(id);
    const opt = WARDROBE[part].find((o) => o.id === id)!;
    const look = lookOf(worn);
    if (part === 'hair') return playerFace(lookOf({ ...worn, hair: id, hat: 'hat-none' }));
    if (part === 'shirt') return playerWear('wear-tee', opt.colour);
    if (part === 'pants') return playerWear('wear-trousers', opt.colour);
    if (part === 'hat') return opt.hat === 'cap' ? playerWear('wear-cap', opt.colour) : playerWear(`wear-${opt.hat}`);
    if (part === 'top') return playerWear(`wear-${opt.top}`, look.shirt);
    return opt.bottom === 'overalls' ? playerWear('wear-overalls', look.pants) : playerWear(`wear-${opt.bottom}`);
  };
  return (
    <div className="world">
      <canvas ref={canvas} className="world__canvas" />
      <Cursor hint={panel === null ? hud?.cursor ?? null : null} scale={ui} />

      <div className="w-ui" style={{ zoom: ui, ['--ui' as string]: ui }}>

      {hud?.started && (
        <>
          <header className="w-top">
            <div className="w-health">
              <Art id={`bo-${mood}`} />
              <div className="w-health__body">
                <span>{w.island}</span>
                <div className="w-bar">
                  <i style={{ width: `${hud.health}%` }} />
                </div>
              </div>
              <b>{hud.health}%</b>
            </div>
            <div className="w-top__btns">
              <div className="w-zoom">
                <button className="icon-btn" disabled={!hud.zoom.out} onClick={() => engine.current?.zoomBy(-1)} aria-label={t.common.zoomOut}>
                  <IconZoomOut />
                </button>
                <button className="icon-btn" disabled={!hud.zoom.in} onClick={() => engine.current?.zoomBy(1)} aria-label={t.common.zoomIn}>
                  <IconZoomIn />
                </button>
              </div>
              <button className="icon-btn w-map" onClick={() => open('boat')} aria-label={w.boat.title}>
                <Art id="map" />
              </button>
              <button className="icon-btn" onClick={() => setSound(!sound)} aria-label={sound ? t.common.soundOn : t.common.soundOff}>
                {sound ? <IconSoundOn /> : <IconSoundOff />}
              </button>
            </div>
            {/* A phone: the buttons above (and the book and wardrobe on the right) wait in a menu. */}
            <div className="w-menu">
              <button
                className={`icon-btn w-menu__btn${hud.bookNew && !menuOpen ? ' w-menu__btn--new' : ''}`}
                onClick={() => setMenuOpen(!menuOpen)}
                aria-label={menuOpen ? t.common.close : t.common.menu}
                aria-expanded={menuOpen}
              >
                {menuOpen ? <IconClose /> : <IconMenu />}
              </button>
              {menuOpen && (
                <>
                  <button className="w-menu__away" onClick={() => setMenuOpen(false)} aria-label={t.common.close} />
                  <div className="w-menu__panel">
                    <div className="w-menu__zoom">
                      <button className="icon-btn" disabled={!hud.zoom.out} onClick={() => engine.current?.zoomBy(-1)} aria-label={t.common.zoomOut}>
                        <IconZoomOut />
                      </button>
                      <button className="icon-btn" disabled={!hud.zoom.in} onClick={() => engine.current?.zoomBy(1)} aria-label={t.common.zoomIn}>
                        <IconZoomIn />
                      </button>
                    </div>
                    <button className="w-menu__item" onClick={() => setSound(!sound)}>
                      <span className="w-menu__pic">{sound ? <IconSoundOn /> : <IconSoundOff />}</span>
                      {sound ? t.common.soundOn : t.common.soundOff}
                    </button>
                    <button className="w-menu__item" onClick={() => { setMenuOpen(false); open('boat'); }}>
                      <span className="w-menu__pic"><Art id="map" /></span>
                      {w.boat.title}
                    </button>
                    <button className="w-menu__item" onClick={() => { setMenuOpen(false); openBook(); }}>
                      <span className="w-menu__pic"><Art id="doeboek" /></span>
                      {w.doeboek.open}
                      {hud.bookNew && <span className="w-doe__new w-menu__new">{w.doeboek.fresh}</span>}
                    </button>
                    <button className="w-menu__item" onClick={() => { setMenuOpen(false); open('look'); }}>
                      <span className="w-menu__pic w-menu__pic--me"><img src={playerFace(lookOf(worn))} alt="" draggable={false} /></span>
                      {w.wardrobe.title}
                    </button>
                  </div>
                </>
              )}
            </div>
          </header>

          <div className="w-right">
            {hud.weather && (
              <button
                key={hud.weather}
                className="icon-btn w-weather"
                onClick={() => play(engine.current?.weatherTap() ? 'whoosh' : 'tap')}
                aria-label={`${w.weatherLabel}: ${w.weather[hud.weather].name}`}
              >
                <Art id={WX_ART[hud.weather]} />
              </button>
            )}
            <div className="w-points" key={hud.points} aria-label={`${w.points}: ${hud.points}`}>
              <Leaf />
              <b>{hud.points}</b>
            </div>
            {hud.bell && (
              <button className="icon-btn w-bell" onClick={() => engine.current?.ring()} aria-label={w.isle.ring}>
                <Art id="bel" />
              </button>
            )}
            <button className={`icon-btn w-doe${hud.bookNew ? ' w-doe--new' : ''}`} onClick={openBook} aria-label={w.doeboek.open}>
              <Art id="doeboek" />
              {hud.bookNew && <span className="w-doe__new">{w.doeboek.fresh}</span>}
            </button>
            <button className="icon-btn w-me" onClick={() => open('look')} aria-label={w.wardrobe.title}>
              <img src={playerFace(lookOf(worn))} alt="" draggable={false} />
            </button>
          </div>

          {/* This island is healthy and the next one waits: a way to it in the corner. */}
          {onward !== null && !hud.dialog && !hud.finished && (
            <div className="w-onward">
              <button
                className="w-onward__go"
                onClick={() => {
                  setOnwardOff(true);
                  openMap(onward);
                }}
              >
                <Art id="map" />
                <span>{fmt(w.boat.onward, { isle: isleNames[onward].name })}</span>
              </button>
              <button className="w-onward__x" onClick={() => setOnwardOff(true)} aria-label={t.common.close}>
                ✕
              </button>
            </div>
          )}

          {debug && !hud.dialog && (
            <button className="w-debug" onClick={() => open('debug')}>
              Debug
            </button>
          )}

          <div className="w-side" ref={sideEl}>
            <div className="w-quest" key={hud.jobKey}>
              <span>{hud.title}</span>
              {!hud.allDone && hud.total > 1 && (
                <b>
                  {hud.count}/{hud.total}
                </b>
              )}
            </div>
            {/* Only the step at hand: the goal is the whole job, this is what to do now. */}
            {(() => {
              const now = hud.steps.find((st) => !st.done);
              return now && (
                <div className="w-steps" key={now.text}>
                  <div className="w-steps__item">
                    <i aria-hidden />
                    <span>{now.text}</span>
                  </div>
                </div>
              );
            })()}
          </div>

          {hud.holding && !hud.dialog && (
            <div className="w-holding">
              <Art id={hud.holding.art} />
              <span>
                <small>{hud.holding.ask}</small>
                {hud.holding.name}
              </span>
            </div>
          )}

          {hud.drop && !hud.dialog && (
            <button className={hud.drop.nudge ? 'w-drop is-nudge' : 'w-drop'} key={hud.drop.art} onPointerDown={() => engine.current?.drop()}>
              <Pic id={hud.drop.art} />
              <span>{w.actions.drop}</span>
            </button>
          )}

          {hud.reward && !hud.dialog && (
            <div className="w-reward" key={hud.reward.text}>
              <Art id={hud.reward.art} />
              <span>{hud.reward.text}</span>
            </div>
          )}

          {hud.toast && !hud.dialog && <div ref={toastEl} key={hud.toast.text} className={`w-toast${hud.toast.good ? ' w-toast--good' : ''}${hud.toast.out ? ' w-toast--out' : ''}`}>{hud.toast.text}</div>}

          {action && !hud.dialog && (
            <div ref={actEl} className={action.below ? 'w-act w-act--below' : 'w-act'} style={{ left: action.x / ui, top: action.y / ui }}>
              <button className="w-action" key={action.label + action.art} onPointerDown={() => engine.current?.action()}>
                <Pic id={action.art} />
                <span className="w-action__text">
                  {action.label}
                  {action.of > 1 && (
                    <span className="w-action__pips" aria-hidden>
                      {Array.from({ length: action.of }, (_, i) => (
                        <i key={i} className={i < action.done ? 'w-action__pip w-action__pip--done' : 'w-action__pip'} />
                      ))}
                    </span>
                  )}
                </span>
              </button>
            </div>
          )}

          {hud.dialog && speaker && (
            <button className="w-dialog" onClick={() => engine.current?.advance()}>
              <Art id={hud.dialog.face} className="w-dialog__face" />
              <span className="w-dialog__body">
                <b>{hud.dialog.name}</b>
                <span key={hud.dialog.text} className="w-dialog__text">
                  {hud.dialog.text}
                </span>
              </span>
              <span className="w-dialog__next">{t.common.next}</span>
            </button>
          )}
        </>
      )}

      {hud && !hud.started && (
        <div className="w-title">
          <h1 className="logo">
            <span>{t.app.logo[0]}</span>
            <span>{t.app.logo[1]}</span>
          </h1>
          <div className="w-title__card">
            <Art id="bo-happy" />
            <h2>{w.title}</h2>
            <p>{w.subtitle}</p>
            <button className="btn btn--big btn--green btn--pulse" onClick={() => open('look')}>
              {w.start}
            </button>
            <button className="btn btn--ghost" onClick={switchPlayer}>
              {t.players.switch}
            </button>
          </div>
          <button className="w-parents w-parents--light" onClick={() => open('info')}>
            {t.parents.link}
          </button>
        </div>
      )}

      {hud?.finished && (
        <div className="modal">
          <div className="modal__box w-finish">
            <div className="confetti" aria-hidden>
              {Array.from({ length: 24 }, (_, i) => (
                <span key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 8) * 0.12}s` }} />
              ))}
            </div>
            <Art id="bo-wow" />
            <h2>{hud.finish.title}</h2>
            <p>{fmt(hud.finish.body, { name })}</p>
            {hud.isle + 1 < hud.isles.length && (() => {
              // The next island opens, and with it Oma Tine's shop gets its things: say so, with a few of them.
              const nextIsle = hud.isle + 1;
              const seeds = SEEDS.filter((seed) => (seed.isle ?? 0) === nextIsle && !seed.after).map((seed) => <Art key={seed.art} id={seed.art} />);
              const wear = Object.keys(CLOTHES_ISLE)
                .filter((id) => CLOTHES_ISLE[id] === nextIsle && !hud.owned.includes(id))
                .map((id) => (
                  <span key={id} className="w-finish__wear">
                    <img src={wearPic(id)} alt="" draggable={false} />
                    {partOf(id) === 'hair' && <i style={{ background: colourOf(id) }} />}
                  </span>
                ));
              const pics = [...seeds, ...wear].slice(0, 5);
              if (pics.length === 0) return null;
              return (
                <div className="w-finish__shop">
                  <b>{fmt(w.shop.newIsle, { isle: isleNames[nextIsle].name })}</b>
                  <div>{pics}</div>
                </div>
              );
            })()}
            {hud.isle + 1 < hud.isles.length && (
              <button
                className="btn btn--big btn--green btn--pulse"
                onClick={() => {
                  engine.current?.closeFinish();
                  openMap(hud.isle + 1);
                }}
              >
                {w.boat.next}
              </button>
            )}
            <button className={hud.isle + 1 < hud.isles.length ? 'btn btn--ghost' : 'btn btn--big btn--green'} onClick={() => engine.current?.closeFinish()}>
              {w.finish.stay}
            </button>
          </div>
        </div>
      )}

      {panel === 'book' && hud && (
        <Book
          pages={bookPages(loadSave(), t)}
          start={bookAt ?? hud.isle}
          here={hud.isle}
          face={playerFace(lookOf(worn))}
          clothes={playerClothes(lookOf(worn))}
          onRename={(id) => {
            setBookAt(hud.isle);
            rename(id);
          }}
          onClose={() => {
            setBookAt(null);
            setPanel(null);
          }}
        />
      )}

      {panel === 'name' && naming && (
        <div className="modal" onClick={() => closeNaming()}>
          <form
            className="modal__box w-pet"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              closeNaming(naming.draft);
            }}
          >
            <h2>{w.pets.title}</h2>
            <div className="w-pet__who">
              <Art id={hud?.book.find((a) => a.id === naming.id)?.art ?? 'point'} />
              <small>{hud?.book.find((a) => a.id === naming.id)?.name}</small>
            </div>
            <p>{w.pets.ask}</p>
            <input
              className="w-pet__input"
              type="text"
              value={naming.draft}
              maxLength={PET_NAME_MAX}
              placeholder={w.pets.placeholder}
              aria-label={w.pets.title}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="words"
              spellCheck={false}
              enterKeyHint="done"
              onChange={(e) => setNaming({ ...naming, draft: e.target.value })}
            />
            <div className="w-pet__ideas">
              <span>{w.pets.ideas}</span>
              {(hud?.book.find((a) => a.id === naming.id)?.ideas ?? []).map((idea) => (
                <button
                  key={idea}
                  type="button"
                  className={naming.draft === idea ? 'w-pet__idea w-pet__idea--on' : 'w-pet__idea'}
                  onClick={() => {
                    play('tap');
                    setNaming({ ...naming, draft: idea });
                  }}
                >
                  {idea}
                </button>
              ))}
            </div>
            <div className="btn-row">
              <button type="button" className="btn btn--ghost" onClick={() => closeNaming('')}>
                {w.pets.skip}
              </button>
              <button type="submit" className="btn btn--big btn--green">
                {w.pets.done}
              </button>
            </div>
          </form>
        </div>
      )}

      {panel === 'look' && hud && (
        // Making your character for the first time: a stray tap beside the box must not start the story half-way.
        <div className="modal" onClick={hud.started ? closeLook : undefined}>
          <div className="modal__box w-look" onClick={(e) => e.stopPropagation()}>
            <h2>{hud.started ? w.wardrobe.title : w.wardrobe.first}</h2>
            {/* The character stays in view, whichever tab is open. */}
            <div className="w-look__stage">
              <LookStage look={lookOf(worn)} />
            </div>
            <div className="w-look__tabs" role="tablist">
              {LOOK_TABS.map((tab, i) => (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={i === lookTab}
                  className={i === lookTab ? 'w-look__tab w-look__tab--on' : 'w-look__tab'}
                  onClick={() => {
                    play('tap');
                    setLookTab(i);
                  }}
                >
                  {w.wardrobe.tabs[tab.id]}
                </button>
              ))}
            </div>
            {/* All tabs lie on top of each other, so the box keeps one size while you switch. */}
            <div className="w-look__body">
              {LOOK_TABS.map((tab, i) => (
                <div key={tab.id} role="tabpanel" className={i === lookTab ? 'w-look__pane' : 'w-look__pane w-look__pane--off'}>
                  {tab.id === 'me' && (
                    <>
                      <label className="w-name">
                        <span>{w.wardrobe.name}</span>
                        <input
                          type="text"
                          value={style.name}
                          maxLength={12}
                          placeholder={w.wardrobe.namePlaceholder}
                          autoComplete="off"
                          autoCorrect="off"
                          autoCapitalize="words"
                          spellCheck={false}
                          enterKeyHint="done"
                          onChange={(e) => setStyle((now) => ({ ...now, name: e.target.value }))}
                          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                        />
                      </label>
                      <div className="w-look__row">
                        <span>{w.wardrobe.presets}</span>
                        <div className="w-look__opts w-look__opts--big">
                          {PRESETS.map((preset, n) => (
                            <button
                              key={n}
                              className="w-swatch w-swatch--big"
                              onClick={() => {
                                play('tap');
                                // A ready-made character only uses free pieces, and keeps your name.
                                setStyle((now) => ({ ...preset, name: now.name }));
                              }}
                              aria-label={`${w.wardrobe.presets} ${n + 1}`}
                            >
                              <img src={playerFace(lookOf(preset))} alt="" draggable={false} />
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                  {tab.parts.map((part) => (
                    <div className="w-look__row" key={part}>
                      <span>{w.wardrobe.rows[part]}</span>
                      <div className="w-look__opts">
                        {WARDROBE[part]
                          .filter((o) => canWearHere(o.id, hud.owned, cold))
                          .map((o) => (
                            <button
                              key={o.id}
                              className={worn[part] === o.id ? 'w-swatch w-swatch--on' : 'w-swatch'}
                              style={PICTURED.includes(part) ? undefined : { background: o.colour }}
                              onClick={() => wear(part, o.id)}
                              aria-label={`${w.wardrobe.rows[part]} ${o.id}`}
                            >
                              {/* A haircut is shown without a hat, or you would not see it. */}
                              {(part === 'hat' || part === 'cut') && (
                                <img src={playerFace(lookOf({ ...worn, [part]: o.id, ...(part === 'cut' && { hat: 'hat-none' }) }))} alt="" draggable={false} />
                              )}
                              {(part === 'top' || part === 'bottom') && (
                                <img src={playerClothes(lookOf({ ...worn, [part]: o.id }))} alt="" draggable={false} />
                              )}
                            </button>
                          ))}
                      </div>
                    </div>
                  ))}
                  {tab.id === 'clothes' && <p className="w-look__hint">{cold ? w.wardrobe.cold : w.wardrobe.inShop}</p>}
                </div>
              ))}
            </div>
            <div className="w-look__foot">
            {/* Making your character for the first time walks you past every tab. */}
            {!hud.started && lookTab < LOOK_TABS.length - 1 ? (
              <button
                className="btn btn--big btn--green"
                onClick={() => {
                  play('tap');
                  setLookTab(lookTab + 1);
                }}
              >
                {w.wardrobe.next}
              </button>
            ) : (
              <button className="btn btn--big btn--green" onClick={closeLook}>
                {w.wardrobe.done}
              </button>
            )}
            {hud.started && (
              <button className="btn btn--ghost" onClick={switchPlayer}>
                {t.players.switch}
              </button>
            )}
            {/* The grown-ups' screen (about the game, start over) lives here, out of the children's way. */}
            {hud.started && (
              <button
                className="w-parents"
                onClick={() => {
                  setLookTab(0);
                  open('info');
                }}
              >
                {t.parents.link}
              </button>
            )}
            </div>
          </div>
        </div>
      )}

      {panel === 'shop' && hud && (
        <div className="modal" onClick={() => closePrize()}>
          <div className="modal__box w-shop" onClick={(e) => e.stopPropagation()}>
            <div className="w-shop__head">
              <Art id={portrait('oma')} />
              <div className="w-shop__who">
                <h2>{w.shop.title}</h2>
                <p>
                  {fmt(w.shop.hello, { name })}{' '}
                  {fmt((hud.health < 35 ? w.npc.oma.sick : hud.health < 100 ? w.npc.oma.mid : w.npc.oma.well)[0], { name })}
                </p>
              </div>
              <div className="w-shop__have" aria-label={`${w.points}: ${hud.points}`}>
                <span>{w.shop.have}</span> <Leaf /> <b>{hud.points}</b>
              </div>
              {!prize && (
                <button className="icon-btn w-shop__x" onClick={() => setPanel(null)} aria-label={t.common.close}>
                  ✕
                </button>
              )}
            </div>
            {prize && (
              <div className="w-gift">
                <Art id="gift" className="w-gift__box" />
                <div className="w-gift__got">
                  <h2>{w.shop.surprise.title}</h2>
                  {prize.kind === 'plant' ? (
                    <Art id={prize.art} className="w-gift__prize" />
                  ) : (
                    <img className="w-gift__prize" src={playerKid(lookOf(worn))} alt="" draggable={false} />
                  )}
                  <p>
                    <b>{prize.kind === 'plant' ? w.shop.surprise.plants[prize.art] : w.shop.surprise.clothes}</b>
                    {prize.kind === 'plant' ? w.shop.surprise.plant : w.shop.surprise.worn}
                  </p>
                  <button className="btn btn--big btn--green" onClick={() => closePrize()}>
                    {w.shop.surprise.ok}
                  </button>
                </div>
              </div>
            )}
            {(() => {
              // The shop grows with the journey: every island the boat may sail to brings its own things.
              // A menu splits it in shelves, so a child finds things without scrolling through everything:
              // what the newest island brought, flowers, clothes and colours. Each shelf ends with what the
              // next island will bring, shown but locked.
              const reached = hud.isles.reduce((last, isle, i) => (isle.open ? i : last), 0);
              const next = reached + 1 < hud.isles.length ? reached + 1 : -1;
              // The job that opens a seed on an island that is already open: its title, to show under the lock.
              const KANJER_JOBS = ['litter', 'trees', 'wind', 'factory'] as const;
              const opener = (seed: (typeof SEEDS)[number]) => {
                const isle = seed.isle ?? 0;
                const k = (seed.after ?? 0) - 1;
                if (k < 0 || !hud.isles[isle]?.open) return '';
                if (isle === 0) return w.quests[KANJER_JOBS[k]];
                const def = ISLES[isle - 1];
                return (t.isles[def.id].jobs as Record<string, { title: string }>)[def.jobs[k].id]?.title ?? '';
              };
              const seedTile = (seed: (typeof SEEDS)[number], locked = false) => (
                <button
                  key={seed.art}
                  className={locked ? 'w-item w-item--locked' : hud.points < seed.price ? 'w-item w-item--poor' : 'w-item'}
                  onClick={() => buySeed(seed.art)}
                  disabled={locked}
                >
                  <Art id={seed.art} />
                  <span>{w.shop.seeds[seed.art]}</span>
                  <em>{locked ? <Art id="lock" className="w-item__lock" /> : <><Leaf />{seed.price}</>}</em>
                  {locked && opener(seed) && <small className="w-item__after">{fmt(w.shop.after, { job: opener(seed) })}</small>}
                </button>
              );
              const clothesTile = (id: string, locked = false) => (
                <button
                  key={id}
                  className={locked ? 'w-item w-item--locked' : hud.points < PRICES[id] ? 'w-item w-item--poor' : 'w-item'}
                  onClick={() => buyClothes(id)}
                  disabled={locked}
                >
                  {/* The piece itself, as the kid will wear it: a shop picture with its grey fabric in the right colour (hair: on the head). */}
                  <span className="w-item__look">
                    <img className="w-item__kid" src={wearPic(id)} alt="" draggable={false} />
                    {partOf(id) === 'hair' && <i className="w-item__colour" style={{ background: colourOf(id) }} />}
                  </span>
                  <span>{w.shop.wear[id] ?? ''}</span>
                  <em>{locked ? <Art id="lock" className="w-item__lock" /> : <><Leaf />{PRICES[id]}</>}</em>
                </button>
              );
              const notOwned = Object.keys(PRICES).filter((id) => !hud.owned.includes(id));
              const isleOf = (id: string) => CLOTHES_ISLE[id] ?? 0;
              // Some islands only sell what works there (IJseiland: cold plants and warm clothes).
              // Seeds also open job by job on an island (`after` in SEEDS): those still shut show which job opens them.
              const seeds = (isles: (isle: number) => boolean, shut = false) =>
                SEEDS.filter((seed) => isles(seed.isle ?? 0) && sellsHere(hud.isle, seed.art) && seedOpen(seed, hud.isles) !== shut);
              const clothes = (isles: (isle: number) => boolean) => notOwned.filter((id) => !colourOf(id) && isles(isleOf(id)) && sellsHere(hud.isle, id));
              const surpriseHere = SHOPS[hud.isle]?.surprise !== false;
              // Colours stand together per part (hair, shirt, trousers), cheapest first.
              const partRank = (id: string) => ['hair', 'shirt', 'pants'].indexOf(partOf(id));
              const colours = (isles: (isle: number) => boolean) =>
                notOwned.filter((id) => colourOf(id) && isles(isleOf(id))).sort((x, y) => partRank(x) - partRank(y) || PRICES[x] - PRICES[y]);
              const open = (isle: number) => isle <= reached;
              const fresh = (isle: number) => isle === reached;
              const soon = (isle: number) => isle === next;
              const freshTiles = [...seeds(fresh).map((x) => seedTile(x)), ...clothes(fresh).map((id) => clothesTile(id)), ...colours(fresh).map((id) => clothesTile(id))];
              const freshLater = seeds(fresh, true).map((x) => seedTile(x, true));
              // The "Nieuw" tab only stands there while the newest island still has something in it.
              const shelves: { id: ShopTab; tiles: ReactNode[]; later: ReactNode[]; locked: ReactNode[] }[] = [
                ...(reached > 0 && freshTiles.length + freshLater.length > 0 ? [{ id: 'fresh' as const, tiles: freshTiles, later: freshLater, locked: [] }] : []),
                { id: 'flowers', tiles: seeds(open).map((x) => seedTile(x)), later: seeds(open, true).map((x) => seedTile(x, true)), locked: seeds(soon, true).map((x) => seedTile(x, true)) },
                { id: 'clothes', tiles: clothes(open).map((id) => clothesTile(id)), later: [], locked: clothes(soon).map((id) => clothesTile(id, true)) },
                { id: 'colours', tiles: colours(open).map((id) => clothesTile(id)), later: [], locked: colours(soon).map((id) => clothesTile(id, true)) },
              ];
              const shelf = shelves.find((x) => x.id === shopTab) ?? shelves[0];
              const label = (id: ShopTab) => (id === 'fresh' ? fmt(w.shop.fresh, { isle: isleNames[reached].name }) : w.shop.tabs[id]);
              return (
                <>
                  <div className="w-look__tabs w-shop__tabs" role="tablist" hidden={prize !== null}>
                    {shelves.map((x) => (
                      <button
                        key={x.id}
                        role="tab"
                        aria-selected={x === shelf}
                        className={x === shelf ? 'w-look__tab w-look__tab--on' : 'w-look__tab'}
                        onClick={() => {
                          play('tap');
                          setShopTab(x.id);
                          shopBody.current?.scrollTo(0, 0);
                        }}
                      >
                        {x.id === 'fresh' ? w.shop.tabs.fresh : w.shop.tabs[x.id]}
                      </button>
                    ))}
                  </div>
                  <div className="w-shop__body" role="tabpanel" aria-label={label(shelf.id)} hidden={prize !== null} ref={shopBody}>
                    {shopNote && <p className={shopBad ? 'w-shop__note is-bad' : 'w-shop__note'}>{shopNote}</p>}
                    {SHOPS[hud.isle]?.only && shelf.id !== 'colours' && <p className="w-shop__here">{w.shop.here[hud.isle]}</p>}
                    {shelf === shelves[0] && surpriseHere && (
                <button className={hud.points < surpriseCost ? 'w-item w-item--wide w-item--poor' : 'w-item w-item--wide'} onClick={buySurprise}>
                  <Art id="gift" />
                  <span>
                    {w.shop.surprise.name}
                    <small>{w.shop.surprise.hint}</small>
                  </span>
                  <em>
                    <Leaf />
                    {surpriseCost}
                  </em>
                </button>
                    )}
                    {shelf.id === 'fresh' && <h3 className="w-shop__fresh">{label('fresh')}</h3>}
                    {shelf.tiles.length > 0 ? <div className="w-shop__grid">{shelf.tiles}</div> : <p className="w-shop__empty">{w.shop.soldOut}</p>}
                    {shelf.later.length > 0 && (
                      <>
                        <h3>
                          {w.shop.later}
                          <small>{w.shop.laterHow}</small>
                        </h3>
                        <div className="w-shop__grid">{shelf.later}</div>
                      </>
                    )}
                    {shelf.locked.length > 0 && (
                      <>
                        <h3>
                          {fmt(w.shop.soon, { isle: isleNames[next].name })}
                          <small>{fmt(w.shop.soonHow, { isle: isleNames[next].name, before: isleNames[reached].name })}</small>
                        </h3>
                        <div className="w-shop__grid">{shelf.locked}</div>
                      </>
                    )}
                    <p className="w-shop__earn">{w.shop.earn}</p>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {panel === 'info' && (
        <div className="modal" onClick={() => setPanel(null)}>
          <div className="modal__box" onClick={(e) => e.stopPropagation()}>
            <h2 onClick={tapTitle}>{t.parents.title}</h2>
            {t.parents.body.map((line) => (
              <p key={line}>{line}</p>
            ))}
            <p className="w-lang__label">{t.parents.language}</p>
            <div className="w-lang">
              {(Object.keys(LOCALES) as Locale[]).map((code) => (
                <button
                  key={code}
                  lang={code}
                  className={code === getLocale() ? 'btn btn--blue' : 'btn btn--ghost'}
                  aria-pressed={code === getLocale()}
                  onClick={() => changeLocale(code, () => engine.current?.saveNow())}
                >
                  {LANGUAGE_NAMES[code]}
                </button>
              ))}
            </div>
            {confirmReset ? (
              <>
                <p className="modal__warn">{t.parents.resetConfirm}</p>
                <div className="btn-row">
                  <button
                    className="btn btn--coral"
                    onClick={() => {
                      engine.current?.reset();
                      setPanel(null);
                      setAt(0);
                    }}
                  >
                    {t.parents.resetYes}
                  </button>
                  <button className="btn btn--ghost" onClick={() => setConfirmReset(false)}>
                    {t.parents.resetNo}
                  </button>
                </div>
              </>
            ) : (
              <div className="btn-row">
                <button className="btn btn--blue" onClick={() => setPanel(null)}>
                  {t.common.close}
                </button>
                <button className="btn btn--ghost" onClick={() => setConfirmReset(true)}>
                  {t.parents.reset}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      </div>

      {panel === 'workshop' && (
        <Workshop
          level={engine.current instanceof KanjerEngine ? engine.current.workshopLevel() : 0}
          debug={debug}
          onClose={() => setPanel(null)}
          onDone={() => {
            if (engine.current instanceof KanjerEngine) engine.current.takeKit();
            setPanel(null);
          }}
        />
      )}

      {panel === 'house' && house && (
        <House
          key={house.key}
          room={house.room}
          plays={house.plays}
          debug={debug}
          onClose={() => setPanel(null)}
          onDone={() => {
            engine.current?.houseDone(house.key);
            setPanel(null);
          }}
        />
      )}

      {(panel === 'boat' || trip) && hud && (
        <SeaMap hud={hud} look={lookOf(style)} names={isleNames} trip={trip} onSail={sail} onArrived={land} onClose={() => setPanel(null)} hint={mapHint} />
      )}

      {panel === 'sum' && engine.current?.sumSpec() && (
        <Sum
          key={JSON.stringify(engine.current.sumSpec())}
          spec={engine.current.sumSpec()!}
          from={engine.current.sumFrom()}
          debug={debug}
          onDone={(solved) => {
            engine.current?.sumDone(solved);
            setPanel(null);
          }}
        />
      )}

      {panel === 'market' && engine.current instanceof FarmEngine && engine.current.marketDeal() && (
        <Market
          deal={engine.current.marketDeal()!}
          debug={debug}
          key={dealNo}
          onDone={(result) => {
            // Talked into vegetables instead: the same customer, a new deal, the screen stays open.
            if ((engine.current as FarmEngine).marketDone(result)) setDealNo((n) => n + 1);
            else setPanel(null);
          }}
        />
      )}

      {panel === 'compost' && engine.current instanceof FarmEngine && (
        <Compost
          debug={debug}
          onDone={(fed) => {
            (engine.current as FarmEngine).compostDone(fed);
            setPanel(null);
          }}
        />
      )}

      {panel === 'stake' && engine.current instanceof IceEngine && engine.current.stakeSpec() && (
        <StakeRead
          spec={engine.current.stakeSpec()!}
          debug={debug}
          onDone={(read) => {
            (engine.current as IceEngine).stakeDone(read);
            setPanel(null);
          }}
        />
      )}

      {panel === 'board' && engine.current instanceof IceEngine && (
        <Board
          spec={engine.current.boardSpec()}
          debug={debug}
          onDone={(posted) => {
            (engine.current as IceEngine).boardDone(posted);
            setPanel(null);
          }}
        />
      )}

      {panel === 'core' && engine.current instanceof IceEngine && (
        <IceCore
          spec={engine.current.coreSpec()}
          debug={debug}
          onDone={(ok) => {
            (engine.current as IceEngine).coreDone(ok);
            setPanel(null);
          }}
        />
      )}

      {panel === 'albedo' && engine.current instanceof IceEngine && (
        <Albedo
          spec={engine.current.albedoSpec()}
          debug={debug}
          onDone={(ok) => {
            (engine.current as IceEngine).albedoDone(ok);
            setPanel(null);
          }}
        />
      )}

      {panel === 'glass' && engine.current instanceof IceEngine && (
        <Glass
          spec={engine.current.glassSpec()}
          debug={debug}
          onDone={(r) => {
            (engine.current as IceEngine).glassDone(r);
            setPanel(null);
          }}
        />
      )}

      {panel === 'cave' && engine.current instanceof IceEngine && (
        <IceCave
          spec={engine.current.caveSpec()}
          debug={debug}
          onDone={(all) => {
            (engine.current as IceEngine).caveDone(all);
            setPanel(null);
          }}
        />
      )}

      {panel === 'match' && engine.current instanceof IceEngine && (
        <Match
          spec={engine.current.matchSpec()}
          debug={debug}
          onDone={(ok) => {
            (engine.current as IceEngine).matchDone(ok);
            setPanel(null);
          }}
        />
      )}

      {panel === 'thennow' && engine.current instanceof IceEngine && (
        <ThenNow
          spec={engine.current.photoSpec()}
          debug={debug}
          onDone={(all) => {
            (engine.current as IceEngine).photoDone(all);
            setPanel(null);
          }}
        />
      )}

      {panel === 'thermo' && engine.current instanceof IceEngine && <Thermo onDone={() => setPanel(null)} />}

      {panel === 'pole' && engine.current instanceof WaterEngine && (
        <HeightPole
          spec={engine.current.poleSpec()}
          debug={debug}
          onDone={(ok) => {
            (engine.current as WaterEngine).poleDone(ok);
            setPanel(null);
          }}
        />
      )}

      {panel === 'jam' && engine.current instanceof WaterEngine && (
        <DriftJam
          spec={engine.current.jamSpec()}
          debug={debug}
          onDone={(ok) => {
            (engine.current as WaterEngine).jamDone(ok);
            setPanel(null);
          }}
        />
      )}

      {panel === 'meter' && engine.current instanceof WaterEngine && (
        <Meter
          spec={engine.current.meterSpec()}
          debug={debug}
          onDone={(ok) => {
            (engine.current as WaterEngine).meterDone(ok);
            setPanel(null);
          }}
        />
      )}

      {panel === 'diary' && engine.current instanceof WaterEngine && (
        <WeatherBook
          spec={engine.current.bookSpec()}
          debug={debug}
          onDone={(pages) => {
            (engine.current as WaterEngine).bookDone(pages);
            setPanel(null);
          }}
        />
      )}

      {panel === 'water' && engine.current instanceof WaterEngine && <WaterScreens engine={engine.current} debug={debug} onClose={() => setPanel(null)} />}
      {panel === 'reef' && engine.current instanceof ReefEngine && <ReefScreens engine={engine.current} debug={debug} onClose={closeReef} />}

      {panel === 'power' && engine.current instanceof IceEngine && <Power spec={engine.current.powerSpec()} onDone={() => setPanel(null)} />}

      {panel === 'lake' && engine.current instanceof IceEngine && (
        <LakeIce
          spec={engine.current.lakeSpec()}
          debug={debug}
          onDone={(ok) => {
            (engine.current as IceEngine).lakeDone(ok);
            setPanel(null);
          }}
        />
      )}

      {panel === 'logbook' && engine.current instanceof IceEngine && (
        <Logbook
          spec={engine.current.logbookSpec()}
          debug={debug}
          onDone={(ok) => {
            (engine.current as IceEngine).logbookDone(ok);
            setPanel(null);
          }}
        />
      )}

      {panel === 'radio' && engine.current instanceof IceEngine && (
        <Radio
          spec={engine.current.radioSpec()}
          debug={debug}
          onCall={(calls) => (engine.current as IceEngine).radioDone(calls)}
          onDone={(calls) => {
            (engine.current as IceEngine).radioDone(calls);
            setPanel(null);
          }}
        />
      )}

      {panel === 'snowman' && engine.current instanceof IceEngine && (
        <BuildSnowman
          spec={engine.current.snowmanSpec()}
          debug={debug}
          onDone={(man) => {
            (engine.current as IceEngine).snowmanDone(man);
            setPanel(null);
          }}
        />
      )}

      {panel === 'race' && engine.current instanceof IceEngine && (
        <Race
          {...engine.current.raceSpec()}
          debug={debug}
          onDone={(results) => {
            (engine.current as IceEngine).raceDone(results);
            setPanel(null);
          }}
        />
      )}

      {panel === 'sledrun' && engine.current instanceof IceEngine && (
        <SledRun
          {...engine.current.runSpec()}
          debug={debug}
          onDone={(r) => {
            (engine.current as IceEngine).runDone(r);
            setPanel(null);
          }}
        />
      )}

      {panel === 'hotel' && engine.current instanceof FarmEngine && <BeeHotel onDone={() => setPanel(null)} />}

      {panel === 'truck' && engine.current instanceof FarmEngine && (
        <Truck
          sold={engine.current.soldHere()}
          debug={debug}
          onDone={(finished) => {
            (engine.current as FarmEngine).truckDone(finished);
            setPanel(null);
          }}
        />
      )}

      {panel === 'slagerij' && engine.current instanceof FarmEngine && (
        <Slagerij
          animal={engine.current.slagerijAnimal()}
          debug={debug}
          onDone={(done) => {
            (engine.current as FarmEngine).slagerijDone(done);
            setPanel(null);
          }}
        />
      )}

      {panel === 'slakken' && engine.current instanceof FarmEngine && (
        <Slakken
          debug={debug}
          onDone={(won) => {
            (engine.current as FarmEngine).slakkenDone(won);
            setPanel(null);
          }}
        />
      )}

      {panel === 'melken' && engine.current instanceof FarmEngine && (
        <Melken
          debug={debug}
          fact={engine.current.milkFactNow()}
          onDone={(full) => {
            (engine.current as FarmEngine).milkDone(full);
            setPanel(null);
          }}
        />
      )}

      {panel === 'kaas' && engine.current instanceof FarmEngine && (
        <Kaas
          debug={debug}
          round={(engine.current as FarmEngine).cheeseRound()}
          onDone={(made) => {
            (engine.current as FarmEngine).cheeseDone(made);
            setPanel(null);
          }}
        />
      )}

      {panel === 'puzzle' && isle?.puzzle() && (
        <PuzzleRoom
          key={`${at}:${isle.puzzle()!.text.title}:${isle.puzzle()!.round}`}
          info={isle.puzzle()!}
          debug={debug}
          onClose={() => setPanel(null)}
          onDone={() => {
            isle.puzzleSolved();
            setPanel(null);
          }}
          onLevel={(round, solved) => {
            if (solved) isle.puzzleSolved(true);
            isle.puzzleLevel(round);
            setLevelTick((n) => n + 1);
          }}
        />
      )}

      <ScreenGuide />
      {hand && <GhostHand from={hand.from} to={hand.to} carry={hand.art ? carryPic(hand.art) : undefined} />}
      {panel === 'debug' && (
        <div className="modal" onClick={() => setPanel(null)}>
          <div className="modal__box w-debugbox" onClick={(e) => e.stopPropagation()}>
            <h2>Debug: spring naar</h2>
            {isle
              ? [...isle.jobTitles(), 'Alles klaar'].map((label, i) => (
                  <button
                    key={label}
                    className="btn btn--blue"
                    onClick={() => {
                      isle.debugJob(i);
                      setPanel(null);
                    }}
                  >
                    {i + 1}. {label}
                  </button>
                ))
              : JUMPS.map(([to, label]) => (
                  <button
                    key={to}
                    className="btn btn--blue"
                    onClick={() => {
                      engine.current?.debug(to);
                      setPanel(null);
                    }}
                  >
                    {label}
                  </button>
                ))}
            <div className="w-debugbox__row">
              {WEATHERS.map((kind) => (
                <button key={kind} className="icon-btn w-weather" onClick={() => engine.current?.setWeather(kind)} aria-label={kind}>
                  <Art id={WX_ART[kind]} />
                </button>
              ))}
            </div>
            <button className="btn btn--green" onClick={() => engine.current?.debug('points')}>
              +10 klimaatpunten
            </button>
            <button
              className="btn btn--green"
              onClick={() => {
                engine.current?.debugOpenAll();
                open('boat');
              }}
            >
              Alle eilanden open
            </button>
            <button className="btn btn--ghost" onClick={() => setPanel(null)}>
              {t.common.close}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** The order the kid turns in on the wardrobe stage: front, to the right, back, to the left. */
const TURN: [ViewName, boolean][] = [['front', false], ['side', false], ['back', false], ['side', true]];

/**
 * The kid on the wardrobe stage. Now and then it turns around once, so you also see your
 * hair and hat from the side and the back.
 */
function LookStage({ look }: { look: Look }) {
  useDollReady();
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    // Every 6 seconds a full turn: a short look at each side, then back to the front.
    let step = 0;
    const id = window.setInterval(() => {
      step = (step + 1) % 8;
      setTurn(step < 4 ? step : 0);
    }, 750);
    return () => window.clearInterval(id);
  }, []);
  const [view, flip] = TURN[turn];
  // While a new view is still loading, the last painted picture stays, never the old drawn kid.
  const shown = useRef<{ src: string; flip: boolean } | null>(null);
  const painted = dollUrl(look, view);
  if (painted) shown.current = { src: painted, flip };
  const src = shown.current?.src ?? playerKid(look, view);
  const mirror = shown.current ? shown.current.flip : flip;
  // Had to wait for the pictures: once they are there, the kid poofs in.
  const appeared = !!shown.current;
  const empty = useRef(!appeared);
  const [poof, setPoof] = useState(false);
  useEffect(() => {
    if (!appeared) {
      empty.current = true;
      return;
    }
    if (!empty.current) return;
    empty.current = false;
    setPoof(true);
    const id = window.setTimeout(() => setPoof(false), 700);
    return () => window.clearTimeout(id);
  }, [appeared]);
  return (
    <>
      <img
        className={`w-look__me${poof ? ' w-look__me--pop' : ''}`}
        src={src}
        style={mirror ? { transform: 'scaleX(-1)' } : undefined}
        alt=""
        draggable={false}
      />
      {poof && <img className="w-look__poof" src={artUrl('poof')} alt="" draggable={false} />}
    </>
  );
}
