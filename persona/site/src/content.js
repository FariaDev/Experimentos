// Roteiro. Cada estação é um ponto de repouso do scroll; entre elas, a câmera viaja.
// Textos antigos, sempre com tradução e fonte. Nada autoral.

// Anel em ordem caldeia (Saturno → Lua). A subida (Poimandres I,25) percorre do 6 ao 0.
export const RING = [
  { k: 'bauta',   planet: 'Saturnus', metal: 'Plumbum',        g: '♄', tint: [0.78, 0.81, 0.92] },
  { k: 'ornada',  planet: 'Iuppiter', metal: 'Stannum',        g: '♃', tint: [0.93, 0.93, 0.97] },
  { k: 'ferro',   planet: 'Mars',     metal: 'Ferrum',         g: '♂', tint: [1.0, 0.78, 0.68] },
  { k: 'sol',     planet: 'Sol',      metal: 'Aurum',          g: '☉', tint: [1.0, 0.84, 0.56] },
  { k: 'bronze',  planet: 'Venus',    metal: 'Cuprum',         g: '♀', tint: [1.0, 0.8, 0.66] },
  { k: 'chorosa', planet: 'Mercurius',metal: 'Argentum vivum', g: '☿', tint: [0.86, 0.9, 1.0] },
  { k: 'romana',  planet: 'Luna',     metal: 'Argentum',       g: '☽', tint: [0.9, 0.92, 1.0] },
];

const CH = 'Corpus Hermeticum I (Poimandres), 25 — ed. Parthey, 1854';
const TS = 'Tabula Smaragdina — De alchemia, Nuremberg, 1541';

// Zonas na ordem da subida: Lua primeiro.
export const ZONES = [
  { ring: 6, n: 'α′', v: 'o crescer e o minguar', grc: 'καὶ οὕτως ὁρμᾷ λοιπὸν ἄνω διὰ τῆς ἁρμονίας, καὶ τῇ πρώτῃ ζώνῃ δίδωσι τὴν αὐξητικὴν ἐνέργειαν καὶ τὴν μειωτικήν,',
    pt: 'E assim ele se lança para o alto, através da harmonia; e à primeira zona entrega a força de crescer e de minguar,' },
  { ring: 5, n: 'β′', v: 'o ardil', grc: 'καὶ τῇ δευτέρᾳ τὴν μηχανὴν τῶν κακῶν, καὶ τὸν δόλον ἀνενέργητον,',
    pt: 'à segunda, a maquinação dos males e o ardil, já sem efeito,' },
  { ring: 4, n: 'γ′', v: 'o engano do desejo', grc: 'καὶ τῇ τρίτῃ τὴν ἐπιθυμητικὴν ἀπάτην ἀνενέργητον,',
    pt: 'à terceira, o engano do desejo, já sem efeito,' },
  { ring: 3, n: 'δ′', v: 'a soberba', grc: 'καὶ τῇ τετάρτῃ τὴν ἀρχοντικὴν ὑπεριφανίαν ἀπλεονέκτητον,',
    pt: 'à quarta, a soberba de quem manda, já sem cobiça,' },
  { ring: 2, n: 'ε′', v: 'a audácia', grc: 'καὶ τῇ πέμπτῃ τὸ θράσος τὸ ἀνόσιον καὶ τῆς τόλμης τὴν προπέτειαν,',
    pt: 'à quinta, o atrevimento ímpio e a temeridade da audácia,' },
  { ring: 1, n: 'ϛ′', v: 'a riqueza', grc: 'καὶ τῇ ἕκτῃ τὰς ἀφορμὰς τὰς κακὰς τοῦ πλούτου ἀνενεργήτους,',
    pt: 'à sexta, os maus impulsos da riqueza, já sem efeito,' },
  { ring: 0, n: 'ζ′', v: 'a mentira', grc: 'καὶ τῇ ἑβδόμῃ ζώνῃ τὸ ἐνεδρεῦον ψεῦδος.',
    pt: 'e à sétima zona, a mentira que espreita.' },
];

