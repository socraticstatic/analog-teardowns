// What each clock's colors and pieces rest on. A surface is colored only where a source gives it:
//   seen   the shade is taken from a photograph that was opened and sampled
//   named  a source names the material and nothing gives its shade: it is listed, and drawn bare
//   who    which reference gives the clock's maker and date, and what it says
// Anything not listed here, and every piece whose shape was set out from the trade's practice, is drawn bare.
const DELANEY = 'https://delaneyantiqueclocks.com/', ATR = 'https://www.etudesheraultaises.fr/wp-content/uploads/atr-2006-horloges5-art06-comtoise-revolution.pdf';
export const BARE = '#d8ccb4';

export const SOURCES = {
  amsterdam: {
    who: ['met', 'Ahasuerus Fromanteel II, c. 1690–94'],
    refs: { met: ['The Metropolitan Museum of Art, 46.107a–h', 'https://www.metmuseum.org/art/collection/search/199759'] },
    colors: {
      caseWood: ['seen', 'met', 'Case', 'walnut and rosewood veneer on oak', '#77341f'], caseDark: ['seen', 'met', 'Columns, capitals', 'dark carved wood', '#5e3d2e'], caseHead: ['seen', 'met', 'Crest, frieze, swag', 'dark carved wood', '#5a4032'], gilt: ['seen', 'met', 'Eagles, frame of the window, corners of the dial', 'gilded limewood; gilded brass', '#bd813c'],
      dialBrass: ['seen', 'met', 'Center of the dial', 'gilded brass, engraved', '#c8ab6a'], dialSilver: ['seen', 'met', 'Rings of the dial', 'silvered brass', '#f7ecd6'], sheet: ['seen', 'met', 'Hands', 'gold colored, pierced', '#ad8e57'],
      plate: ['seen', 'met', 'Front and back plates', 'brass, brushed', '#cfa461'], brass: ['seen', 'met', 'Pillars, wheels, back cock', 'brass', '#dcb06a'], trainDark: ['seen', 'met', 'Wheels between the plates', 'brass, gone dark', '#5a4d3d'], strap: ['seen', 'met', 'Straps of the hammers', 'red brown metal', '#7d5f4b'], count: ['seen', 'met', 'Count wheel', 'brass, gone green and brown', '#958a65'], brassCast: ['seen', 'met', 'Alarm bracket', 'red brown metal', '#a58769'], dialDark: ['seen', 'met', 'Back of the dial, alarm pulley', 'brass, gone dark', '#4d4740'],
      ironBright: ['seen', 'met', 'Hammers, arbors, levers, screws', 'steel', '#b9aea5'], iron: ['seen', 'met', 'Crutch, bell nut, alarm staff', 'steel, dark', '#594431'], castIron: ['seen', 'met', 'Bells', 'dark gray metal', '#6c6a65'], caseRed: ['seen', 'met', 'Washer on the bell', 'red', '#be634f'], gut: ['seen', 'met', 'Line on the striking barrel', 'straw colored', '#deb680'], wood: ['seen', 'met', 'Seat board', 'dark wood', '#4b3e39'],
    },
    out: ['The museum names walnut and rosewood veneer on oak, gilded limewood, gilded and silvered brass, brass and steel. It does not say what the bells, hands, straps, weights and lines are made of: only their shade is known.', 'The wood, the carving, the dial and the plate behind wear the museum’s own photographs. The right side of the case is in none of them: it mirrors the left. The back of the case and its inside are in none either, and stand bare.', 'How deep the carving is cut is worked out from its outline and the light on it.', 'Where the hands cover the engraved center in the photograph, it is taken from the other side, which mirrors it. Where both sides are covered, the metal is left plain. The 7 and 8 on the alarm disc follow from its row of numbers. Behind the movement’s levers the plate’s brushing is carried on; the back of the dial is photographed at its two sides, and its middle repeats their metal.', 'Dark wheels show between the plates in two photographs, so they are dark here. How many teeth they have cannot be counted there: the counts are the drawn page’s, worked out to keep time. The two great wheels are counted, 96 teeth, and so are the cuts of the count wheel.', 'The going barrel, the weights, the pulleys and the bob are not in any picture. They stand bare. The foot of the bell stand, the inside of the half-hour bell and the depth of the alarm’s lever are worked out. Pins, washers and springs that no picture shows are gone.'],
  },
  london: {
    who: ['bm', 'John Draper, London, about 1705'],
    refs: { bm: ['The British Museum, 1959,0202.1', 'https://www.britishmuseum.org/collection/object/H_1959-0202-1'] },
    colors: { walnut: ['named', 'bm', 'Case', 'walnut'], walnutFigured: ['named', 'bm', 'Door', 'walnut'], silver: ['named', 'bm', 'Rings of the dial', 'silvered'], dialSilver: ['named', 'bm', 'Chapter ring', 'silvered'], dateFace: ['named', 'bm', 'Date ring', 'silvered'] },
    out: ['The case is inlaid with scrolls, leaves and birds in darker woods. That inlay is not drawn yet.', 'The record names no metal in the movement. Its wheel counts are printed, and the wheels here turn at the rates they give.'],
  },
  harborough: {
    who: ['bm', 'James Jordan, Market Harborough, 1725–35'],
    refs: { bm: ['The British Museum, 2010,8029.56: its record and two photographs, © The Trustees of the British Museum, CC BY-NC-SA 4.0', 'https://www.britishmuseum.org/collection/object/H_2010-8029-56'] },
    colors: {
      brass: ['seen', 'bm', 'Bars, posts and wheels', 'brass', '#a6885c'], plate: ['seen', 'bm', 'Top and bottom plates', 'brass, dull and dusty', '#beb295'], count: ['seen', 'bm', 'Count wheel', 'brass', '#c7b890'], strap: ['seen', 'bm', 'Spring on the count wheel', 'brass, gone dark', '#8a7d6b'], brassCast: ['seen', 'bm', 'Cocks, bell nut', 'brass', '#7b6747'],
      castIron: ['seen', 'bm', 'Bell', 'metal, gone dark and pitted', '#8c8377'], ironBright: ['seen', 'bm', 'Arbors, levers, crutch', 'steel, rusted brown', '#755e45'], iron: ['seen', 'bm', 'Bell stand, hammer', 'steel, dark', '#583b26'], trainDark: ['seen', 'bm', 'Chain', 'dark', '#261d16'], lead: ['seen', 'bm', 'Lead ring', 'lead', '#736d64'],
      dialBrass: ['seen', 'bm', 'Dial plate', 'brass; the photograph itself', '#a8834c'], dialSilver: ['seen', 'bm', 'Chapter ring', 'silvered brass; the photograph itself', '#dcd6d6'], gilt: ['seen', 'bm', 'Corners of the dial', 'gilt brass; the photograph itself', '#9a7a48'], sheet: ['seen', 'bm', 'Hand', 'steel', '#776d72'],
    },
    leave: true, out: ['The dial wears the museum’s own photograph, laid flat, with the hand lifted off: © The Trustees of the British Museum, CC BY-NC-SA 4.0, so no commercial use.', 'The museum has the movement and dial. The case, the driving weight, the date ring and its works are lost, so none is drawn.', 'The record prints three sizes: 33.5 cm high, 26 wide, 17 deep. Every other size is read off the photographs through the camera that took them.', 'No tooth count is printed. The great wheel’s teeth measure 97 to the turn and the dial wheel’s 55, give or take one: 96 and 54 fit the time they must keep. The hidden teeth follow from those.', 'Both photographs have a pink cast. The shades here are balanced on the white the clock stands before.', 'The record names seven pieces that the photographs hide or show only in part: the escape wheel, the last two wheels of the strike, the fly, the chain’s pulley, the pendulum’s rod and its bob. Their shapes are worked out and say so.', 'How long the pendulum and the chain are is not recorded. The pendulum is set out to beat seconds. How it hangs, and the nut that sets it, are not recorded either: the nut is left out.'],
  },
  bornholm: {
    refs: { ur: ['Urmagerne.dk, history of the Bornholm clock', 'https://www.urmagerne.dk/historie/bornholm.shtml'] },
    colors: { brass: ['named', 'ur', 'Movement', 'brass, as Bornholm clocks of the time have'], dialDark: ['named', 'ur', 'Dial', 'iron, as above'], pewter: ['named', 'ur', 'Chapter ring', 'tin, as above'] },
    out: ['Peter Arboe’s birth in 1726 is confirmed. The clock’s date, 1745, and its standing as the oldest that survives come from Bornholms Museum’s record, which could not be opened again.', 'These cases were always painted. The colors of this one have to be checked against the museum’s photograph again, so it stands bare.'],
  },
  comtoise: {
    refs: { atr: ['L. Josien, Comtoise “Révolution”, Arts et Traditions Rurales, dossier 5, pp. 76–82', ATR] },
    colors: {
      enamel: ['seen', 'atr', 'Dial', 'white, 244 mm across', '#e4e4ea'], ink: ['seen', 'atr', 'Figures', 'black', '#17171c'], sheet: ['seen', 'atr', 'Front sheet, fly', 'black iron', '#25272c'], brassCast: ['seen', 'atr', 'Rooster and scrolls', 'cast brass', '#a87436'], brass: ['seen', 'atr', 'Hands, corner discs, wheels', 'brass', '#b79a63'],
      bronze: ['seen', 'atr', 'Bell', 'bronze, gone dark', '#48514f'], iron: ['seen', 'atr', 'Cage, bracket, two motion wheels, rack', 'iron', '#363a42'], ironBright: ['seen', 'atr', 'Pillars, levers, arbors, snail', 'iron, filed bright', '#8d939c'], wood: ['seen', 'atr', 'Drums', 'wood, red brown', '#632b31'], lead: ['seen', 'atr', 'Weights, pendulum pear', 'hammered lead', '#4a5f6b'],
    },
    leave: true, out: ['No picture shows this clock’s case. The one that stood here came from another clock, so it is gone.', 'The hour hand is the restorer’s own, filed to match the minute hand.', 'His cords are polyamide. The ones drawn are the 3 mm hemp he took off, and stand bare.', 'Four things are worked out, since no photograph shows them: the depth of the bends in the rack’s arm and its guide, the arbor inside the hour pipe, how the fly’s vanes meet, and the friction spring he names behind the reversing wheel.', 'A rear sheet, two side doors and some small pins, springs and washers stood here after his other clocks. This one does not show them, so they are gone.'],
  },
  bergisch: { refs: {}, colors: {}, out: ['Its date, 1790–1800, could not be checked again either.', 'Drawn from Ian Fowler’s photographs of two clocks. They could not be opened again for this check, so nothing here is colored yet.'] },
  roxbury: {
    who: ['zz', 'Simon Willard, about 1795'],
    refs: { zz: ['Delaney Antique Clocks, ZZ-59', `${DELANEY}clocks/clock/simon-willard-labeled-joseph-russell-label-tall-case-clock-made-roxbury-massachusetts-zz-59`] },
    colors: {
      caseWood: ['seen', 'zz', 'Case', 'mahogany', '#8a3718'], caseDark: ['seen', 'zz', 'Moldings', 'mahogany', '#742a12'], caseHead: ['seen', 'zz', 'Hood', 'mahogany', '#82320f'], caseDoor: ['seen', 'zz', 'Door', 'mahogany', '#98421d'], caseInlay: ['seen', 'zz', 'Inlay', 'light lines, shaded petals', '#d08a4a'],
      caseBrass: ['seen', 'zz', 'Finials, capitals', 'brass', '#a5834f'], caseFlute: ['seen', 'zz', 'Fluting', 'brass', '#a5834f'], paint: ['seen', 'zz', 'Dial', 'painted iron, cream', '#e3deba'], ink: ['seen', 'zz', 'Figures', 'black', '#1c1a18'], sheet: ['seen', 'zz', 'Hands', 'dark steel', '#3a3234'],
      brass: ['seen', 'zz', 'Plates, wheels, drums', 'brass', '#c0a262'], castIron: ['seen', 'zz', 'Bell', 'cast iron, olive brown', '#6f6036'], ironBright: ['named', 'zz', 'Pinions and arbors', 'steel'], iron: ['named', 'zz', 'Dial back', 'iron'], gut: ['seen', 'zz', 'Lines', 'pale', '#d8c9a4'], wood: ['seen', 'zz', 'Seat board', 'red brown wood', '#6a3424'],
    },
    out: ['The weights and the pendulum are not in the photographs.'],
  },
  connecticut: {
    who: ['et', 'The case and dial: Eli Terry, Plymouth, 1800 to 1805'],
    refs: { et: ['Delaney Antique Clocks, 221002, Eli Terry', `${DELANEY}node/6975`], cw: ['Colonial Williamsburg, Luman Watson clock', 'https://emuseum.colonialwilliamsburg.org/objects/103528/tall-case-clock'] },
    colors: {
      caseWood: ['seen', 'et', 'Case', 'pine, stained to look like mahogany', '#6a3226'], caseDark: ['seen', 'et', 'Finials, door edge', 'the same, darker', '#4c2820'], caseHead: ['seen', 'et', 'Hood', 'the same', '#5a2c22'], caseDoor: ['seen', 'et', 'Door', 'the same', '#683025'],
      paint: ['seen', 'et', 'Dial', 'printed paper, now brown', '#ca7f50'], pine: ['seen', 'et', 'Dial board, seat board', 'bare wood', '#a5683c'], ink: ['seen', 'et', 'Figures', 'black', '#2a201c'], pewter: ['seen', 'et', 'Hands', 'pewter, gone dark', '#3f4043'],
      oak: ['seen', 'et', 'Plates', 'dark wood', '#5c2f20'], wood: ['seen', 'et', 'Wheels, drums', 'dark wood', '#4d3225'], gut: ['seen', 'et', 'Cords', 'straw', '#b9a67c'], castIron: ['named', 'et', 'Bell', 'cast iron'], brass: ['named', 'cw', 'Escape wheel', 'brass'], ironBright: ['named', 'cw', 'Pendulum rod', 'steel'],
    },
    out: ['Three clocks are drawn as one. The case and dial are Eli Terry’s; the movement follows a photograph of one by Seth Thomas of about 1812; its sizes are Colonial Williamsburg’s, from one by Luman Watson. So the page dates it c. 1800–15.', 'The clock has two finials and no winding holes. The third finial and the two holes that were here are gone.'],
  },
  mora: {
    who: ['fb', 'Dated 1835 on its case'],
    refs: { fb: ['Mora clock dated 1835, photographed by FBQ, CC BY 4.0', 'https://commons.wikimedia.org/wiki/File:Moraklocka.jpg'], gn: ['Mora movement, front, photographed by G N Frykman', 'https://commons.wikimedia.org/wiki/File:Mora_clock_engine_front_view.jpg'] },
    colors: {
      caseWood: ['seen', 'fb', 'Case', 'painted red', '#a66a5b'], caseHead: ['seen', 'fb', 'Hood', 'painted red', '#916555'], caseDoor: ['seen', 'fb', 'Door', 'painted red', '#a56655'], caseRing: ['seen', 'fb', 'Ring round the dial', 'grey paint, worn', '#b3a588'], caseInlay: ['seen', 'fb', 'Scallops', 'pale combing in the paint', '#b67365'],
      paint: ['seen', 'fb', 'Dial', 'white', '#d8e2d4'], iron: ['seen', 'gn', 'Plates and levers', 'iron, stained', '#7f7c5b'], brass: ['seen', 'gn', 'Wheels', 'brass', '#685326'], castIron: ['seen', 'gn', 'Bells', 'metal, gone green brown', '#69673f'],
    },
    out: ['The case was photographed in a dim room. Its shades are all raised by one factor, until the white dial reads white.', 'The case and the movement are two different clocks, photographed apart.'],
  },
};
// a piece whose metal differs from the rest of its kind
const BRIGHT = { iron: 'ironBright' };
const DARK = { brass: 'trainDark' };
const OTHER = { amsterdam: { 'centre-wheel': DARK, 'third-wheel': DARK, 'escape-wheel': DARK, 'pin-wheel': DARK, 'hoop-wheel': DARK, 'warning-wheel': DARK, fly: 'brass' }, comtoise: { 'time-wheel': BRIGHT, 'contrate-wheel': BRIGHT, 'crown-wheel': BRIGHT, 'strike-wheel': BRIGHT, 'locking-wheel': BRIGHT, 'fly-arbor': BRIGHT, 'small-detent': BRIGHT, 'large-detent': BRIGHT, 'jointed-arm': BRIGHT, 'half-lever': BRIGHT, 'rack-guide': BRIGHT, 'half-hammer-spring': BRIGHT, 'hour-hammer-spring': BRIGHT, tirant: BRIGHT, potence: BRIGHT }, bornholm: { 'name-plate': 'none', 'alarm-ring': 'none' } };

