import './Power.css';
import { useState } from 'react';
import { artUrl } from '../components/Art';
import { useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play } from '../lib/sound';

// The power meter by IJseiland's station, up close. Every lamp on the meter stands for something that makes
// power for the camp: the diesel engine, and each wind turbine and solar panel on its site. Pick the weather
// (sun, wind, both, the polar night) and see which of them make power then: panels need light, turbines
// need wind, and when there is neither the battery helps out. That is why the camp has both, and a battery.

export type PowerMode = 'sun' | 'wind' | 'both' | 'night';
export type PowerSpec = { sites: { kind: 'turbine' | 'panel'; built: boolean }[]; diesel: boolean };

type Props = { spec: PowerSpec; onDone: () => void };

const MODES: { key: PowerMode; art: string[] }[] = [
  { key: 'sun', art: ['sun'] },
  { key: 'wind', art: ['wx-wind'] },
  { key: 'both', art: ['sun', 'wx-wind'] },
  { key: 'night', art: ['wx-nacht'] },
];

const works = (kind: 'turbine' | 'panel', mode: PowerMode) => (kind === 'turbine' ? mode === 'wind' || mode === 'both' : mode === 'sun' || mode === 'both');

export function Power({ spec, onDone }: Props) {
  const t = useT();
  const s = (t.isles.ijs.ice ?? NL.ijs.ice!).power;
  const [mode, setMode] = useState<PowerMode | null>(null);
  const [tried, setTried] = useState<PowerMode[]>([]);
  const built = (kind: 'turbine' | 'panel') => spec.sites.some((x) => x.built && x.kind === kind);
  /** Nothing is built yet that makes power in this weather (in the polar night: nothing that filled the battery). */
  const missing = mode === 'sun' ? !built('panel') : mode === 'wind' ? !built('turbine') : mode !== null && !built('panel') && !built('turbine');
  const say = mode ? (missing ? s.missing[mode] : s.modes[mode].say) : `${s.intro}${spec.diesel ? ` ${s.diesel}` : ''}`;
  const clean = spec.sites.some((x) => x.built && mode && works(x.kind, mode));
  const battery: 'charge' | 'give' | 'off' = mode === 'night' ? (missing ? 'off' : 'give') : clean ? 'charge' : 'off';

  const pick = (m: PowerMode) => {
    play('click');
    // Something that stands makes power in this weather: it hums up. In the polar night it all runs down.
    if (m === 'night') play('power-down', { at: 0.08, vol: 0.4 });
    else if (spec.sites.some((x) => x.built && works(x.kind, m))) play('power-up', { at: 0.08, vol: 0.7 });
    setMode(m);
    setTried((k) => (k.includes(m) ? k : [...k, m]));
  };

  return (
    <div className={['sci', 'pw', mode === 'night' ? 'is-night' : mode === 'wind' ? 'is-wind' : 'is-day'].join(' ')}>
      <header className="cp__head">
        <h2>{s.title}</h2>
        <button className="icon-btn" onClick={onDone} aria-label={s.back}>
          ✕
        </button>
      </header>

      <p className="cp__say" key={say}>
        {say}
      </p>

      {/* The meter as it stands in the camp: a lamp per source. */}
      <div className="pw__meter">
        <i className={spec.diesel ? 'pw__lamp is-diesel' : 'pw__lamp'} />
        {spec.sites.map((x, i) => (
          <i key={i} className={x.built && mode && works(x.kind, mode) ? 'pw__lamp is-on' : 'pw__lamp'} style={{ animationDelay: `${i * 0.15}s` }} />
        ))}
        <i className={battery === 'give' ? 'pw__lamp is-battery' : 'pw__lamp is-hidden'} />
      </div>

      <div className="pw__field" style={{ ['--n' as string]: spec.sites.length + 2 }}>
        <div className={spec.diesel ? 'pw__thing is-dirty' : 'pw__thing is-stopped'}>
          <div className={spec.diesel ? 'pw__pic' : 'pw__pic is-todo'}>
            <img src={artUrl('generator')} alt="" draggable={false} />
            {spec.diesel && (
              <span className="pw__smoke">
                <i />
                <i />
                <i />
              </span>
            )}
          </div>
          <b>{s.names.diesel}</b>
          <small>{spec.diesel ? s.state.dirty : s.state.off}</small>
        </div>
        {(['turbine', 'panel'] as const).map((kind) => {
          // The same things stand together under one name, so the names never run into each other.
          const list = spec.sites.map((x, i) => ({ ...x, i })).filter((x) => x.kind === kind);
          if (!list.length) return null;
          const any = list.some((x) => x.built);
          const on = any && mode !== null && works(kind, mode);
          return (
            <div key={kind} className={['pw__thing', `is-${kind}`, on && 'is-on'].filter(Boolean).join(' ')}>
              <div className="pw__pics">
                {list.map((x) => (
                  <div key={x.i} className={['pw__pic', !x.built && 'is-todo', x.built && on && 'is-live'].filter(Boolean).join(' ')}>
                    {kind === 'turbine' ? (
                      <>
                        <img src={artUrl('windturbine-mast')} alt="" draggable={false} />
                        <img className="pw__blades" src={artUrl('windturbine-wieken')} alt="" draggable={false} style={{ animationDelay: `${-x.i * 0.3}s` }} />
                      </>
                    ) : (
                      <img src={artUrl('paneel')} alt="" draggable={false} />
                    )}
                  </div>
                ))}
              </div>
              <b>{list.length > 1 ? s.names[`${kind}s`] : s.names[kind]}</b>
              <small>{!any ? s.state.todo : on ? s.state.on : s.state.off}</small>
            </div>
          );
        })}
        <div className={['pw__thing', 'is-battery', battery !== 'off' && `is-${battery}`].filter(Boolean).join(' ')}>
          <div className="pw__pic">
            <img src={artUrl('batterij')} alt="" draggable={false} />
          </div>
          <b>{s.names.battery}</b>
          <small>{battery === 'charge' ? s.state.charge : battery === 'give' ? s.state.give : s.state.off}</small>
        </div>
      </div>

      <div className="pw__modes">
        {MODES.map((m) => (
          <button key={m.key} className={['pw__mode', mode === m.key && 'is-on', tried.includes(m.key) && 'is-seen'].filter(Boolean).join(' ')} onClick={() => pick(m.key)} data-use={mode === null && m.key === MODES[0].key ? 'mode' : undefined}>
            <span>
              {m.art.map((a) => (
                <img key={a} src={artUrl(a)} alt="" draggable={false} />
              ))}
            </span>
            <b>{s.modes[m.key].label}</b>
          </button>
        ))}
      </div>
      {tried.length === MODES.length && (
        <button className="btn btn--big btn--green" onClick={onDone}>
          {s.close}
        </button>
      )}
    </div>
  );
}
