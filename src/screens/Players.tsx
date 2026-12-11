import { useState } from 'react';
import { LanguagePicker } from '../components/LanguagePicker';
import { fmt, useT } from '../i18n';
import { play } from '../lib/sound';
import { ageOf, saveAge } from '../state/age';
import { MAX_PLAYERS, players, removePlayer } from '../state/profiles';
import { Age } from './Age';
import { playerKid, useDollReady } from '../world/doll';
import { loadStyle, lookOf } from '../world/looks';

/** The first screen: every player on this device as their own character, and a place for a new one. */
export function Players({ onPick, onAdd }: { onPick: (id: string) => void; onAdd: () => void }) {
  useDollReady();
  const t = useT();
  const p = t.players;
  const [ids, setIds] = useState(players);
  const [editing, setEditing] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  /** The player whose age is being changed. */
  const [ageing, setAgeing] = useState<string | null>(null);
  const styles = Object.fromEntries(ids.map((id) => [id, loadStyle(id)]));
  const nameOf = (id: string) => styles[id].name.trim() || p.noName;

  if (ageing) {
    return (
      <Age
        now={ageOf(ageing)}
        onPick={(n) => {
          saveAge(n, ageing);
          setAgeing(null);
        }}
        onClose={() => setAgeing(null)}
      />
    );
  }

  return (
    <div className="players">
      <LanguagePicker variant="corner" />
      <h1 className="logo">
        <span>{t.app.logo[0]}</span>
        <span>{t.app.logo[1]}</span>
      </h1>
      <h2 className="players__title">{p.title}</h2>
      <div className="players__row">
        {ids.map((id) => (
          <div key={id} className="players__slot">
            <button
              className="players__card"
              disabled={editing}
              onClick={() => {
                play('tap');
                onPick(id);
              }}
            >
              <span className="players__stage">
                <img src={playerKid(lookOf(styles[id]))} alt="" draggable={false} />
              </span>
              <b>{nameOf(id)}</b>
            </button>
            {editing && (
              <button className="players__x" onClick={() => (play('hmm'), setRemoving(id))} aria-label={fmt(p.remove, { name: nameOf(id) })}>
                ✕
              </button>
            )}
            {editing && ageOf(id) !== null && (
              <button className="players__age" onClick={() => (play('tap'), setAgeing(id))} aria-label={fmt(p.age.change, { name: nameOf(id) })}>
                {fmt(p.age.years, { n: ageOf(id)! })}
              </button>
            )}
          </div>
        ))}
        {!editing && ids.length < MAX_PLAYERS && (
          <button
            className="players__card players__card--add"
            onClick={() => {
              play('tap');
              onAdd();
            }}
          >
            <span className="players__stage">
              <i aria-hidden>+</i>
            </span>
            <b>{p.add}</b>
          </button>
        )}
      </div>
      {ids.length > 0 && (
        <button className="w-parents w-parents--light" onClick={() => setEditing(!editing)}>
          {editing ? p.done : p.edit}
        </button>
      )}

      {removing && (
        <div className="modal" onClick={() => setRemoving(null)}>
          <div className="modal__box" onClick={(e) => e.stopPropagation()}>
            <p className="modal__warn">{fmt(p.removeConfirm, { name: nameOf(removing) })}</p>
            <div className="btn-row">
              <button
                className="btn btn--coral"
                onClick={() => {
                  removePlayer(removing);
                  const left = players();
                  setIds(left);
                  setRemoving(null);
                  if (!left.length) setEditing(false);
                }}
              >
                {p.removeYes}
              </button>
              <button className="btn btn--ghost" onClick={() => setRemoving(null)}>
                {p.removeNo}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
