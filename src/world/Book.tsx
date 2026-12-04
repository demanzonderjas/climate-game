import './Book.css';
import { useState } from 'react';
import { Art } from '../components/Art';
import { fmt, useT } from '../i18n';
import { play } from '../lib/sound';
import type { Entry, Page } from './doeboek';

/**
 * The Doe-boek: a tab for every island (and one for the shop), with everything to do there as
 * stickers. Done has a green tick, locked is grey with a padlock. Tap a sticker to read how it
 * works, or how it opens.
 */
export function Book({ pages, start, here, face, clothes, onRename, onClose }: {
  pages: Page[];
  /** The page that opens first. */
  start: number;
  /** The island the player is on: its animals can get a name from the book. */
  here: number;
  /** The player's own face and clothes, for the stickers about dressing up. */
  face: string;
  clothes: string;
  onRename: (animal: string) => void;
  onClose: () => void;
}) {
  const t = useT();
  const b = t.world.doeboek;
  const [at, setAt] = useState(start);
  const [picked, setPicked] = useState<string | null>(null);
  const page = pages[at];
  const chosen = page.sections.flatMap((s) => s.entries).find((e) => e.key === picked) ?? null;
  const src = (e: Entry) => (e.pic === 'face' ? face : e.pic === 'clothes' ? clothes : null);

  const pic = (e: Entry, className = 'doe__pic') => {
    const own = src(e);
    return own ? <img className={`art ${className}`} src={own} alt="" draggable={false} /> : <Art id={e.art} className={className} />;
  };

  return (
    <div className="modal" onClick={onClose}>
      <div className="modal__box doe" onClick={(e) => e.stopPropagation()}>
        <header className="doe__head">
          <Art id="doeboek" className="doe__icon" />
          <div className="doe__who">
            <h2>{b.title}</h2>
            <p>{b.hint}</p>
          </div>
          <button className="icon-btn modal__x" onClick={onClose} aria-label={t.common.close}>
            ✕
          </button>
        </header>

        <nav className="doe__tabs" role="tablist">
          {pages.map((p, i) => (
            <button
              key={p.id}
              role="tab"
              aria-selected={i === at}
              className={`doe__tab${i === at ? ' doe__tab--on' : ''}${p.open ? '' : ' doe__tab--locked'}`}
              onClick={() => {
                play('page');
                setAt(i);
                setPicked(null);
              }}
            >
              <span className="doe__tabpic">
                <Art id={p.art} />
                {!p.open && <Art id="lock" className="doe__tablock" />}
                {p.open && p.done === p.total && <i className="doe__tick doe__tick--small" aria-hidden />}
              </span>
              <span className="doe__tabname">{p.name}</span>
              {p.open && (
                <small>
                  {p.done}/{p.total}
                </small>
              )}
            </button>
          ))}
        </nav>

        <div className="doe__page" key={page.id}>
          <div className="doe__title">
            <h3>{page.name}</h3>
            <div className="doe__meter" aria-label={fmt(b.progress, { n: page.done, total: page.total })}>
              <i style={{ width: `${(page.done / Math.max(1, page.total)) * 100}%` }} />
              <span>{fmt(b.progress, { n: page.done, total: page.total })}</span>
            </div>
          </div>
          {!page.open && (
            <div className="doe__locked">
              <Art id="lock" />
              <span>{page.lock}</span>
            </div>
          )}
          {page.sections.map((sec) =>
            sec.entries.length === 0 ? null : (
              <section key={sec.id} className="doe__section">
                <h4>
                  {sec.title}
                  <small>
                    {sec.entries.filter((e) => e.state === 'done').length}/{sec.entries.length}
                  </small>
                </h4>
                <div className={sec.id === 'animals' ? 'doe__grid doe__grid--animals' : 'doe__grid'}>
                  {sec.entries.map((e) => (
                    <button
                      key={e.key}
                      className={`doe__item doe__item--${e.state}${e.now ? ' doe__item--now' : ''}${e.key === picked ? ' doe__item--picked' : ''}${sec.id === 'animals' && e.state !== 'done' ? ' doe__item--hidden' : ''}`}
                      onClick={() => {
                        play('tap');
                        setPicked(e.key === picked ? null : e.key);
                      }}
                    >
                      <span className="doe__sticker">
                        {pic(e)}
                        {e.state === 'done' && <i className="doe__tick" aria-hidden />}
                        {e.state === 'locked' && <Art id="lock" className="doe__lock" />}
                        {e.count && e.state !== 'done' && e.state !== 'locked' && (
                          <b className="doe__count">
                            {e.count[0]}/{e.count[1]}
                          </b>
                        )}
                      </span>
                      {e.pet && <b className="doe__pet">{e.pet}</b>}
                      <span className="doe__name">{e.name}</span>
                    </button>
                  ))}
                </div>
              </section>
            ),
          )}
        </div>

        <footer className={`doe__info${chosen ? ` doe__info--${chosen.state}` : ''}`}>
          {chosen ? (
            <>
              <span className={`doe__infopic${chosen.animal && chosen.state !== 'done' ? ' doe__item--hidden' : ''}`}>{pic(chosen, '')}</span>
              <span className="doe__infotext">
                <small>{chosen.now ? b.states.now : b.states[chosen.state]}</small>
                <b>{chosen.pet ? `${chosen.pet} (${chosen.name})` : chosen.name}</b>
                <span>{chosen.how}</span>
              </span>
              {chosen.animal && chosen.state === 'done' && at === here && (
                <button className="btn btn--blue doe__rename" onClick={() => onRename(chosen.animal!)}>
                  {t.world.pets.title}
                </button>
              )}
            </>
          ) : (
            <span className="doe__infotext doe__infotext--tip">{b.tap}</span>
          )}
        </footer>
      </div>
    </div>
  );
}