// pieces whose shape is worked out though a photograph shows part of them, and so what they are made of
const SHOWS = { harborough: ['pendulum-rod', 'pendulum-bob', 'chain-pulley', 'fly', 'escape-wheel', 'hoop-wheel', 'warning-wheel'], amsterdam: ['pin-wheel', 'hoop-wheel', 'warning-wheel', 'fly', 'hammer-triggers'] };
// kind: the material's name in the model; how: how the piece came to be drawn (photo, text, drawing, record or practice): record is a piece the clock's own record names without giving its shape
export function rests(id, kind, part, how) {
  const other = OTHER[id]?.[part], k = other && kind !== 'ink' ? (other[kind] ?? (typeof other === 'string' ? other : kind)) : kind, row = SOURCES[id].colors[k];
  if (kind === 'glass') return { kind, grade: 'glass' };
  if (kind === 'ink') return { kind, grade: row?.[0] ?? 'figures', hex: row?.[4] };   // figures and hands stay dark, so that the time can be read
  if (/^(hour-|minute-|seconds-)?hand$/.test(part) && row?.[0] !== 'seen') return { kind: 'ink', grade: 'figures' };
  return (/^(practice|record)$/.test(how) && !SHOWS[id]?.includes(part)) || row?.[0] !== 'seen' ? { kind: k, grade: 'bare' } : { kind: k, grade: row[0], hex: row[4] };
}

