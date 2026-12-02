import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Art } from '../components/Art';
import { Cursor, Pic } from './Cursor';
import { type Look } from './draw';
import { playerClothes, playerFace, playerKid, useDollReady, type ViewName } from './doll';
import { IconSoundOff, IconSoundOn } from '../components/Icons';
import { changeLocale, fmt, getLocale, LANGUAGE_NAMES, LOCALES, useT, type Locale } from '../i18n';
import { play, setSoundEnabled } from '../lib/sound';
import { useWindowSize } from '../lib/useWindowSize';
import { loadProgress, saveProgress } from '../state/progress';
import { Engine, loadSave, PET_NAME_MAX, portrait, type Hud, type Prize } from './engine';
import { FarmEngine } from './farm';
import { IsleEngine } from './isle';
import { Market } from './Market';
import { ISLES } from './isles';
import { canWear, CLOTHES_ISLE, loadStyle, lookOf, partOf, PRESETS, PRICES, saveStyle, WARDROBE, type Part, type Style } from './looks';
import { SEEDS, surprisePrice } from './map';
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

type Panel = 'book' | 'boat' | 'shop' | 'workshop' | 'puzzle' | 'house' | 'market' | 'look' | 'info' | 'debug' | 'name' | null;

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
/** Where the debug screen can jump to (labels are for the makers, so not in the language files). */
const JUMPS = [
  ['litter', 'Begin: afval'],
  ['trees', 'Afval klaar: bos'],
  ['wind', 'Bos klaar: windmolens'],
  ['factory', 'Windmolens klaar: fabriek'],
  ['done', 'Alles klaar'],
] as const;

/** The leaf coin that stands for a climate point. */
function Leaf() {
  return <Art id="point" className="leaf" />;
}

