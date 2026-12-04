import { createElement, lazy, Suspense, type ComponentType } from 'react';

type PropsOf<C> = C extends ComponentType<infer P> ? P : never;

/**
 * A screen in its own chunk: a named export loaded the first time it is shown (nothing is drawn while
 * it loads), with `preload()` to fetch it ahead of time.
 */
export function lazyNamed<M, K extends keyof M>(load: () => Promise<M>, name: K) {
  let started: Promise<M> | null = null;
  const fetch = () =>
    (started ??= load().catch((err: unknown) => {
      // A failed load (no network) may be tried again the next time.
      started = null;
      throw err;
    }));
  const Inner = lazy(() => fetch().then((m) => ({ default: m[name] as ComponentType<object> })));
  const Screen = (props: PropsOf<M[K]>) => <Suspense fallback={null}>{createElement(Inner, props as object)}</Suspense>;
  Screen.preload = () => void fetch().catch(() => undefined);
  return Screen;
}
