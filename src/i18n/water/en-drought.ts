import type { DroughtText } from '../../world/water/droughtText';

// English: a dry summer: the weirs, the wet marsh, the water tank sums.
// Short sentences: a child of six should be able to read them. Keep nl-drought.ts and en-drought.ts in step.

const text: DroughtText = {
  job: {
    title: 'Hold on to the water',
    intro: [
      'Phew, what a dry summer! The ditches are nearly empty and the field is cracking.',
      'There are weirs in the polder’s ditches. Set them right: then the water stops running away.',
      'The marsh is drying out too. Plant reeds there and close the drain. And work out with Sami how much water a home uses in a day!',
    ],
    done: [
      'There’s enough water, even in a dry summer!',
      'Hold water where it falls. A wet marsh stores water, and the CO₂ stays in the ground.',
      'And if you save water at home, there’s water left over.',
    ],
    steps: [
      'Set the weirs in the polder’s ditches ({n} of {of})',
      'Plant reeds in the marsh ({n} of {of})',
      'Close the marsh’s drain',
      'Do the sums at Sami’s water tank ({n} of {of})',
    ],
    labels: ['Set the weir', 'Plant', 'Close', 'Work it out'],
  },
  labels: {
    weir: 'Set the weir',
    weirAgain: 'Set the weir again',
    take: 'Take a reed plant',
    plant: 'Plant the reed',
    drain: 'Close the drain',
    tank: 'Work it out',
    tankAgain: 'Work it out again',
  },
  hints: {
    marshDry: 'The marsh is dry and sinking. See the grey puffs? Dry peat lets go of CO₂. That warms the earth.',
    already: 'You are already holding a reed plant! Take that one to a bare spot by the pond first. Follow the yellow arrow.',
    toSpot: 'Take the reed to a bare spot by the pond.',
    planted: 'There it stands! Reeds hold the water. {n} to go.',
    reedsDone: 'All the reeds are in! Now close the drain. Then the water stops running away.',
    drainShut: 'The drain is closed. Now the water stays in the marsh. Plant some reeds too!',
    marshWet: 'The marsh is wet again! Wet peat stores water for dry days. And the CO₂ stays in the ground.',
    weirSet: 'The weir is set right. Look, the water stays in the ditch! {n} to go.',
    weirsDone: 'All the weirs are set right! The ditches hold their water, even when it’s dry.',
  },
  weirs: {
    title: 'The weirs',
    back: 'Back',
    rounds: [
      {
        ask: 'The weirs are low. All the water runs away! Drag each weir up, until the roots stand in the water.',
        right: 'Every field has water! A weir holds the water in the ditch.',
      },
      {
        ask: 'One weir is too high here. The water runs over the field! Set each weir right: not too high and not too low.',
        right: 'Not too wet and not too dry! With a weir you set the water for the whole field.',
      },
      {
        ask: 'The field in the middle lies high. Look closely: a high weir also holds back the water before the weir in front of it.',
        right: 'Well done! One weir can hold the water for two fields.',
      },
    ],
    states: { dry: 'too dry', ok: 'good', flood: 'too wet' },
    signs: { inflow: 'The water comes in here', canal: 'To the canal' },
    help: {
      dryUp: 'Field {field} is too dry. Set weir {weir} higher.',
      floodDown: 'Field {field} is too wet. Set weir {weir} lower.',
      marks: 'Look at the yellow line by each weir. That’s how high it should be.',
    },
    notYet: 'Not right yet. The roots must stand in the water. But the field must not flood.',
    done: 'Lock the weir',
  },
  budget: {
    title: 'The water tank',
    back: 'Back',
    day: 'Day {n}',
    units: { bucket: ['bucket', 'buckets'], litre: ['litre', 'litres'] },
    bucketIs: 'One bucket is 10 litres.',
    needs: { wash: 'Washing', toilet: 'The toilet', teeth: 'Brushing teeth', garden: 'The garden', drink: 'Drinking and cooking', dishes: 'The dishes', laundry: 'The laundry' },
    uses: {
      shower: 'Short shower',
      longShower: 'Long shower',
      bath: 'A bath',
      flush: 'Flushing',
      cup: 'With a cup',
      tapOn: 'Tap running',
      barrel: 'With rain water',
      hose: 'With the hose',
      drink: 'Drinking and cooking',
      dishes: 'In a bowl',
      laundry: 'Wash today',
      laundryLater: 'Wait until the machine is full',
    },
    asks: {
      shower: 'You shower for {a} minutes. Every minute takes {b} {unit}. How much is that together?',
      flush: 'You flush the toilet {a} times. Every flush takes {b} {unit}. How much is that together?',
      tapOn: 'You brush for {a} minutes with the tap running. Every minute takes {b} {unit}. How much is that together?',
      hose: 'You spray for {a} minutes with the hose. Every minute takes {b} {unit}. How much is that together?',
    },
    askWrong: 'Count again. Each picture is one time.',
    askHelp: 'Let’s count together: {sum}.',
    askRight: 'Right! That takes {n} {unit}.',
    choose: 'The tank holds {tank} {unit} for today. Choose one way in each row: drag it to the tank. Does it all fit?',
    chooseDry: 'It has been dry for weeks. Today the tank holds only {tank} {unit}. Choose one way in each row. Does it all fit?',
    missing: 'First choose one way in each row.',
    test: 'Open the tap',
    over: 'That doesn’t fit! The tank is empty before the day is over. You are {n} {unit} short.',
    overHelp: 'You are {n} {unit} short. Choose the thrifty way: it is blinking.',
    fits: 'It fits! The tank held {tank} {unit}. You use {used}. How much is left?',
    leftWrong: 'Look at the tank again. How much blue is left?',
    leftHelp: 'Let’s work it out together: {sum}.',
    left: 'You have {n} {unit} left. That’s water for a dry day!',
    leftNone: 'All gone! Nothing is left. It only just fits.',
    full: 'full',
    free: 'left',
    short: 'short',
    nothing: 'nothing',
    go: 'Go on',
    next: 'Next day',
    done: 'Done',
    lessons: [
      'A bath takes much more water than a short shower. And turning off the tap while you brush saves water too!',
      'In a dry summer every drop counts. Rain water from the barrel takes no drinking water!',
    ],
  },
};

export default text;
