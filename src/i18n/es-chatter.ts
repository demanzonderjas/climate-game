// What people say when you click them: people walking around town, the children at school, and now
// and then the characters with a job too (see Engine.banter). Every entry is one little conversation:
// one line, or two (a joke: the question, then after "Next" the answer).
// There is a lot of it on purpose, so clicking someone again keeps giving something new.
// Short sentences: a child of six should be able to read them. {name} is the player's name.

type Talk = string[];

/** Names for people walking around, by who they are. */
export const names = {
  kid: ['Leo', 'Mía', 'Sam', 'Noé', 'Maya', 'Marcos', 'Sara', 'Omar', 'Zoe', 'Amir', 'Marta', 'Hugo', 'Priya', 'Jesús', 'Elena', 'Kenji'],
  adult: ['Sr. Johnson', 'Sra. Davis', 'Fátima', 'Pedro', 'Ana', 'Kofi', 'Lucía', 'Ahmed', 'Sofía', 'Marcos', 'Rosa', 'Sra. Brown'],
  old: ['Abuelo Ken', 'Abuela Rosa', 'Sr. Baker', 'Abuela Fatma', 'Abuelo Enrique', 'Sra. Smith', 'Abuelo José', 'Abuela Ana'],
};

/** Anyone can say these. */
const hello: Talk[] = [
  ['¡Hola, {name}! Qué alegría verte.'],
  ['¡Hola! ¿No eres tú ese héroe del clima?'],
  ['¡Buenos días! ¿Dormiste bien?'],
  ['¡Eh, {name}! ¿A dónde vas?'],
  ['¡Hola! Voy a la tienda. ¡Andando, claro!'],
  ['¡Hola! Voy de camino al parque.'],
  ['¡Hola! ¡Qué buen día para estar fuera!'],
  ['¡Hola! Ten cuidado al cruzar la calle.'],
  ['¡Guau, qué rápido eres! Casi no puedo seguirte.'],
  ['¡Hola, {name}! ¿Me saludas con la mano?'],
  ['¡Hola! ¿Sabes dónde está la tienda de la abuela Tina? ¡Ah, sí, allí!'],
  ['¡Hola! Hoy he saludado diez veces. ¡Esta es la once!'],
];

const jokes: Talk[] = [
  ['¿Qué le dijo un semáforo a otro?', '¡No me mires, que me estoy cambiando!'],
  ['¿Qué sale si una vaca va en bici?', '¡Un batido!'],
  ['¿Qué le dijo un muñeco de nieve a otro?', '¿Tú también hueles a zanahoria?'],
  ['¿Por qué el sol no fue al cole?', '¡Porque ya tenía un millón de grados!'],
  ['¿Por qué las abejas tienen el pelo pegajoso?', '¡Porque usan panales!'],
  ['¿Por qué se puso rojo el tomate?', '¡Porque vio cómo se aliñaba la ensalada!'],
  ['¿Qué dijo el caracol encima de la tortuga?', '¡Guuuau!'],
  ['¿Qué es verde y sube y baja?', '¡Un guisante en un ascensor!'],
  ['¿Por qué un panel solar es tan listo?', '¡Siempre tiene ideas brillantes!'],
  ['¿Qué le dijo el molino de viento al viento?', '¡Soy tu mayor fan!'],
  ['¿Por qué las bicis tocan el timbre?', '¡Porque no saben silbar!'],
  ['¿Cuál es la asignatura favorita de un árbol?', '¡La geome-tronco!'],
  ['¿Qué dijo el pato cuando compró bálsamo para los labios?', '¡Póngalo en mi pico!'],
  ['¿Por qué una bici no se puede quedar de pie sola?', '¡Porque está dos-cansada!'],
  ['¿Qué le dijo el volcán a su mamá?', '¡Te lavo mucho!'],
  ['¿Qué le dijo la luna al sol?', 'Tú tienes el día, yo tengo la noche. ¡Es justo!'],
  ['¿Por qué los peces son tan listos?', '¡Porque siempre están en un banco… de peces!'],
  ['¿Cómo se llama un pingüino en el desierto?', '¡Perdido!'],
  ['¿Qué lleva una nube debajo del impermeable?', '¡Un trueno-calzoncillo!'],
  ['¿Por qué las flores tienen tanto sueño?', '¡Porque siempre están en su cama… de flores!'],
  ['¿Cómo se llama un dinosaurio dormido?', '¡Un dino-ronquido!'],
  ['¿Por qué la gallina fue a la biblioteca?', '¡Para coger un libro-cocó-cocó!'],
];

