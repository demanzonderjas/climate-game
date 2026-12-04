import { useState } from 'react';
import type { FarmEngine } from './farm';
import type { IsleScreenProps } from './isleScreens';
import { BeeHotel } from './BeeHotel';
import { Compost } from './Compost';
import { Kaas } from './Kaas';
import { Market } from './Market';
import { Melken } from './Melken';
import { Slagerij } from './Slagerij';
import { Slakken } from './Slakken';
import { Truck } from './Truck';

// Boereneiland's screens: loaded with the island (see islands.ts), opened by World for its panels.

export function FarmScreens({ engine, panel, debug, close }: IsleScreenProps) {
  const e = engine as FarmEngine;
  /** Bumped when the market customer gets a new deal with the screen still open (see FarmEngine.marketDone). */
  const [dealNo, setDealNo] = useState(0);
  switch (panel) {
    case 'market': {
      const deal = e.marketDeal();
      return deal ? (
        <Market
          deal={deal}
          debug={debug}
          key={dealNo}
          onDone={(result) => {
            // Talked into vegetables instead: the same customer, a new deal, the screen stays open.
            if (e.marketDone(result)) setDealNo((n) => n + 1);
            else close();
          }}
        />
      ) : null;
    }
    case 'compost':
      return (
        <Compost
          debug={debug}
          onDone={(fed) => {
            e.compostDone(fed);
            close();
          }}
        />
      );
    case 'hotel':
      return <BeeHotel onDone={close} />;
    case 'truck':
      return (
        <Truck
          sold={e.soldHere()}
          debug={debug}
          onDone={(finished) => {
            e.truckDone(finished);
            close();
          }}
        />
      );
    case 'slagerij':
      return (
        <Slagerij
          animal={e.slagerijAnimal()}
          debug={debug}
          onDone={(done) => {
            e.slagerijDone(done);
            close();
          }}
        />
      );
    case 'slakken':
      return (
        <Slakken
          debug={debug}
          onDone={(won) => {
            e.slakkenDone(won);
            close();
          }}
        />
      );
    case 'melken':
      return (
        <Melken
          debug={debug}
          fact={e.milkFactNow()}
          onDone={(full) => {
            e.milkDone(full);
            close();
          }}
        />
      );
    case 'kaas':
      return (
        <Kaas
          debug={debug}
          round={e.cheeseRound()}
          onDone={(made) => {
            e.cheeseDone(made);
            close();
          }}
        />
      );
  }
  return null;
}
