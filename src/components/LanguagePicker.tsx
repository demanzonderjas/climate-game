import './LanguagePicker.css';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { changeLocale, getLocale, LANGUAGE_NAMES, LOCALES, useT, type Locale } from '../i18n';
import { play } from '../lib/sound';
import { IconGlobe } from './Icons';

// Choosing the language, for anyone: not tucked away with the grown-ups' settings.
//   corner  a globe with the language's name in the top corner of a screen; a tap opens the list.
//   row     every language as a button, side by side (in the profile and the parents' screen).
// Each language is written in that language, so a child who can't read this one still finds their own.
// Switching reloads the page (see changeLocale): `onBeforeSwitch` saves what must not be lost.

const CODES = Object.keys(LOCALES) as Locale[];

/** `small`: a row of short buttons, for a screen that has other things on it too (the profile). */
export function LanguagePicker({ variant, small, onBeforeSwitch }: { variant: 'corner' | 'row'; small?: boolean; onBeforeSwitch?: () => void }) {
  const label = useT().parents.language;
  const now = getLocale();
  const pick = (code: Locale) => {
    play('tap');
    changeLocale(code, onBeforeSwitch);
  };
  const choices = (className: (code: Locale) => string) =>
    CODES.map((code) => (
      <button key={code} lang={code} className={className(code)} aria-pressed={code === now} onClick={() => pick(code)}>
        {LANGUAGE_NAMES[code]}
      </button>
    ));

  if (variant === 'row') {
    return (
      <div className={small ? 'lang-row lang-row--small' : 'lang-row'} role="group" aria-label={label}>
        {choices((code) => (code === now ? 'btn btn--blue' : 'btn btn--ghost'))}
      </div>
    );
  }
  return <Corner label={label} now={now} choices={choices} />;
}

function Corner({ label, now, choices }: { label: string; now: Locale; choices: (className: (code: Locale) => string) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  // A tap anywhere else closes the list.
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);
  return (
    <div className="lang-corner" ref={box}>
      <button
        className="lang-corner__btn"
        aria-label={`${label}: ${LANGUAGE_NAMES[now]}`}
        aria-expanded={open}
        onClick={() => {
          play('tap');
          setOpen(!open);
        }}
      >
        <IconGlobe size={22} />
        <span>{LANGUAGE_NAMES[now]}</span>
      </button>
      {open && <div className="lang-corner__list">{choices((code) => (code === now ? 'lang-corner__opt lang-corner__opt--on' : 'lang-corner__opt'))}</div>}
    </div>
  );
}