const tips: Talk[] = [
  ['¿Sabías que un árbol limpia mucho aire sucio?'],
  ['Siempre apago la luz cuando salgo de una habitación. ¡Así ahorro electricidad!'],
  ['¿Trayectos cortos? Yo voy andando. ¡Qué aire tan fresco!'],
  ['Siempre llevo una bolsa a la tienda. ¡Nada de bolsas de plástico!'],
  ['En la ciudad, una bici suele ser más rápida que un coche.'],
  ['¡Cierra el grifo mientras te lavas los dientes! Así ahorras agua.'],
  ['Me gusta comer comida de cerca. No tiene que viajar lejos.'],
  ['Ponte un jersey, y no más calefacción. ¡Calentito!'],
  ['¿Juguete roto? Intenta arreglarlo primero. Así no necesitas uno nuevo.'],
  ['¿Sabías que las abejas son muy importantes? ¡Sin abejas, no hay manzanas!'],
  ['Mis paneles solares hacen electricidad con el sol. Incluso cuando está un poco nublado.'],
  ['¿Ropa vieja? La regalo. Así tiene una segunda vida.'],
  ['Una botella de agua se puede rellenar una y otra vez. Práctico, ¿verdad?'],
  ['Apago mi consola del todo, no la dejo en espera.'],
];

const kind: Talk[] = [
  ['¡Lo estás haciendo muy bien, héroe!'],
  ['He oído todo lo que haces. ¡Bien hecho!'],
  ['Gracias por cuidar tan bien de la isla.'],
  ['¿Sabes lo que eres? ¡Un auténtico héroe!'],
  ['Siempre estás tan alegre. A mí también me hace feliz.'],
  ['Sin ti, aquí no estaría tan bonito.'],
];

/** Children say these too. */
const kid: Talk[] = [
  ['¿Jugamos al pilla-pilla? ¡Tú la llevas!', 'Jaja, es broma. Tengo que irme a casa.'],
  ['¡Hoy he hecho un dibujo del sol!'],
  ['¡Sé ir en bici sin ruedines!'],
  ['¿Sabes cuál es mi animal favorito?', '¡El erizo! Son tan monos.'],
  ['He encontrado un caracol. Le he puesto Turbo.'],
  ['¡Mi profe dice que ayudas mucho!'],
  ['¡Cuando sea mayor, yo también quiero ser héroe del clima!'],
  ['¡Hoy he aprobado mi examen de seguridad en bici!'],
  ['Colecciono piedras bonitas. ¡Ya tengo diecisiete!'],
  ['Corro rapidísimo. ¡Mira!', 'Vale, quizá otro día.'],
  ['Mi hermanito solo tiene dos años. ¡Lo único que dice es: coche!'],
  ['¿Quieres ser mi amigo? ¿Sí? ¡Hurra!'],
];

/** Grown-ups say these too. */
const adult: Talk[] = [
  ['Voy al trabajo en bici todos los días. ¡Me encanta!'],
  ['Acabo de comprar pan fresco en la panadería. Huele tan bien.'],
  ['Mi perro me espera en casa. Pronto iremos a pasear.'],
  ['Trabajo en la biblioteca. ¿Vienes a coger un libro prestado?'],
  ['Tengo un huerto. ¡Mis tomates están casi rojos!'],
  ['Mis hijos quieren ser como tú cuando sean mayores.'],
  ['Antes iba en coche a todas partes. Ahora ando más. ¡Es mucho más divertido!'],
];

/** Grandparents say these too. */
const old: Talk[] = [
  ['Cuando yo era pequeño, todo el mundo iba en bici. ¡Me alegra que vuelva!'],
  ['Doy un pequeño paseo todos los días. ¡Me mantiene joven!'],
  ['Entonces ni siquiera teníamos tele. Y aun así nos divertíamos.'],
  ['¿Quieres un caramelo? Ay, se me han olvidado. ¡La próxima vez!'],
  ['Mi nieta tiene tu edad. Podríais ser amigos.'],
  ['Una vez construí mi propia bici. ¡Con piezas viejas!'],
  ['¿Sabes el secreto de una vida larga?', '¡Una manzana al día y una gran sonrisa!'],
];

/** While the island is still sick. */
const sick: Talk[] = [
  ['Cof, cof… ¡este smog! Menos mal que estás aquí.'],
  ['Espero que el aire vuelva a estar limpio pronto.'],
  ['Uf, tantos coches. Prefiero andar.'],
  ['Casi no veo el sol a través de este cielo gris.'],
];

export const chatter = { names, hello, jokes, tips, kind, kid, adult, old, sick };
