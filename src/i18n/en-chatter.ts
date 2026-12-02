// What people say when you click them: people walking around town, the children at school, and now
// and then the characters with a job too (see Engine.banter). Every entry is one little conversation:
// one line, or two (a joke: the question, then after "Next" the answer).
// There is a lot of it on purpose, so clicking someone again keeps giving something new.
// Short sentences: a child of six should be able to read them. {name} is the player's name.

type Talk = string[];

/** Names for people walking around, by who they are. */
export const names = {
  kid: ['Leo', 'Mia', 'Sam', 'Noah', 'Maya', 'Finn', 'Sara', 'Omar', 'Zoe', 'Amir', 'Lily', 'Luke', 'Priya', 'Jesse', 'Nora', 'Kenji'],
  adult: ['Mr Johnson', 'Mrs Davis', 'Fatima', 'Peter', 'Anna', 'Kofi', 'Lisa', 'Ahmed', 'Sophie', 'Mark', 'Rosa', 'Mrs Brown'],
  old: ['Grandpa Ken', 'Grandma Rose', 'Mr Baker', 'Grandma Fatma', 'Grandpa Henry', 'Mrs Smith', 'Grandpa Joe', 'Grandma Ann'],
};

/** Anyone can say these. */
const hello: Talk[] = [
  ['Hi {name}! So nice to see you.'],
  ['Hello! Aren’t you that climate hero?'],
  ['Good morning! Did you sleep well?'],
  ['Hey {name}! Where are you going?'],
  ['Hi! I’m going to the shop. On foot, of course!'],
  ['Hi! I’m on my way to the park.'],
  ['Hello! What a nice day to be outside!'],
  ['Hi! Be careful when you cross the road.'],
  ['Wow, you are fast! I can hardly keep up.'],
  ['Hello {name}! Will you wave back?'],
  ['Hi! Do you know where Grandma Tine’s shop is? Oh yes, over there!'],
  ['Hi! I waved ten times today. This is eleven!'],
];

const jokes: Talk[] = [
  ['What did one traffic light say to the other?', 'Don’t look, I’m changing!'],
  ['What do you get when a cow rides a bike?', 'A milkshake!'],
  ['What did one snowman say to the other?', 'Do you smell carrots too?'],
  ['Why didn’t the sun go to school?', 'It already had a million degrees!'],
  ['Why do bees have sticky hair?', 'They use honeycombs!'],
  ['Why did the tomato turn red?', 'It saw the salad dressing!'],
  ['What did the snail say on the turtle’s back?', 'Wheee!'],
  ['What is green and goes up and down?', 'A pea in a lift!'],
  ['Why is a solar panel so smart?', 'It always has bright ideas!'],
  ['What did the wind turbine say to the wind?', 'I’m your biggest fan!'],
  ['Why do bikes ring their bells?', 'Because they can’t whistle!'],
  ['What is a tree’s favourite subject?', 'Geome-tree!'],
  ['What did the duck say when it bought lip balm?', 'Put it on my bill!'],
  ['Why can’t a bike stand up by itself?', 'It’s two tired!'],
  ['What did the volcano say to its mum?', 'I lava you!'],
  ['What did the moon say to the sun?', 'You get the day, I get the night. Fair is fair!'],
  ['Why are fish so smart?', 'They are always in a school!'],
  ['What do you call a penguin in the desert?', 'Lost!'],
  ['What does a cloud wear under its raincoat?', 'Thunderwear!'],
  ['Why are flowers so sleepy?', 'They are always in bed!'],
  ['What do you call a sleeping dinosaur?', 'A dino-snore!'],
  ['Why did the chicken go to the library?', 'To get a book-book-book!'],
];

const tips: Talk[] = [
  ['Did you know a tree cleans lots of dirty air?'],
  ['I always turn off the light when I leave a room. That saves power!'],
  ['Short trips? I just walk. Nice fresh air!'],
  ['I always take a bag to the shop. No plastic bags!'],
  ['In town, a bike is often faster than a car.'],
  ['Turn off the tap while you brush your teeth! That saves water.'],
  ['I like to eat food from close by. It does not have to travel far.'],
  ['Put on a jumper, not more heating. Nice and warm!'],
  ['Broken toy? Try to fix it first. Then you don’t need a new one.'],
  ['Did you know bees are very important? No bees, no apples!'],
  ['My solar panels make power from the sun. Even when it is a bit cloudy.'],
  ['Old clothes? I give them away. Then they get a second life.'],
  ['You can fill a water bottle again and again. Handy, right?'],
  ['I turn my game console all the way off, not on standby.'],
];

const kind: Talk[] = [
  ['You are doing really well, hero!'],
  ['I heard about all the things you do. Well done!'],
  ['Thank you for taking such good care of the island.'],
  ['Do you know what you are? A real hero!'],
  ['You are always so cheerful. It makes me happy too.'],
  ['Without you, it would not be so nice here.'],
];

/** Children say these too. */
const kid: Talk[] = [
  ['Shall we play tag? You’re it!', 'Haha, just kidding. I have to go home.'],
  ['I made a drawing of the sun today!'],
  ['I can ride my bike without training wheels!'],
  ['Do you know my favourite animal?', 'A hedgehog! They are so cute.'],
  ['I found a snail. I call him Turbo.'],
  ['My teacher says you help a lot!'],
  ['When I grow up, I want to be a climate hero too!'],
  ['I passed my bike safety test today!'],
  ['I collect pretty stones. I have seventeen already!'],
  ['I can run super fast. Watch!', 'Okay, maybe another time.'],
  ['My little brother is only two. All he says is: car!'],
  ['Will you be my friend? Yes? Hooray!'],
];

/** Grown-ups say these too. */
const adult: Talk[] = [
  ['I ride my bike to work every day. I love it!'],
  ['I just got fresh bread from the bakery. It smells so good.'],
  ['My dog is waiting at home. Soon we will go for a walk.'],
  ['I work at the library. Will you come and borrow a book?'],
  ['I have a vegetable garden. My tomatoes are almost red!'],
  ['My children want to be just like you when they grow up.'],
  ['I used to drive everywhere. Now I walk more. It’s much more fun!'],
];

/** Grandparents say these too. */
const old: Talk[] = [
  ['When I was little, everyone rode a bike. I’m glad it’s coming back!'],
  ['I go for a little walk every day. It keeps me young!'],
  ['We didn’t even have a TV back then. And we still had fun.'],
  ['Would you like a sweet? Oh, I forgot them. Next time!'],
  ['My grandchild is just as old as you. You could be friends.'],
  ['I once built my own bike. From old parts!'],
  ['Do you know the secret to a long life?', 'An apple a day and a big smile!'],
];

/** While the island is still sick. */
const sick: Talk[] = [
  ['Cough, cough… this smog! Good thing you’re here.'],
  ['I hope the air is clean again soon.'],
  ['Phew, all those cars. I’d rather walk.'],
  ['I can hardly see the sun through this grey sky.'],
];

export const chatter = { names, hello, jokes, tips, kind, kid, adult, old, sick };