// Pranchas do Splendor Solis (British Library, Harley MS 3469, 1582), em ordem descendente: Saturno → Lua.
// sun/flask: coordenadas uv (0..1, y para baixo) usadas pela câmera.
export const PLATES = [
  { k: 'nigra',     title: 'Sol niger',  planet: null, g: '',  folio: 'f. 30v', top: 0.2,  focus: [0.503, 0.375], sun: [0.503, 0.375, 0.12],
    la: 'Verum, sine mendacio, certum, et verissimum.', pt: 'Verdadeiro, sem mentira, certo e veríssimo.' },
  { k: 'saturnus',  planet: 'Saturnus',  metal: 'Plumbum', g: '♄', folio: 'f. 23', top: 0.07, focus: [0.5, 0.43],
    la: 'Quod est inferius, est sicut quod est superius.', pt: 'O que está embaixo é como o que está em cima.' },
  { k: 'iuppiter',  planet: 'Iuppiter',  metal: 'Stannum', g: '♃', folio: 'f. 24', top: 0.07, focus: [0.5, 0.42],
    la: 'Et quod est superius, est sicut quod est inferius, ad perpetranda miracula rei unius.', pt: 'E o que está em cima é como o que está embaixo, para realizar os milagres de uma só coisa.' },
  { k: 'mars',      planet: 'Mars',      metal: 'Ferrum',  g: '♂', folio: 'f. 25', top: 0.07, focus: [0.5, 0.43],
    la: 'Et sicut res omnes fuerunt ab uno, meditatione unius, sic omnes res natae ab hac una re, adaptatione.', pt: 'E como todas as coisas vieram do uno, pela meditação do uno, assim todas nasceram desta coisa única, por adaptação.' },
  { k: 'sol',       planet: 'Sol',       metal: 'Aurum',   g: '☉', folio: 'f. 26', top: 0.07, focus: [0.5, 0.43],
    la: 'Pater eius est Sol, mater eius est Luna.', pt: 'Seu pai é o Sol, sua mãe é a Lua.' },
  { k: 'venus',     planet: 'Venus',     metal: 'Cuprum',  g: '♀', folio: 'f. 28', top: 0.07, focus: [0.5, 0.43],
    la: 'Portavit illud ventus in ventre suo. Nutrix eius terra est.', pt: 'O vento o trouxe em seu ventre. Sua ama é a terra.' },
  { k: 'mercurius', planet: 'Mercurius', metal: 'Argentum vivum', g: '☿', folio: 'cópia da BnF', top: 0.08, focus: [0.5, 0.42],
    la: 'Separabis terram ab igne, subtile ab spisso, suaviter cum magno ingenio.', pt: 'Separarás a terra do fogo, o sutil do espesso, suavemente, com grande engenho.' },
  { k: 'luna',      planet: 'Luna',      metal: 'Argentum', g: '☽', folio: 'Harley MS 3469', top: 0.07, focus: [0.5, 0.42],
    la: 'Ascendit a terra in coelum, iterumque descendit in terram, et recipit vim superiorum et inferiorum.', pt: 'Sobe da terra ao céu e de novo desce à terra, e recebe a força das coisas de cima e das de baixo.' },
  { k: 'oriens',    title: 'Sol oriens', planet: null, g: '',  folio: 'f. 33v', top: 0.16, focus: [0.5, 0.36], sun: [0.5, 0.36, 0.1],
    la: 'Sic habebis gloriam totius mundi. Ideo fugiet a te omnis obscuritas.', pt: 'Assim terás a glória do mundo inteiro. Por isso toda a obscuridade fugirá de ti.' },
];
export const TS_SRC = TS;
export const CH_SRC = CH;

// Capítulos para o índice lateral.
export const CHAPTERS = [
  { n: 'I',   name: 'Persona' },
  { n: 'II',  name: 'Harmonia' },
  { n: 'III', name: 'Circulus' },
  { n: 'IV',  name: 'Oculus' },
  { n: 'V',   name: 'Splendor solis' },
  { n: 'VI',  name: 'Larva' },
];