// what the page says of a clock where the drawn page's own words no longer hold: the cover, and what the case rests on
export const WORDS = {
  amsterdam: ['In its case, 2.235 m to the top of the crest: walnut and rosewood on oak. Twisted columns stand free at the hood’s corners, wound opposite ways; two gilt eagles sit on the crest; an oval glass in the door shows the bob of a seconds pendulum.', 'The height, width and depth are the museum’s: 223.5 by 48.9 by 27.6 cm. Every level and width between is read off its photographs through the cameras that took them, and the wood wears those photographs.'],
  harborough: ['As the museum has it: the movement and the dial, with no case. The brass pulley hangs empty in its loop of chain, for the driving weight is lost; the lead ring keeps the other loop taut. Behind them, a seconds pendulum.', 'The dial wears the museum’s photograph, © The Trustees of the British Museum, CC BY-NC-SA 4.0. The museum holds the movement and dial only.', 'With the dial off: two brass plates, four posts, and three bars between them that carry the wheels. One great wheel stands behind the other, the going train in front.'],
  bornholm: ['In its case, 1.94 m high. The feet are missing. The door is shut, as the museum shows it; the pendulum’s bob swings behind its window.', null],
  comtoise: ['The movement as Lucien Josien photographed it, with two weights and a pendulum of nine links and a lead pear, 1.6 m long. Its case is in none of his pictures, so none is drawn.', 'Josien says the foot of its cage stood 2.23 m above the floor, in a case he does not show.', 'With the dial off. The going train is on the left, the striking train on the right. The snail and the toothed rack above it count the hours; a second hammer strikes the half hours. The sizes come from Josien’s own figures and his photographs of its four sides.'],
  roxbury: [null, 'The height, and the width and depth at the hood’s lower moulding, are the dealer’s; every level and width between is read off his photograph against that height, good to a centimetre or two. The fret’s outline is traced from the photograph; the dial’s flowers are drawn after it, not copied petal for petal. The doors are shut, as he shows them.'],
  connecticut: ['In its case, drawn 2.15 m high: pine, stained dark. A stepped base, a plain waist with a long door, an arched hood door before a paper dial, a scrolled pediment and two turned finials.', 'After an account and photographs of an Eli Terry clock of 1800 to 1805 (Delaney Antique Clocks), which gives its height, 84.5 inches, and describes the dial. Every other size is read off in proportion. The dial’s flowers are drawn after the photograph, not copied line for line. The doors are shut.'],
  mora: ['In its case, drawn 2.12 m high: painted red and combed with pale scallops. A round hood with a glazed ring before the dial, a narrow neck, a swelling trunk, a door of the trunk’s own shape with a window for the bob.'],
};