/** The island: a canvas with the game, and the buttons and texts on top of it. */
export function World() {
  useDollReady();
  const t = useT();
  const w = t.world;
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const [hud, setHud] = useState<Hud | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  /** Bumped when the puzzle room switches level, so it is drawn again. */
  const [, setLevelTick] = useState(0);
  /** An island the sea map points at when it opens. */
  const [mapHint, setMapHint] = useState<number | null>(null);
  /** The island the game started on, if it was already healthy then (see `onward`). */
  const healthyAtLaunch = useRef<number | null | undefined>(undefined);
  if (hud && healthyAtLaunch.current === undefined) healthyAtLaunch.current = hud.isles[hud.isle].health >= 100 ? hud.isle : null;
  const [onwardOff, setOnwardOff] = useState(false);
  /** The building the player went into (its key on this island), and what its game is. */
  const [house, setHouse] = useState<{ key: string; room: Room; plays: number } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [sound, setSound] = useState(() => loadProgress().sound);
  const [style, setStyle] = useState<Style>(loadStyle);
  /** Which part of the wardrobe is open. */
  const [lookTab, setLookTab] = useState(0);
  const [shopNote, setShopNote] = useState('');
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
  const firstStyle = useRef(style);
  // On a big screen everything on top of the game is enlarged, so it is not a phone layout lost in a corner.
  const { vw, vh } = useWindowSize();
  const ui = Math.max(1, Math.min(1.6, Math.min(vw, vh) / 520));
  const uiNow = useRef(ui);

  useEffect(() => {
    const onPlace = (place: Panel, animal?: string) => {
      setShopNote('');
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
      : def
      ? new IsleEngine(canvas.current!, t, firstStyle.current, setHud, onPlace, def, at)
      : new Engine(canvas.current!, t, firstStyle.current, setHud, onPlace);
    engine.current = e;
    e.setUi(uiNow.current);
    // Handy while developing: lets you poke the game from the browser console.
    if (import.meta.env.DEV) (window as unknown as { __engine?: Engine }).__engine = e;
    if (import.meta.env.DEV) void import('./devbot').then((bot) => bot.installBot(() => engine.current));
    if (arriving.current) e.sailIn();
    arriving.current = false;
    e.start();
    return () => e.stop();
  }, [t, at]);

  useEffect(() => {
    setSoundEnabled(sound);
    saveProgress({ ...loadProgress(), sound });
  }, [sound]);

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

  const wear = (part: Part, id: string) => {
    play('tap');
    setStyle((now) => ({ ...now, [part]: id }));
  };
  /** Closes the wardrobe; the very first time the story starts right after. */
  const closeLook = () => {
    setPanel(null);
    setLookTab(0);
    if (hud && !hud.started) engine.current?.begin();
  };
  /** The surprise package costs more with every island the boat may sail to. */
  const surpriseCost = surprisePrice(hud ? hud.isles.reduce((last, isle, i) => (isle.open ? i : last), 0) : 0);
  const buySeed = (art: string) => {
    const result = engine.current?.buySeed(art);
    if (result === 'ok') setPanel(null);
    else setShopNote(result === 'hands' ? w.shop.hands : w.shop.poor);
  };
  const buySurprise = () => {
    const result = engine.current?.buySurprise();
    if (!result) return;
    if (result === 'hands' || result === 'poor') return setShopNote(result === 'hands' ? w.shop.hands : w.shop.poor);
    play('tap');
    setShopNote('');
    // Clothes go on at once, so the child sees them when the package opens.
    if (result.kind === 'clothes') setStyle((now) => ({ ...now, [partOf(result.id)]: result.id }));
    setPrize(result);
    // The cheer comes when the box pops open (see .w-gift in the styles).
    window.setTimeout(() => play('win'), 900);
  };
  /** Done looking at the surprise: a plant goes along outside, clothes are already on. */
  const closePrize = (leave: boolean) => {
    const plant = prize?.kind === 'plant';
    setPrize(null);
    if (plant) engine.current?.takeSurprise();
    if (plant || leave) setPanel(null);
  };
  const buyClothes = (id: string) => {
    if (engine.current?.buyClothes(id)) {
      setStyle((now) => ({ ...now, [partOf(id)]: id }));
      setShopNote(w.shop.bought);
    } else {
      setShopNote(w.shop.poor);
    }
  };

  /** From the animal book: give an animal a name, or change the one it has. */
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
    play('tap');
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
              <button className="icon-btn w-map" onClick={() => open('boat')} aria-label={w.boat.title}>
                <Art id="map" />
              </button>
              <button className="icon-btn" onClick={() => setSound(!sound)} aria-label={sound ? t.common.soundOn : t.common.soundOff}>
                {sound ? <IconSoundOn /> : <IconSoundOff />}
              </button>
            </div>
          </header>

          <div className="w-right">
            {hud.weather && (
              <button
                key={hud.weather}
                className="icon-btn w-weather"
                onClick={() => {
                  play('tap');
                  engine.current?.weatherTip();
                }}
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
            <button className="icon-btn w-me" onClick={() => open('look')} aria-label={w.wardrobe.title}>
              <img src={playerFace(lookOf(style))} alt="" draggable={false} />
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

          <div className="w-side">
            <div className="w-quest" key={hud.jobKey}>
              <span>{hud.title}</span>
              {!hud.allDone && hud.total > 1 && (
                <b>
                  {hud.count}/{hud.total}
                </b>
              )}
            </div>
            {hud.steps.length > 0 && (
              <ul className="w-steps">
                {hud.steps.map((step) => (
                  <li key={step.text} className={step.done ? 'w-steps__item w-steps__item--done' : 'w-steps__item'}>
                    <i aria-hidden />
                    {step.text}
                  </li>
                ))}
              </ul>
            )}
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

          {hud.reward && !hud.dialog && (
            <div className="w-reward" key={hud.reward.text}>
              <Art id={hud.reward.art} />
              <span>
                <b>{hud.reward.title}</b>
                {hud.reward.text}
              </span>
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
        <div className="modal" onClick={() => setPanel(null)}>
          <div className="modal__box w-bookbox" onClick={(e) => e.stopPropagation()}>
            <h2>{w.book.title}</h2>
            <p>{w.book.hint}</p>
            <div className="w-book__grid">
              {hud.book.map((a) => {
                const pet = hud.names[a.id];
                if (!hud.animals.includes(a.id)) {
                  return (
                    <span key={a.id} className="w-book__item">
                      <Art id={a.art} />
                      <small>?</small>
                    </span>
                  );
                }
                return (
                  <button key={a.id} className="w-book__item w-book__item--found" onClick={() => rename(a.id)}>
                    <Art id={a.art} />
                    {pet && <b>{pet}</b>}
                    <small>{a.name}</small>
                  </button>
                );
              })}
            </div>
            {hud.animals.length > 0 && <p className="w-book__hint">{w.book.rename}</p>}
            <button className="btn btn--blue" onClick={() => setPanel(null)}>
              {t.common.close}
            </button>
          </div>
        </div>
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
        <div className="modal" onClick={closeLook}>
          <div className="modal__box w-look" onClick={(e) => e.stopPropagation()}>
            <h2>{hud.started ? w.wardrobe.title : w.wardrobe.first}</h2>
            {/* The character stays in view, whichever tab is open. */}
            <div className="w-look__stage">
              <LookStage look={lookOf(style)} />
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
                          .filter((o) => canWear(o.id, hud.owned))
                          .map((o) => (
                            <button
                              key={o.id}
                              className={style[part] === o.id ? 'w-swatch w-swatch--on' : 'w-swatch'}
                              style={PICTURED.includes(part) ? undefined : { background: o.colour }}
                              onClick={() => wear(part, o.id)}
                              aria-label={`${w.wardrobe.rows[part]} ${o.id}`}
                            >
                              {/* A haircut is shown without a hat, or you would not see it. */}
                              {(part === 'hat' || part === 'cut') && (
                                <img src={playerFace(lookOf({ ...style, [part]: o.id, ...(part === 'cut' && { hat: 'hat-none' }) }))} alt="" draggable={false} />
                              )}
                              {(part === 'top' || part === 'bottom') && (
                                <img src={playerClothes(lookOf({ ...style, [part]: o.id }))} alt="" draggable={false} />
                              )}
                            </button>
                          ))}
                      </div>
                    </div>
                  ))}
                  {tab.id === 'clothes' && <p className="w-look__hint">{w.wardrobe.inShop}</p>}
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
        <div className="modal" onClick={() => closePrize(true)}>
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
            </div>
            {prize && (
              <div className="w-gift">
                <Art id="gift" className="w-gift__box" />
                <div className="w-gift__got">
                  <h2>{w.shop.surprise.title}</h2>
                  {prize.kind === 'plant' ? (
                    <Art id={prize.art} className="w-gift__prize" />
                  ) : (
                    <img className="w-gift__prize" src={playerKid(lookOf(style))} alt="" draggable={false} />
                  )}
                  <p>
                    <b>{prize.kind === 'plant' ? w.shop.surprise.plants[prize.art] : w.shop.surprise.clothes}</b>
                    {prize.kind === 'plant' ? w.shop.surprise.plant : w.shop.surprise.worn}
                  </p>
                  <button className="btn btn--big btn--green" onClick={() => closePrize(false)}>
                    {w.shop.surprise.ok}
                  </button>
                </div>
              </div>
            )}
            <div className="w-shop__body" hidden={prize !== null}>
              <p className="w-shop__earn">{w.shop.earn}</p>
              {shopNote && <p className="w-shop__note">{shopNote}</p>}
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
              {(() => {
                // The shop grows with the journey: every island the boat may sail to brings its own things.
                // The newest island's things get a shelf of their own; the next island's are shown, but locked.
                const reached = hud.isles.reduce((last, isle, i) => (isle.open ? i : last), 0);
                const next = reached + 1 < hud.isles.length ? reached + 1 : -1;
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
                  </button>
                );
                const clothesTile = (id: string, locked = false) => (
                  <button
                    key={id}
                    className={locked ? 'w-item w-item--locked' : hud.points < PRICES[id] ? 'w-item w-item--poor' : 'w-item'}
                    onClick={() => buyClothes(id)}
                    disabled={locked}
                  >
                    <img className="w-item__kid" src={playerKid(lookOf({ ...style, [partOf(id)]: id }))} alt="" draggable={false} />
                    <em>{locked ? <Art id="lock" className="w-item__lock" /> : <><Leaf />{PRICES[id]}</>}</em>
                  </button>
                );
                const seedsOf = (isle: number) => SEEDS.filter((seed) => (seed.isle ?? 0) === isle);
                const clothesOf = (isle: number) => Object.keys(PRICES).filter((id) => (CLOTHES_ISLE[id] ?? 0) === isle && !hud.owned.includes(id));
                // Everything from earlier islands stands between the ordinary things.
                const earlier = (isle: number) => isle === 0 || isle < reached;
                const clothes = Object.keys(PRICES).filter((id) => earlier(CLOTHES_ISLE[id] ?? 0) && !hud.owned.includes(id));
                return (
                  <>
                    {reached > 0 && (
                      <>
                        <h3 className="w-shop__fresh">{fmt(w.shop.fresh, { isle: isleNames[reached].name })}</h3>
                        <div className="w-shop__grid">
                          {seedsOf(reached).map((seed) => seedTile(seed))}
                          {clothesOf(reached).map((id) => clothesTile(id))}
                        </div>
                      </>
                    )}
                    <h3>{w.shop.flowers}</h3>
                    <div className="w-shop__grid">{SEEDS.filter((seed) => earlier(seed.isle ?? 0)).map((seed) => seedTile(seed))}</div>
                    {clothes.length > 0 && (
                      <>
                        <h3>{w.shop.clothes}</h3>
                        <div className="w-shop__grid">{clothes.map((id) => clothesTile(id))}</div>
                      </>
                    )}
                    {Object.keys(PRICES).every((id) => hud.owned.includes(id)) && <p>{w.shop.soldOut}</p>}
                    {next > 0 && (
                      <>
                        <h3>
                          {fmt(w.shop.soon, { isle: isleNames[next].name })}
                          <small>{fmt(w.shop.soonHow, { isle: isleNames[next].name, before: isleNames[reached].name })}</small>
                        </h3>
                        <div className="w-shop__grid">
                          {seedsOf(next).map((seed) => seedTile(seed, true))}
                          {clothesOf(next).map((id) => clothesTile(id, true))}
                        </div>
                      </>
                    )}
                  </>
                );
              })()}
            </div>
            {!prize && (
              <button className="btn btn--blue" onClick={() => setPanel(null)}>
                {t.common.close}
              </button>
            )}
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
          level={engine.current?.workshopLevel() ?? 0}
          debug={debug}
          onClose={() => setPanel(null)}
          onDone={() => {
            engine.current?.takeKit();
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

      {panel === 'market' && engine.current instanceof FarmEngine && engine.current.marketDeal() && (
        <Market
          deal={engine.current.marketDeal()!}
          debug={debug}
          onDone={(paid) => {
            (engine.current as FarmEngine).marketDone(paid);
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
  return (
    <img
      className="w-look__me"
      src={playerKid(look, view)}
      style={flip ? { transform: 'scaleX(-1)' } : undefined}
      alt=""
      draggable={false}
    />
  );
}