// Estações. len = comprimento de scroll em telas até a próxima.
// kind decide o layout da legenda.
export function buildBeats() {
  const B = [];
  B.push({ id: 'hero', ch: 0, len: 1.3 });
  B.push({ id: 'boethius', ch: 0, len: 1.6, cap: { kind: 'right', lang: 'la',
    la: 'Persona vero dicta est a personando.', pt: 'Chama-se persona porque através dela se soa.',
    src: 'Boécio, Contra Eutychen et Nestorium, III' } });
  B.push({ id: 'seneca', ch: 1, len: 1.5, cap: { kind: 'low', lang: 'la',
    la: 'Nemo enim potest personam diu ferre; ficta cito in naturam suam recidunt.',
    pt: 'Ninguém sustenta uma máscara por muito tempo; o fingido logo recai em sua própria natureza.',
    src: 'Sêneca, De clementia, I, 1, 6' } });
  ZONES.forEach((z, i) => {
    const m = RING[z.ring];
    // a subida acelera: cada passagem um pouco mais curta que a anterior; a última leva ao círculo
    // o Sol, no meio das sete, quebra o enquadramento: de frente, legenda embaixo
    // given: o que já foi entregue nas zonas de baixo, riscado (ἀνενέργητον, já sem efeito)
    B.push({ id: 'zone' + i, ch: 1, len: [1.35, 1.15, 1.0, 0.88, 0.76, 0.66, 1.35][i], zone: i, ring: z.ring, cap: { kind: z.ring === 3 ? 'low' : 'right', lang: 'grc',
      kicker: `${m.g}︎ ${m.planet} · ${m.metal}`, la: z.grc, pt: z.pt, src: i === 6 ? CH : (i === 0 ? CH : ''),
      given: ZONES.slice(0, i).map((y) => `${y.n} ${y.v}`) } });
  });
  B.push({ id: 'circle', ch: 2, len: 1.8, cap: { kind: 'top', lang: 'grc',
    la: 'καὶ τότε γυμνωθεὶς ἀπὸ τῶν τῆς ἁρμονίας ἐνεργημάτων γίνεται ἐπὶ τὴν ὀγδοατικὴν φύσιν.',
    pt: 'E então, despido das operações da harmonia, chega à natureza da oitava esfera.',
    src: 'Corpus Hermeticum I, 26' } });
  // dur: a passagem para o ouroboros guarda um segundo e pouco de breu e silêncio antes do corte
  B.push({ id: 'dissolve', ch: 2, len: 1.8, dur: 4.2 });
  B.push({ id: 'ouroboros', ch: 2, len: 2.2, cap: { kind: 'ouro', lang: 'grc',
    la: 'ἓν τὸ πᾶν', pt: 'O todo é um.', src: 'Crisopeia de Cleópatra, Marcianus gr. Z. 299, séc. X' } });
  B.push({ id: 'eye', ch: 3, len: 2.0, cap: { kind: 'cartouche', lang: 'grc',
    la: 'Οὐ γὰρ ἂν πώποτε εἶδεν ὀφθαλμὸς ἥλιον ἡλιοειδὴς μὴ γεγενημένος.',
    pt: 'Nunca o olho veria o sol sem antes ter-se tornado semelhante ao sol.',
    src: 'Plotino, Enéadas, I, 6, 9' } });
  // dur: segundos da passagem para a cena seguinte, quando o andar pede outro tempo
  B.push({ id: 'pupil', ch: 3, len: 1.4, dur: 5 });
  PLATES.forEach((p, i) => {
    B.push({ id: 'plate' + i, ch: 4, len: i === PLATES.length - 1 ? 3.6 : 1.6, dur: i === PLATES.length - 1 ? 25 : 6.5, plate: i, cap: { kind: 'folio', lang: 'la',
      rubric: p.planet ? `${p.g}︎ ${p.planet} · ${p.metal}` : p.title,
      la: p.la, pt: p.pt, src: `${TS}`, img: `Splendor Solis, ${p.folio}` } });
  });
  B.push({ id: 'larva', ch: 5, len: 1.8, cap: { kind: 'right', lang: 'grc',
    la: 'ἐδιζησάμην ἐμεωυτόν.', pt: 'Busquei a mim mesmo.', src: 'Heráclito, fr. B 101 DK, em Plutarco, Contra Colotes, 1118c' } });
  B.push({ id: 'prodeo', ch: 5, len: 1.4, cap: { kind: 'coda', lang: 'la',
    la: 'Larvatus prodeo.', pt: 'Mascarado, avanço.', src: 'Descartes, Cogitationes privatae, 1619' } });
  B.push({ id: 'colophon', ch: 5, len: 1.0, dur: 9 }); // dur: a volta ao começo
  return B;
}
