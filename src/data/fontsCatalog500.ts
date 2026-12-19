import { ElementStyle } from '../types/design';
import {
  EXTENDED_FONT_CATALOG,
  ExtendedFontEntry,
  ensureGoogleFontLoaded,
} from './themesAndCatalogs';

export type FontFilterCategory = ExtendedFontEntry['category'] | 'Custom';

export interface FontCatalogEntry {
  family: string;
  category: FontFilterCategory;
  previewTag?: string;
  isCustom?: boolean;
  sourceUrl?: string;
}

export interface CustomImportedFont {
  id: string;
  family: string;
  cssRule: string;
  sourceType: 'font-face' | 'google-link' | 'import-url' | 'file' | 'url';
  sourceUrl?: string;
  addedAt: string;
}

export interface TextStylePreset {
  id: string;
  name: string;
  group: '3d' | 'glow' | 'tamil';
  sampleText: string;
  width: number;
  height: number;
  fontFamily: string;
  badge: string;
  opacity?: number;
  stylePatch: Partial<ElementStyle>;
}

export interface TranslationLanguage {
  code: string;
  name: string;
  nativeName: string;
  recommendedFont: string;
}

const CUSTOM_FONTS_STORAGE_KEY = 'designx_custom_fonts_v1';

// Additional 420+ real Google Fonts (deduplicated against EXTENDED_FONT_CATALOG -> 520+ total)
const EXTRA_FONTS_BY_CATEGORY: Record<ExtendedFontEntry['category'], string[]> = {
  Tamil: [
    'Pavanam',
    'Gayathri',
    'Laila',
    'Noto Sans Tamil UI',
    'Noto Serif Tamil Slanted',
    'Anek Malayalam',
    'Chilanka',
    'Baloo Chettan 2',
    'Mukta',
    'Hind',
    'Noto Sans',
    'Noto Serif',
    'Kalyani',
    'Tamil MN',
    'Lohit Tamil',
    'Vijaya',
    'Latha',
    'Nirmala UI',
    'InaiMathi',
    'Adhawin Tamil',
    'Akshar',
  ],
  '3D & Extruded': [
    'Bungee Inline',
    'Bungee Outline',
    'Bungee Hairline',
    'Creepster',
    'Funnel Display',
    'Gabarito',
    'Geologica',
    'Smiley Sans',
    'Blaka',
    'Blaka Hollow',
    'Born2bSporty',
    'Braah One',
    'Braille',
    'Bigelow Rules',
    'Belanosima',
    'Bellota',
    'Bellota Text',
    'BenchNine',
    'Big Shoulders Text',
    'BioRhyme Expanded',
    'Bona Nova',
    'Aclonica',
    'Aguafina Script',
    'Akaya Kanadaka',
    'Akaya Telivigala',
    'Aladin',
    'Alumni Sans',
    'Alumni Sans Pinstripe',
    'Anybody',
    'Aoboshi One',
    'Arbutus',
    'Arbutus Slab',
    'Arsenal',
    'Arsenal SC',
    'Asul',
    'Averia Gruesa Libre',
    'Averia Libre',
    'Averia Sans Libre',
    'Balsamiq Sans',
    'Baskervville SC',
    'Baskervville',
    'Boogaloo',
    'Cabin Sketch',
    'Calistoga',
    'Cantata One',
    'Chango',
    'Dekko',
    'Eagle Lake',
    'Encode Sans Semi Expanded',
    'Expletus Sans',
    'Finger Paint',
    'Flavors',
    'Fontdiner Swanky',
    'Forum',
    'Galindo',
    'Goudy Bookletter 1911',
    'Grenze',
    'Grenze Gotisch',
    'Habibi',
    'Imbue',
    'Jacquard 12',
    'Jockey One',
    'Julius Sans One',
    'Knewave',
    'Kodchasan',
    'Kulim Park',
    'Lexend Deca',
    'Limelight',
    'Love Ya Like A Sister',
    'M PLUS 1p',
    'Maitree',
    'Metamorphous',
    'Metrophobic',
    'Milonga',
    'Mirza',
    'Mochiy Pop One',
    'Montaga',
    'Moul',
    'Muli',
    'Nanum Gothic',
    'Neucha',
    'New Rocker',
    'Numans',
    'Oldenburg',
    'Orelega One',
    'Orkney',
    'Pathway Gothic One',
    'Petemoss',
    'Pirata One',
    'Poltawski Nowy',
    'Port Lligat Sans',
    'Prociono',
    'Qahiri',
    'Quando',
    'Racing Sans One',
    'Rakkas',
    'Recursive',
    'Reggae One',
    'Revalia',
    'Ribbon',
    'Sansita',
    'Scope One',
    'Sevillana',
    'Share Tech',
    'Signika Negative',
    'Six Caps',
    'Slabo 13px',
    'Special Elite',
    'Spinnaker Sans',
    'Sree Krushnadevaraya',
    'Stardos Stencil',
    'Stick',
    'Suranna',
    'Suravaram',
    'Swanky and Moo Moo',
    'Tenali Ramakrishna',
    'Text Me One',
    'The Girl Next Door',
    'Thiamine',
    'Tillana',
    'Tinos',
    'Trochut',
    'Truculenta',
    'Unica One',
    'Unlock',
    'Vampiro One',
    'Viaoda Libre',
    'Walter Turncoat',
    'Warnes',
    'Wellfleet',
    'Wire One',
    'Yatra One',
    'Young Serif',
    'ZCOOL KuaiLe',
    'ZCOOL QingKe HuangYou',
    'ZCOOL XiaoWei',
    'Zilla Slab Highlight',
    'Times New Roman',
    'Georgia',
    'Courier New',
    'Consolas',
    'Monaco',
    'Cascadia Code',
    'Recursive Mono',
    'Sono',
    'Berkeley Mono',
    'Commit Mono',
    'Exo',
    'Handlee',
    'IBM Plex Sans Condensed',
    'IBM Plex Sans JP',
    'PT Sans Narrow',
    'Noto Serif Display',
    'Amaranth',
    'Averia Serif Libre',
    'Baloo Bhai 2',
    'Bevan',
    'Bree Serif',
    'Fascinate',
    'Nosifer',
    'Eater',
    'Rubik Glitch',
    'Rubik Wet Paint',
    'Rubik Puddles',
    'Rubik Maze',
    'Rubik Microbe',
    'Rubik Vinyl',
    'Rubik Spray Paint',
    'Rubik Distressed',
    'Rubik Burned',
    'Rubik Marker Hatch',
    'Rubik Broken Fax',
    'Londrina Outline',
    'Londrina Shadow',
    'Londrina Solid',
    'Londrina Sketch',
    'Kumar One Outline',
    'Vast Shadow',
    'Ribeye Marrow',
    'Emblema One',
    'Plaster',
    'Monofett',
    'Wallpoet',
    'Ewert',
    'Sancreek',
    'Smokum',
    'Rye',
    'Frijole',
    'Butcherman',
    'Metal Mania',
    'Nosifer Caps',
    'Rubik 80s Fade',
    'Bungee Spice',
    'Linefont',
    'Honk',
    'Climate Crisis',
    'Sixtyfour',
    'Pixelify Sans',
    'Workbench',
    'Foldit',
    'Tilt Prism',
    'Tilt Neon',
    'Tilt Warp',
    'Black Han Sans',
    'Archivo',
  ],
  'Neon & Glowing': [
    'Sarpanch',
    'Quantico',
    'Teko',
    'Aldrich',
    'Bruno Ace',
    'Bruno Ace SC',
    'Gemunu Libre',
    'Goldman',
    'Jura',
    'Kdam Thmor Pro',
    'Keania One',
    'Kelly Slab',
    'Mina',
    'MuseoModerno',
    'Nova Flat',
    'Nova Round',
    'Oxanium',
    'Play',
    'Prosto One',
    'Ruslan Display',
    'Saira',
    'Saira Condensed',
    'Saira Semi Condensed',
    'Saira Stencil One',
    'Squada One',
    'Staatliches',
    'Tektur',
    'Tomorrow',
    'Trispace',
    'Turret Road',
    'VT323',
    'Wallpoet',
    'Zen Dots',
    'Antonio',
    'Big Shoulders Display',
    'Big Shoulders Stencil Display',
    'Silkscreen',
    'Geo',
    'Doto',
    'Atomic Age',
    'Coda',
    'Chivo',
    'Chakra Petch',
    'Kelly Slab',
    'Michroma',
    'Syncopate',
    'Orbit',
    'Space Grotesk',
  ],
  'Video & Image Text': [
    'Anton SC',
    'Barlow Condensed',
    'Barlow Semi Condensed',
    'Bebas Neue',
    'Black Ops One',
    'Bowlby One',
    'Bricolage Grotesque',
    'Changa One',
    'Coda Caption',
    'Dela Gothic One',
    'Do Hyeon',
    'Fjalla One',
    'Francois One',
    'Fugaz One',
    'Gasoek One',
    'Goblin One',
    'Graduate',
    'Gravitas One',
    'Hammersmith One',
    'Holtwood One SC',
    'Impact',
    'Jomhuria',
    'Koulen',
    'Lalezar',
    'League Gothic',
    'Margarine',
    'Modak',
    'Moirai One',
    'Paytone One',
    'Potta One',
    'Ramabhadra',
    'Rowdies',
    'Rubik Mono One',
    'Seymour One',
    'Sigmar',
    'Sigmar One',
    'Skranji',
    'Sonsie One',
    'Stalinist One',
    'Suez One',
    'Teko',
    'Trade Winds',
    'Viga',
    'Yeseva One',
    'Abril Fatface',
    'Archivo Black',
    'Chicle',
    'Concert One',
    'Erica One',
    'Fredoka One',
  ],
  'Geometric Sans': [
    'Abel',
    'Actor',
    'Advent Pro',
    'Albert Sans',
    'Almarai',
    'Amiko',
    'Anek Devanagari',
    'Anek Latin',
    'Antic',
    'Arimo',
    'Armata',
    'Asap',
    'Asap Condensed',
    'Assistant',
    'Athiti',
    'Atkinson Hyperlegible',
    'Average Sans',
    'Be Vietnam Pro',
    'Cabin',
    'Cairo',
    'Cantarell',
    'Carme',
    'Catamaran',
    'Changa',
    'Commissioner',
    'Didact Gothic',
    'Dosis',
    'Encode Sans',
    'Encode Sans Condensed',
    'Epilogue',
    'Fira Sans',
    'Fira Sans Condensed',
    'Gantari',
    'Geist',
    'Gelasio',
    'Golos Text',
    'Gothic A1',
    'Heebo',
    'Hind Siliguri',
    'Hind Vadodara',
    'IBM Plex Sans',
    'Instrument Sans',
    'Istok Web',
    'K2D',
    'Kumbh Sans',
    'Lato',
    'League Spartan',
    'Libre Franklin',
    'M PLUS 1',
    'M PLUS 2',
    'Mada',
    'Maven Pro',
    'Merriweather Sans',
    'Mona Sans',
    'Mukta Vaani',
    'Niramit',
    'Noto Sans Display',
    'Onest',
    'Open Sans',
    'Oxygen',
    'Pathway Extreme',
    'Palanquin',
    'Pontano Sans',
    'Public Sans',
    'Questrial',
    'Readex Pro',
    'Roboto',
    'Roboto Condensed',
    'Roboto Flex',
    'Sarabun',
    'Schibsted Grotesk',
    'Sen',
    'Signika',
    'Source Sans 3',
    'Spartan',
    'Spline Sans',
    'Tajawal',
    'Tenor Sans',
    'Titillium Web',
    'Ubuntu',
    'Vazirmatn',
    'Wix Madefor Display',
    'Wix Madefor Text',
    'Yantramanav',
    'Zen Kaku Gothic New',
    'Alegreya Sans',
    'Bai Jamjuree',
    'Chakra Petch',
    'Cuprum',
    'Darker Grotesque',
    'El Messiri',
    'Gudea',
    'Hanken Grotesk',
    'Khand',
    'Krub',
    'Libre Caslon Text',
    'Mitr',
    'Monda',
    'Montserrat Alternates',
    'Nobile',
    'Overpass',
    'Padauk',
    'Philosopher',
    'Prompt',
    'Puritan',
    'Quicksand',
    'Ropa Sans',
    'Ruda',
    'Scada',
    'Sintony',
    'Sofia Sans',
    'Taviraj',
    'Telex',
    'Thasadith',
    'Voltaire',
    'Yanone Kaffeesatz',
    'ABeeZee',
    'Acme',
    'Alata',
    'Alatsi',
    'Anaheim',
    'Andika',
    'Antic Didone',
    'Archivo Narrow',
    'Arvo',
    'B612',
    'Blinker',
    'Buda',
    'Candal',
    'Capriola',
    'Carrois Gothic',
    'Chivo',
    'Convergence',
    'Days One',
    'Doppio One',
    'Economica',
    'Englebert',
    'Fahkwang',
    'Farro',
    'Fauna One',
    'Federo',
    'Fjord One',
    'Gafata',
    'Gayathri',
    'Gidole',
    'Gotu',
    'Gruppo',
    'Harmattan',
    'Headland One',
    'Imprima',
    'Inder',
    'Jaldi',
    'Jua',
    'Judson',
    'Julee',
    'Karma',
    'Kreon',
    'Krona One',
    'Kufam',
    'Laila',
    'Lantinghei SC',
    'Lustria',
    'Mako',
    'Mandali',
    'Martel Sans',
    'Meera Inimai',
    'Miriam Libre',
    'Molengo',
    'Murecho',
    'NTR',
    'News Cycle',
    'Orienta',
    'PT Sans',
    'Palanquin Dark',
    'Pattaya',
    'Pavanam',
    'Phetsarath',
    'Pontano Sans',
    'Pragati Narrow',
    'Quattrocento Sans',
    'Rajdhani',
    'Rationale',
    'Reem Kufi',
    'Rethink Sans',
    'Rosario',
    'Saira',
    'Sarala',
    'Secular One',
    'Shanti',
    'SimHei',
    'Sora',
    'Spinnaker',
    'Strait',
    'Sulphur Point',
    'Syncopate',
    'Syne',
    'Tauri',
    'Tienne',
    'Timmana',
    'Varta',
    'Vesper Libre',
  ],
  'Editorial Serif': [
    'Adamina',
    'Alegreya',
    'Alice',
    'Alike',
    'Almendra',
    'Amethysta',
    'Andada Pro',
    'Artifika',
    'Asar',
    'Average',
    'Bellefair',
    'Bentham',
    'BioRhyme',
    'Brygada 1918',
    'Buenard',
    'Caladea',
    'Cardo',
    'Castoro',
    'Caudex',
    'Cinzel Decorative',
    'Copse',
    'Cormorant',
    'Cormorant Infant',
    'Cormorant SC',
    'Cormorant Unicase',
    'Coustard',
    'Crete Round',
    'Crimson Text',
    'Cutive',
    'David Libre',
    'Domine',
    'Donegal One',
    'Eczar',
    'Enriqueta',
    'Esteban',
    'Faustina',
    'Fenix',
    'Frank Ruhl Libre',
    'Gentium Book Plus',
    'Gentium Plus',
    'Gilda Display',
    'Glegoo',
    'Gowun Batang',
    'Halant',
    'Hepta Slab',
    'IBM Plex Serif',
    'Inika',
    'Inknut Antiqua',
    'Italiana',
    'Josefin Slab',
    'Junge',
    'Kameron',
    'Kurale',
    'Ledger',
    'Libre Bodoni',
    'Libre Caslon Display',
    'Literata',
    'Lusitana',
    'Lustria',
    'Maiden Orange',
    'Marcellus',
    'Marcellus SC',
    'Markazi Text',
    'Martel',
    'Mate',
    'Mate SC',
    'Neuton',
    'Newsreader',
    'Noticia Text',
    'Old Standard TT',
    'Oranienbaum',
    'PT Serif',
    'Petrona',
    'Piazzolla',
    'Playfair',
    'Podkova',
    'Poly',
    'Port Lligat Slab',
    'Pridi',
    'Proza Libre',
    'Quattrocento',
    'Radley',
    'Rhodium Libre',
    'Roboto Slab',
    'Rokkitt',
    'Rosarivo',
    'Rozha One',
    'Rufina',
    'Sahitya',
    'Scheherazade New',
    'Shippori Mincho',
    'Slabo 27px',
    'Sorts Mill Goudy',
    'Source Serif 4',
    'Stoke',
    'Sura',
    'Taviraj',
    'Tiro Devanagari Hindi',
    'Trirong',
    'Trocchi',
    'Trykker',
    'Unna',
    'Vidaloka',
    'Vollkorn',
    'Yrsa',
    'Zen Antique',
    'Zen Old Mincho',
    'Zilla Slab',
  ],
  Rounded: [
    'Alike Angular',
    'Bubblegum Sans',
    'Chewy',
    'Chilanka',
    'Coiny',
    'Concert One',
    'DynaPuff',
    'Emilys Candy',
    'Fredoka',
    'Fugaz One',
    'Fuzzy Bubbles',
    'Gochi Hand',
    'Grandstander',
    'Itim',
    'Jua',
    'Kiwi Maru',
    'Kosugi Maru',
    'Lakki Reddy',
    'Lemonada',
    'Mali',
    'Modak',
    'Mogra',
    'Nerko One',
    'Oi',
    'Original Surfer',
    'Pangolin',
    'Patrick Hand',
    'Patua One',
    'Poor Story',
    'Potta One',
    'Ranchers',
    'Ribeye',
    'Righteous',
    'Short Stack',
    'Slackey',
    'Solway',
    'Spicy Rice',
    'Sriracha',
    'Sunshiney',
    'Yomogi',
    'Zen Maru Gothic',
    'Zain',
  ],
  Script: [
    'Alex Brush',
    'Allura',
    'Amatic SC',
    'Annie Use Your Telescope',
    'Architects Daughter',
    'Arizonia',
    'Bad Script',
    'Berkshire Swash',
    'Bilbo Swash Caps',
    'Birthstone',
    'Bonheur Royale',
    'Calligraffitti',
    'Caramel',
    'Cedarville Cursive',
    'Charm',
    'Cherish',
    'Clicker Script',
    'Coming Soon',
    'Cookie',
    'Courgette',
    'Covered By Your Grace',
    'Crafty Girls',
    'Damion',
    'Dawning of a New Day',
    'Delius',
    'Devonshire',
    'Engagement',
    'Ephesis',
    'Euphoria Script',
    'Felipa',
    'Fleur De Leah',
    'Fondamento',
    'Give You Glory',
    'Gloria Hallelujah',
    'Grand Hotel',
    'Grape Nuts',
    'Herr Von Muellerhoff',
    'Homemade Apple',
    'Hurricane',
    'Inspiration',
    'Italianno',
    'Jim Nightshade',
    'Kalam',
    'Kristi',
    'La Belle Aurore',
    'League Script',
    'Leckerli One',
    'Lobster Two',
    'Loved by the King',
    'Lovers Quarrel',
    'Marck Script',
    'Meddon',
    'Meow Script',
    'Merienda',
    'Monsieur La Doulaise',
    'MonteCarlo',
    'Montez',
    'Mr Dafoe',
    'Mr De Haviland',
    'Mrs Saint Delafield',
    'Neonderthaw',
    'Niconne',
    'Norican',
    'Nothing You Could Do',
    'Oleo Script',
    'Oooh Baby',
    'Parisienne',
    'Petit Formal Script',
    'Pinyon Script',
    'Playball',
    'Qwigley',
    'Reenie Beanie',
    'Rochester',
    'Rock Salt',
    'Rouge Script',
    'Ruge Boogie',
    'Ruthie',
    'Schoolbell',
    'Seaweed Script',
    'Sedgwick Ave Display',
    'Send Flowers',
    'Shalimar',
    'Sofia',
    'Square Peg',
    'Style Script',
    'Sue Ellen Francisco',
    'Tangerine',
    'Twinkle Star',
    'Vibur',
    'Waiting for the Sunrise',
    'Water Brush',
    'Whisper',
    'WindSong',
    'Yesteryear',
    'Zeyada',
  ],
  Monospace: [
    'Anonymous Pro',
    'Azeret Mono',
    'B612 Mono',
    'Chivo Mono',
    'Courier Prime',
    'Cousine',
    'Cutive Mono',
    'DM Mono',
    'Fragment Mono',
    'Geist Mono',
    'IBM Plex Mono',
    'JetBrains Mono',
    'Lekton',
    'M PLUS 1 Code',
    'Major Mono Display',
    'Martian Mono',
    'Nova Mono',
    'Overpass Mono',
    'Oxygen Mono',
    'PT Mono',
    'Red Hat Mono',
    'Roboto Mono',
    'Share Tech Mono',
    'Sometype Mono',
    'Source Code Pro',
    'Space Mono',
    'Spline Sans Mono',
    'Syne Mono',
    'Ubuntu Sans Mono',
    'Victor Mono',
    'Xanh Mono',
    'Silkscreen',
    'VT323',
  ],
};

function buildCatalog500(): FontCatalogEntry[] {
  const seen = new Set<string>();
  const out: FontCatalogEntry[] = [];

  for (const base of EXTENDED_FONT_CATALOG) {
    const key = base.family.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      family: base.family,
      category: base.category,
      previewTag: base.previewTag,
    });
  }

  (Object.keys(EXTRA_FONTS_BY_CATEGORY) as ExtendedFontEntry['category'][]).forEach((cat) => {
    for (const fam of EXTRA_FONTS_BY_CATEGORY[cat]) {
      const clean = fam.trim();
      const key = clean.toLowerCase();
      if (!clean || seen.has(key)) continue;
      seen.add(key);
      out.push({
        family: clean,
        category: cat,
        previewTag:
          cat === 'Tamil'
            ? 'தமிழ்'
            : cat === '3D & Extruded'
              ? '3D'
              : cat === 'Neon & Glowing'
                ? 'Glow'
                : cat === 'Video & Image Text'
                  ? 'Vid'
                  : undefined,
      });
    }
  });

  return out;
}

export const FULL_FONT_CATALOG_500: FontCatalogEntry[] = buildCatalog500();

export const FONT_CATEGORY_OPTIONS: Array<'All' | FontFilterCategory> = [
  'All',
  'Tamil',
  '3D & Extruded',
  'Neon & Glowing',
  'Video & Image Text',
  'Geometric Sans',
  'Editorial Serif',
  'Rounded',
  'Script',
  'Monospace',
  'Custom',
];

// ============================================================================
// CUSTOM FONT CODE / URL / FILE IMPORTER (Persisted in localStorage)
// ============================================================================
export function loadCustomFonts(): CustomImportedFont[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CUSTOM_FONTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (f): f is CustomImportedFont =>
        Boolean(f && typeof f.id === 'string' && typeof f.family === 'string' && typeof f.cssRule === 'string')
    );
  } catch {
    return [];
  }
}

function saveCustomFonts(list: CustomImportedFont[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(CUSTOM_FONTS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

export function injectCustomFontsToDocument(): void {
  if (typeof document === 'undefined') return;
  const list = loadCustomFonts();
  let styleEl = document.getElementById('dx-custom-fonts-style') as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'dx-custom-fonts-style';
    document.head.appendChild(styleEl);
  }
  const rules: string[] = [];
  for (const font of list) {
    if (font.sourceType === 'google-link' && font.sourceUrl) {
      const linkId = `dx-custom-gfont-${font.id}`;
      if (!document.getElementById(linkId)) {
        const link = document.createElement('link');
        link.id = linkId;
        link.rel = 'stylesheet';
        link.href = font.sourceUrl;
        document.head.appendChild(link);
      }
    } else if (font.cssRule) {
      rules.push(font.cssRule);
    }
  }
  styleEl.textContent = rules.join('\n\n');
}

function isSafeFontUrl(url: string): boolean {
  const trimmed = url.trim();
  if (/^data:font\/|^data:application\/(x-font-|font-)/i.test(trimmed)) return true;
  if (/^data:application\/octet-stream;base64,/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function detectFontFormat(url: string): string {
  const clean = url.split('?')[0].toLowerCase();
  if (clean.endsWith('.woff2')) return "format('woff2')";
  if (clean.endsWith('.woff')) return "format('woff')";
  if (clean.endsWith('.otf')) return "format('opentype')";
  if (clean.endsWith('.ttf')) return "format('truetype')";
  return '';
}

function extractFamilyFromGoogleUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const fam = parsed.searchParams.get('family');
    if (!fam) return null;
    return fam.split(':')[0].replace(/\+/g, ' ').trim();
  } catch {
    return null;
  }
}

export function importCustomFontFromCode(
  rawInput: string,
  fallbackFamilyName?: string
): { ok: true; fonts: CustomImportedFont[] } | { ok: false; error: string } {
  const input = rawInput.trim();
  if (!input) {
    return { ok: false, error: 'Paste @font-face CSS, Google Fonts <link>, @import URL, or a direct font file URL.' };
  }

  const existing = loadCustomFonts();
  const added: CustomImportedFont[] = [];
  const now = new Date().toISOString();

  // 1. Google Fonts <link href="...">
  const linkHrefMatch = input.match(/href\s*=\s*["'](https:\/\/fonts\.googleapis\.com\/css2?\?[^"']+)["']/i);
  if (linkHrefMatch) {
    const href = linkHrefMatch[1];
    const famMatches = Array.from(href.matchAll(/[?&]family=([^:&]+)/gi));
    const names = famMatches
      .map((m) => decodeURIComponent(m[1]).replace(/\+/g, ' ').trim())
      .filter(Boolean);
    if (names.length === 0) {
      const guessed = extractFamilyFromGoogleUrl(href) || fallbackFamilyName?.trim();
      if (guessed) names.push(guessed);
    }
    if (names.length === 0) {
      return { ok: false, error: 'Could not detect font family name from the Google Fonts link.' };
    }
    for (const fam of names) {
      added.push({
        id: `cfont_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        family: fam,
        cssRule: '',
        sourceType: 'google-link',
        sourceUrl: href,
        addedAt: now,
      });
    }
  }
  // 2. CSS @import url('...')
  else if (/^\s*@import\s+/i.test(input)) {
    const urlMatch = input.match(/url\(\s*["']?([^"')]+)["']?\s*\)/i);
    if (!urlMatch || !isSafeFontUrl(urlMatch[1])) {
      return { ok: false, error: 'Invalid or unsupported @import font URL.' };
    }
    const url = urlMatch[1];
    const fam =
      extractFamilyFromGoogleUrl(url) ||
      fallbackFamilyName?.trim() ||
      `Imported Font ${existing.length + 1}`;
    added.push({
      id: `cfont_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      family: fam,
      cssRule: /^https:\/\/fonts\.googleapis\.com/i.test(url) ? '' : `@import url("${url}");`,
      sourceType: /^https:\/\/fonts\.googleapis\.com/i.test(url) ? 'google-link' : 'import-url',
      sourceUrl: url,
      addedAt: now,
    });
  }
  // 3. CSS @font-face { ... }
  else if (/@font-face/i.test(input)) {
    const blockMatches = input.match(/@font-face\s*\{[^}]*\}/gi);
    if (!blockMatches || blockMatches.length === 0) {
      return { ok: false, error: 'Malformed @font-face CSS block.' };
    }
    for (const block of blockMatches) {
      const famMatch = block.match(/font-family\s*:\s*["']?([^;"']+)["']?\s*;/i);
      const urlMatch = block.match(/url\(\s*["']?([^"')]+)["']?\s*\)/i);
      if (urlMatch && !isSafeFontUrl(urlMatch[1])) {
        return { ok: false, error: 'Blocked unsafe font URL inside @font-face.' };
      }
      const fam = famMatch?.[1]?.trim() || fallbackFamilyName?.trim();
      if (!fam) {
        return { ok: false, error: 'Please specify a font-family name in @font-face or the Name field.' };
      }
      added.push({
        id: `cfont_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        family: fam,
        cssRule: block,
        sourceType: 'font-face',
        sourceUrl: urlMatch?.[1],
        addedAt: now,
      });
    }
  }
  // 4. Direct URL (Google Fonts CSS or .woff2/.woff/.ttf/.otf)
  else if (/^https?:\/\//i.test(input)) {
    if (!isSafeFontUrl(input)) {
      return { ok: false, error: 'Unsupported URL scheme. Use https:// or http://.' };
    }
    if (/fonts\.googleapis\.com\/css/i.test(input)) {
      const fam = extractFamilyFromGoogleUrl(input) || fallbackFamilyName?.trim();
      if (!fam) return { ok: false, error: 'Could not detect font family name from URL.' };
      added.push({
        id: `cfont_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        family: fam,
        cssRule: '',
        sourceType: 'google-link',
        sourceUrl: input,
        addedAt: now,
      });
    } else {
      const fam = fallbackFamilyName?.trim() || input.split('/').pop()?.split('?')[0]?.replace(/\.(woff2?|ttf|otf)$/i, '').replace(/[-_]+/g, ' ') || `Custom Font ${existing.length + 1}`;
      const fmt = detectFontFormat(input);
      const cssRule = `@font-face {\n  font-family: '${fam.replace(/'/g, '')}';\n  src: url('${input}') ${fmt};\n  font-display: swap;\n}`;
      added.push({
        id: `cfont_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        family: fam,
        cssRule,
        sourceType: 'url',
        sourceUrl: input,
        addedAt: now,
      });
    }
  } else {
    return { ok: false, error: 'Enter a valid @font-face block, Google Fonts <link>, @import URL, or .woff2/.ttf/.otf URL.' };
  }

  const deduped = [...existing];
  for (const f of added) {
    const idx = deduped.findIndex((e) => e.family.toLowerCase() === f.family.toLowerCase());
    if (idx >= 0) deduped[idx] = f;
    else deduped.unshift(f);
  }
  saveCustomFonts(deduped);
  injectCustomFontsToDocument();
  return { ok: true, fonts: added };
}

export function importCustomFontFile(
  fileName: string,
  dataUrl: string,
  overrideName?: string
): { ok: true; font: CustomImportedFont } | { ok: false; error: string } {
  if (!isSafeFontUrl(dataUrl)) {
    return { ok: false, error: 'Unsupported font file data.' };
  }
  const cleanName = (
    overrideName?.trim() ||
    fileName.replace(/\.(woff2?|ttf|otf)$/i, '').replace(/[-_]+/g, ' ').trim() ||
    'Uploaded Font'
  ).replace(/'/g, '');
  const fmt = detectFontFormat(fileName);
  const cssRule = `@font-face {\n  font-family: '${cleanName}';\n  src: url('${dataUrl}') ${fmt};\n  font-display: swap;\n}`;
  const font: CustomImportedFont = {
    id: `cfont_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    family: cleanName,
    cssRule,
    sourceType: 'file',
    addedAt: new Date().toISOString(),
  };
  const next = [font, ...loadCustomFonts().filter((f) => f.family.toLowerCase() !== cleanName.toLowerCase())];
  saveCustomFonts(next);
  injectCustomFontsToDocument();
  return { ok: true, font };
}

export function removeCustomFont(id: string): CustomImportedFont[] {
  const next = loadCustomFonts().filter((f) => f.id !== id);
  saveCustomFonts(next);
  injectCustomFontsToDocument();
  return next;
}

export function getAllFontEntries(): FontCatalogEntry[] {
  const customs: FontCatalogEntry[] = loadCustomFonts().map((f) => ({
    family: f.family,
    category: 'Custom',
    previewTag: 'Custom',
    isCustom: true,
    sourceUrl: f.sourceUrl,
  }));
  const seen = new Set(customs.map((c) => c.family.toLowerCase()));
  const builtIns = FULL_FONT_CATALOG_500.filter((f) => !seen.has(f.family.toLowerCase()));
  return [...customs, ...builtIns];
}

export const FONT_WEIGHT_OPTIONS = [100, 200, 300, 400, 500, 600, 700, 800, 900] as const;

const FAVORITE_FONTS_KEY = 'designx_favorite_fonts_v1';
const RECENT_FONTS_KEY = 'designx_recent_fonts_v1';

export function loadFavoriteFonts(): string[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(FAVORITE_FONTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function toggleFavoriteFont(family: string): string[] {
  const current = loadFavoriteFonts();
  const next = current.includes(family)
    ? current.filter((f) => f !== family)
    : [family, ...current].slice(0, 60);
  try {
    localStorage.setItem(FAVORITE_FONTS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadRecentFonts(): string[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_FONTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function recordRecentFont(family: string): string[] {
  const next = [family, ...loadRecentFonts().filter((f) => f !== family)].slice(0, 16);
  try {
    localStorage.setItem(RECENT_FONTS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadFontSafely(fontFamily?: string): void {
  if (!fontFamily) return;
  const clean = fontFamily.replace(/['"]/g, '').trim();
  const isCustom = loadCustomFonts().some((f) => f.family.toLowerCase() === clean.toLowerCase());
  if (isCustom) {
    injectCustomFontsToDocument();
    return;
  }
  ensureGoogleFontLoaded(clean);
}

// ============================================================================
// OUTLINE COLOR DARKNESS + OPACITY HELPER
// ============================================================================
export function computeOutlineStrokeRgba(
  hexColor = '#0F172A',
  darkness = 0,
  opacity = 1
): string {
  const clampedOpacity = Math.max(0, Math.min(1, opacity));
  const darkFactor = 1 - Math.max(0, Math.min(100, darkness)) / 100;
  let r = 15;
  let g = 23;
  let b = 42;
  const clean = hexColor.replace('#', '').trim();
  if (/^[0-9a-f]{3}$/i.test(clean)) {
    r = parseInt(clean[0] + clean[0], 16);
    g = parseInt(clean[1] + clean[1], 16);
    b = parseInt(clean[2] + clean[2], 16);
  } else if (/^[0-9a-f]{6}$/i.test(clean)) {
    r = parseInt(clean.slice(0, 2), 16);
    g = parseInt(clean.slice(2, 4), 16);
    b = parseInt(clean.slice(4, 6), 16);
  }
  r = Math.round(r * darkFactor);
  g = Math.round(g * darkFactor);
  b = Math.round(b * darkFactor);
  return `rgba(${r}, ${g}, ${b}, ${clampedOpacity.toFixed(2)})`;
}

// ============================================================================
// 3D TEXT, GLOWING TEXT & TAMIL TEXT PRESETS
// ============================================================================
export const TEXT_STYLE_PRESETS_3D_GLOW_TAMIL: TextStylePreset[] = [
  // ---- 3D TEXT (10) ----
  {
    id: '3d-purple-extrude',
    name: '3D Violet Block',
    group: '3d',
    sampleText: 'DESIGN X 3D',
    width: 340,
    height: 78,
    fontFamily: 'Bungee',
    badge: '3D',
    stylePatch: {
      fontFamily: 'Bungee',
      fontSize: 40,
      fontWeight: 800,
      color: '#F8FAFC',
      textAlign: 'center',
      textShadow: '1px 1px 0 #7C3AED, 2px 2px 0 #6D28D9, 3px 3px 0 #5B21B6, 4px 4px 0 #4C1D95, 5px 5px 0 #3B0764, 7px 9px 18px rgba(0,0,0,0.7)',
      text3dPreset: '3d-purple-extrude',
      textStrokeWidth: 0.5,
      textStrokeColor: '#1E1B4B',
      textStrokeOpacity: 0.8,
      textLiveGlow: false,
      textGlowIntensity: 0,
      textFillMode: 'solid',
    },
  },
  {
    id: '3d-gold-cinema',
    name: '3D Royal Gold',
    group: '3d',
    sampleText: 'GOLDEN TITLE',
    width: 360,
    height: 80,
    fontFamily: 'Anton',
    badge: '3D',
    stylePatch: {
      fontFamily: 'Anton',
      fontSize: 46,
      fontWeight: 800,
      color: '#FEF08A',
      textAlign: 'center',
      textShadow: '1px 1px 0 #CA8A04, 2px 2px 0 #A16207, 3px 3px 0 #854D0E, 4px 4px 0 #713F12, 6px 6px 0 #422006, 0 12px 22px rgba(0,0,0,0.65)',
      text3dPreset: '3d-gold-cinema',
      textStrokeWidth: 0.75,
      textStrokeColor: '#78350F',
      textStrokeOpacity: 0.85,
      textGlowColor: '#FACC15',
      textGlowIntensity: 8,
      textFillMode: 'solid',
    },
  },
  {
    id: '3d-cyber-cyan',
    name: '3D Cyber Pop',
    group: '3d',
    sampleText: 'CYBER 3D',
    width: 330,
    height: 76,
    fontFamily: 'Black Ops One',
    badge: '3D',
    stylePatch: {
      fontFamily: 'Black Ops One',
      fontSize: 44,
      fontWeight: 700,
      color: '#E0F2FE',
      textAlign: 'center',
      textShadow: '2px 2px 0 #0284C7, 4px 4px 0 #0369A1, 6px 6px 0 #0C4A6E, 8px 8px 0 #082F49, 0 0 18px rgba(56,189,248,0.55)',
      text3dPreset: '3d-cyber-cyan',
      textStrokeWidth: 0.5,
      textStrokeColor: '#0369A1',
      textGlowColor: '#38BDF8',
      textGlowIntensity: 10,
      textFillMode: 'solid',
    },
  },
  {
    id: '3d-retro-sunset',
    name: '3D Retro Layers',
    group: '3d',
    sampleText: 'RETRO WAVE',
    width: 350,
    height: 82,
    fontFamily: 'Righteous',
    badge: '3D',
    stylePatch: {
      fontFamily: 'Righteous',
      fontSize: 44,
      fontWeight: 700,
      color: '#FFF7ED',
      textAlign: 'center',
      textShadow: '3px 3px 0 #F97316, 6px 6px 0 #EC4899, 9px 9px 0 #6D28D9, 12px 12px 20px rgba(0,0,0,0.6)',
      text3dPreset: '3d-retro-sunset',
      textStrokeWidth: 0.5,
      textStrokeColor: '#431407',
      textFillMode: 'solid',
    },
  },
  {
    id: '3d-comic-red',
    name: '3D Comic Boom',
    group: '3d',
    sampleText: 'BOOM!',
    width: 280,
    height: 84,
    fontFamily: 'Bangers',
    badge: '3D',
    stylePatch: {
      fontFamily: 'Bangers',
      fontSize: 56,
      fontWeight: 700,
      letterSpacing: 3,
      color: '#FACC15',
      textAlign: 'center',
      textShadow: '2px 2px 0 #DC2626, 4px 4px 0 #B91C1C, 6px 6px 0 #0F172A, 8px 8px 12px rgba(0,0,0,0.65)',
      text3dPreset: '3d-comic-red',
      textStrokeWidth: 1.5,
      textStrokeColor: '#0F172A',
      textFillMode: 'solid',
    },
  },
  {
    id: '3d-shade-iso',
    name: '3D Isometric Shade',
    group: '3d',
    sampleText: 'STUDIO 3D',
    width: 350,
    height: 82,
    fontFamily: 'Bungee Shade',
    badge: '3D',
    stylePatch: {
      fontFamily: 'Bungee Shade',
      fontSize: 40,
      fontWeight: 700,
      color: '#67E8F9',
      textAlign: 'center',
      textShadow: '3px 3px 0 #1E1B4B, 6px 6px 14px rgba(0,0,0,0.75)',
      text3dPreset: '3d-shade-iso',
      textFillMode: 'solid',
    },
  },
  {
    id: '3d-silver-chrome',
    name: '3D Steel Chrome',
    group: '3d',
    sampleText: 'CHROME PRO',
    width: 350,
    height: 78,
    fontFamily: 'Archivo Black',
    badge: '3D',
    stylePatch: {
      fontFamily: 'Archivo Black',
      fontSize: 42,
      fontWeight: 800,
      color: '#F8FAFC',
      textAlign: 'center',
      textShadow: '1px 1px 0 #CBD5E1, 2px 2px 0 #94A3B8, 3px 3px 0 #64748B, 4px 4px 0 #475569, 5px 5px 0 #1E293B, 0 10px 20px rgba(0,0,0,0.7)',
      text3dPreset: '3d-silver-chrome',
      textStrokeWidth: 0.5,
      textStrokeColor: '#0F172A',
      textFillMode: 'solid',
    },
  },
  {
    id: '3d-bubble-pink',
    name: '3D Bubble Pop',
    group: '3d',
    sampleText: 'SWEET 3D',
    width: 320,
    height: 80,
    fontFamily: 'Rubik Bubbles',
    badge: '3D',
    stylePatch: {
      fontFamily: 'Rubik Bubbles',
      fontSize: 44,
      fontWeight: 700,
      color: '#F9A8D4',
      textAlign: 'center',
      textShadow: '2px 2px 0 #DB2777, 4px 4px 0 #9D174D, 6px 8px 14px rgba(0,0,0,0.6)',
      text3dPreset: '3d-bubble-pink',
      textFillMode: 'solid',
    },
  },
  {
    id: '3d-emerald-lift',
    name: '3D Emerald Block',
    group: '3d',
    sampleText: 'EMERALD',
    width: 320,
    height: 78,
    fontFamily: 'Titan One',
    badge: '3D',
    stylePatch: {
      fontFamily: 'Titan One',
      fontSize: 44,
      fontWeight: 700,
      color: '#A7F3D0',
      textAlign: 'center',
      textShadow: '2px 2px 0 #10B981, 4px 4px 0 #047857, 6px 6px 0 #064E3B, 8px 10px 18px rgba(0,0,0,0.65)',
      text3dPreset: '3d-emerald-lift',
      textStrokeWidth: 0.5,
      textStrokeColor: '#022C22',
      textFillMode: 'solid',
    },
  },
  {
    id: '3d-pixel-arcade',
    name: '3D Arcade Pixel',
    group: '3d',
    sampleText: 'LEVEL UP',
    width: 340,
    height: 72,
    fontFamily: 'Press Start 2P',
    badge: '3D',
    stylePatch: {
      fontFamily: 'Press Start 2P',
      fontSize: 28,
      fontWeight: 700,
      color: '#FDE047',
      textAlign: 'center',
      textShadow: '3px 3px 0 #EA580C, 6px 6px 0 #1E1B4B',
      text3dPreset: '3d-pixel-arcade',
      textFillMode: 'solid',
    },
  },

  // ---- GLOWING TEXT (10) ----
  {
    id: 'glow-neon-cyan',
    name: 'Neon Cyan Pulse',
    group: 'glow',
    sampleText: 'NEON GLOW',
    width: 330,
    height: 76,
    fontFamily: 'Orbitron',
    badge: 'Glow',
    stylePatch: {
      fontFamily: 'Orbitron',
      fontSize: 40,
      fontWeight: 800,
      color: '#ECFEFF',
      textAlign: 'center',
      textGlowColor: '#22D3EE',
      textGlowIntensity: 20,
      textLiveGlow: true,
      textShadow: 'none',
      textStrokeWidth: 0.5,
      textStrokeColor: '#22D3EE',
      textStrokeOpacity: 0.9,
      textFillMode: 'solid',
    },
  },
  {
    id: 'glow-magenta-laser',
    name: 'Magenta Laser',
    group: 'glow',
    sampleText: 'CYBER NIGHT',
    width: 350,
    height: 76,
    fontFamily: 'Audiowide',
    badge: 'Glow',
    stylePatch: {
      fontFamily: 'Audiowide',
      fontSize: 40,
      fontWeight: 700,
      color: '#FDF2F8',
      textAlign: 'center',
      textGlowColor: '#EC4899',
      textGlowIntensity: 22,
      textLiveGlow: true,
      textShadow: 'none',
      textFillMode: 'solid',
    },
  },
  {
    id: 'glow-violet-aura',
    name: 'Violet Aura',
    group: 'glow',
    sampleText: 'DREAM BIG',
    width: 330,
    height: 76,
    fontFamily: 'Syne',
    badge: 'Glow',
    stylePatch: {
      fontFamily: 'Syne',
      fontSize: 42,
      fontWeight: 800,
      color: '#F5F3FF',
      textAlign: 'center',
      textGlowColor: '#8B5CF6',
      textGlowIntensity: 24,
      textLiveGlow: true,
      textShadow: 'none',
      textFillMode: 'solid',
    },
  },
  {
    id: 'glow-gold-halo',
    name: 'Solar Gold Halo',
    group: 'glow',
    sampleText: 'PREMIUM',
    width: 320,
    height: 76,
    fontFamily: 'Cinzel',
    badge: 'Glow',
    stylePatch: {
      fontFamily: 'Cinzel',
      fontSize: 42,
      fontWeight: 700,
      letterSpacing: 3,
      color: '#FEF9C3',
      textAlign: 'center',
      textGlowColor: '#FACC15',
      textGlowIntensity: 18,
      textLiveGlow: true,
      textFillMode: 'solid',
    },
  },
  {
    id: 'glow-emerald-matrix',
    name: 'Matrix Emerald',
    group: 'glow',
    sampleText: 'ONLINE 24/7',
    width: 330,
    height: 72,
    fontFamily: 'Share Tech Mono',
    badge: 'Glow',
    stylePatch: {
      fontFamily: 'Share Tech Mono',
      fontSize: 38,
      fontWeight: 700,
      color: '#ECFDF5',
      textAlign: 'center',
      textGlowColor: '#10B981',
      textGlowIntensity: 20,
      textLiveGlow: true,
      textFillMode: 'solid',
    },
  },
  {
    id: 'glow-fire-ember',
    name: 'Fire Ember Glow',
    group: 'glow',
    sampleText: 'ON FIRE',
    width: 300,
    height: 76,
    fontFamily: 'Oxanium',
    badge: 'Glow',
    stylePatch: {
      fontFamily: 'Oxanium',
      fontSize: 44,
      fontWeight: 800,
      color: '#FFF7ED',
      textAlign: 'center',
      textGlowColor: '#F97316',
      textGlowIntensity: 24,
      textLiveGlow: true,
      textStrokeWidth: 0.5,
      textStrokeColor: '#EA580C',
      textFillMode: 'solid',
    },
  },
  {
    id: 'glow-rose-outline',
    name: 'Hollow Neon Tube',
    group: 'glow',
    sampleText: 'LIVE SHOW',
    width: 320,
    height: 76,
    fontFamily: 'Tilt Neon',
    badge: 'Glow',
    stylePatch: {
      fontFamily: 'Tilt Neon',
      fontSize: 44,
      fontWeight: 700,
      color: '#FFE4E6',
      textAlign: 'center',
      textGlowColor: '#F43F5E',
      textGlowIntensity: 22,
      textLiveGlow: true,
      textStrokeWidth: 1,
      textStrokeColor: '#FB7185',
      textFillMode: 'solid',
    },
  },
  {
    id: 'glow-script-neon',
    name: 'Neon Sign Script',
    group: 'glow',
    sampleText: 'Open Late',
    width: 320,
    height: 82,
    fontFamily: 'Pacifico',
    badge: 'Glow',
    stylePatch: {
      fontFamily: 'Pacifico',
      fontSize: 46,
      fontWeight: 400,
      color: '#FFF1F2',
      textAlign: 'center',
      textGlowColor: '#F43F5E',
      textGlowIntensity: 22,
      textLiveGlow: true,
      textFillMode: 'solid',
    },
  },
  {
    id: 'glow-ice-blue',
    name: 'Arctic Ice Glow',
    group: 'glow',
    sampleText: 'FROST TECH',
    width: 340,
    height: 74,
    fontFamily: 'Syncopate',
    badge: 'Glow',
    stylePatch: {
      fontFamily: 'Syncopate',
      fontSize: 32,
      fontWeight: 700,
      letterSpacing: 2,
      color: '#F0F9FF',
      textAlign: 'center',
      textGlowColor: '#38BDF8',
      textGlowIntensity: 20,
      textLiveGlow: true,
      textFillMode: 'solid',
    },
  },
  {
    id: 'glow-lime-pulse',
    name: 'Acid Lime Glow',
    group: 'glow',
    sampleText: 'NEXT GEN',
    width: 320,
    height: 74,
    fontFamily: 'Chakra Petch',
    badge: 'Glow',
    stylePatch: {
      fontFamily: 'Chakra Petch',
      fontSize: 44,
      fontWeight: 700,
      color: '#F7FEE7',
      textAlign: 'center',
      textGlowColor: '#84CC16',
      textGlowIntensity: 20,
      textLiveGlow: true,
      textFillMode: 'solid',
    },
  },

  // ---- TAMIL TEXT (12) ----
  {
    id: 'tamil-bold-heading',
    name: 'தமிழ் தலைப்பு',
    group: 'tamil',
    sampleText: 'வணக்கம் தமிழ்!',
    width: 380,
    height: 78,
    fontFamily: 'Noto Sans Tamil',
    badge: 'தமிழ்',
    stylePatch: {
      fontFamily: 'Noto Sans Tamil',
      fontSize: 38,
      fontWeight: 800,
      color: '#FFFFFF',
      textAlign: 'center',
      textShadow: '0 4px 16px rgba(0,0,0,0.45)',
      textFillMode: 'solid',
    },
  },
  {
    id: 'tamil-3d-gold',
    name: '3D கோல்டு தமிழ்',
    group: 'tamil',
    sampleText: 'செம்ம டிசைன்',
    width: 400,
    height: 82,
    fontFamily: 'Baloo Thambi 2',
    badge: '3D',
    stylePatch: {
      fontFamily: 'Baloo Thambi 2',
      fontSize: 42,
      fontWeight: 800,
      color: '#FEF08A',
      textAlign: 'center',
      textShadow: '1px 1px 0 #CA8A04, 2px 2px 0 #A16207, 3px 3px 0 #854D0E, 4px 4px 0 #713F12, 6px 8px 18px rgba(0,0,0,0.7)',
      text3dPreset: 'tamil-3d-gold',
      textStrokeWidth: 0.5,
      textStrokeColor: '#422006',
      textFillMode: 'solid',
    },
  },
  {
    id: 'tamil-neon-glow',
    name: 'நியான் க்ளோ தமிழ்',
    group: 'tamil',
    sampleText: 'புதிய உலகம்',
    width: 380,
    height: 80,
    fontFamily: 'Catamaran',
    badge: 'Glow',
    stylePatch: {
      fontFamily: 'Catamaran',
      fontSize: 42,
      fontWeight: 800,
      color: '#ECFEFF',
      textAlign: 'center',
      textGlowColor: '#22D3EE',
      textGlowIntensity: 20,
      textLiveGlow: true,
      textFillMode: 'solid',
    },
  },
  {
    id: 'tamil-cinema-poster',
    name: 'சினிமா போஸ்டர்',
    group: 'tamil',
    sampleText: 'சிறப்பு படைப்பு',
    width: 400,
    height: 84,
    fontFamily: 'Anek Tamil',
    badge: 'தமிழ்',
    stylePatch: {
      fontFamily: 'Anek Tamil',
      fontSize: 40,
      fontWeight: 800,
      color: '#FDE68A',
      textAlign: 'center',
      textStrokeWidth: 1,
      textStrokeColor: '#7F1D1D',
      textShadow: '3px 3px 0 #DC2626, 6px 6px 18px rgba(0,0,0,0.75)',
      textFillMode: 'solid',
    },
  },
  {
    id: 'tamil-serif-classic',
    name: 'இலக்கிய தமிழ்',
    group: 'tamil',
    sampleText: 'கவிதை வரிகள்',
    width: 380,
    height: 76,
    fontFamily: 'Noto Serif Tamil',
    badge: 'தமிழ்',
    stylePatch: {
      fontFamily: 'Noto Serif Tamil',
      fontSize: 36,
      fontWeight: 700,
      color: '#F1F5F9',
      textAlign: 'center',
      textShadow: '0 3px 12px rgba(0,0,0,0.35)',
      textFillMode: 'solid',
    },
  },
  {
    id: 'tamil-handwritten',
    name: 'கையெழுத்து தமிழ்',
    group: 'tamil',
    sampleText: 'அன்புடன் தமிழ்',
    width: 380,
    height: 78,
    fontFamily: 'Kavivanar',
    badge: 'தமிழ்',
    stylePatch: {
      fontFamily: 'Kavivanar',
      fontSize: 38,
      fontWeight: 600,
      color: '#F9A8D4',
      textAlign: 'center',
      textGlowColor: '#EC4899',
      textGlowIntensity: 10,
      textFillMode: 'solid',
    },
  },
  {
    id: 'tamil-arima-royal',
    name: 'அரிமா ஸ்டைல்',
    group: 'tamil',
    sampleText: 'வாழ்த்துக்கள்',
    width: 380,
    height: 78,
    fontFamily: 'Arima',
    badge: 'தமிழ்',
    stylePatch: {
      fontFamily: 'Arima',
      fontSize: 40,
      fontWeight: 700,
      color: '#E9D5FF',
      textAlign: 'center',
      textGlowColor: '#A855F7',
      textGlowIntensity: 14,
      textFillMode: 'solid',
    },
  },
  {
    id: 'tamil-hind-clean',
    name: 'மாடர்ன் UI தமிழ்',
    group: 'tamil',
    sampleText: 'நவீன வடிவமைப்பு',
    width: 390,
    height: 72,
    fontFamily: 'Hind Madurai',
    badge: 'தமிழ்',
    stylePatch: {
      fontFamily: 'Hind Madurai',
      fontSize: 34,
      fontWeight: 700,
      color: '#F8FAFC',
      textAlign: 'center',
      textFillMode: 'solid',
    },
  },
  {
    id: 'tamil-mukta-banner',
    name: 'பேனர் ஆஃபர் தமிழ்',
    group: 'tamil',
    sampleText: 'சிறப்பு தள்ளுபடி!',
    width: 400,
    height: 78,
    fontFamily: 'Mukta Malar',
    badge: 'தமிழ்',
    stylePatch: {
      fontFamily: 'Mukta Malar',
      fontSize: 38,
      fontWeight: 800,
      color: '#4ADE80',
      textAlign: 'center',
      textStrokeWidth: 0.75,
      textStrokeColor: '#052E16',
      textShadow: '2px 2px 0 #166534, 0 8px 18px rgba(0,0,0,0.55)',
      textFillMode: 'solid',
    },
  },
  {
    id: 'tamil-tiro-editorial',
    name: 'செய்தித் தமிழ்',
    group: 'tamil',
    sampleText: 'முக்கிய செய்தி',
    width: 370,
    height: 74,
    fontFamily: 'Tiro Tamil',
    badge: 'தமிழ்',
    stylePatch: {
      fontFamily: 'Tiro Tamil',
      fontSize: 36,
      fontWeight: 600,
      color: '#F8FAFC',
      textAlign: 'center',
      textFillMode: 'solid',
    },
  },
  {
    id: 'tamil-coiny-fun',
    name: 'கூல் ரவுண்டட் தமிழ்',
    group: 'tamil',
    sampleText: 'மகிழ்ச்சி!',
    width: 340,
    height: 78,
    fontFamily: 'Coiny',
    badge: 'தமிழ்',
    stylePatch: {
      fontFamily: 'Coiny',
      fontSize: 42,
      fontWeight: 700,
      color: '#38BDF8',
      textAlign: 'center',
      textShadow: '2px 2px 0 #1E3A8A, 4px 4px 0 #0F172A',
      textFillMode: 'solid',
    },
  },
  {
    id: 'tamil-meera-bg',
    name: 'பின்னணி தமிழ் (BG)',
    group: 'tamil',
    sampleText: 'தமிழ்',
    width: 460,
    height: 120,
    fontFamily: 'Meera Inimai',
    badge: 'BG',
    opacity: 0.14,
    stylePatch: {
      fontFamily: 'Meera Inimai',
      fontSize: 88,
      fontWeight: 700,
      color: '#FFFFFF',
      textAlign: 'center',
      textIsBackground: true,
      textFillMode: 'solid',
    },
  },
];

// ============================================================================
// TRANSLATION LANGUAGES CATALOG (26 languages)
// ============================================================================
export const TRANSLATION_LANGUAGES: TranslationLanguage[] = [
  { code: 'en', name: 'English', nativeName: 'English', recommendedFont: 'Plus Jakarta Sans' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', recommendedFont: 'Noto Sans Tamil' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', recommendedFont: 'Noto Sans Devanagari' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', recommendedFont: 'Noto Sans Telugu' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', recommendedFont: 'Noto Sans Malayalam' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', recommendedFont: 'Noto Sans Kannada' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', recommendedFont: 'Noto Sans Bengali' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', recommendedFont: 'Noto Sans Devanagari' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', recommendedFont: 'Noto Sans Gujarati' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', recommendedFont: 'Noto Sans Gurmukhi' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', recommendedFont: 'Noto Nastaliq Urdu' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', recommendedFont: 'Plus Jakarta Sans' },
  { code: 'fr', name: 'French', nativeName: 'Français', recommendedFont: 'Playfair Display' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', recommendedFont: 'Inter' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', recommendedFont: 'Cormorant Garamond' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', recommendedFont: 'Poppins' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', recommendedFont: 'Noto Sans JP' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', recommendedFont: 'Noto Sans KR' },
  { code: 'zh-CN', name: 'Chinese (Simplified)', nativeName: '简体中文', recommendedFont: 'Noto Sans SC' },
  { code: 'zh-TW', name: 'Chinese (Traditional)', nativeName: '繁體中文', recommendedFont: 'Noto Sans TC' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', recommendedFont: 'Cairo' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', recommendedFont: 'Montserrat' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', recommendedFont: 'Outfit' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', recommendedFont: 'Noto Sans Thai' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', recommendedFont: 'Be Vietnam Pro' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', recommendedFont: 'DM Sans' },
];

export async function translateTextViaApi(
  text: string,
  targetLang: string,
  targetLangName: string
): Promise<{ translatedText: string; provider: string }> {
  const res = await fetch('/api/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, targetLang, targetLangName }),
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error || 'Translation failed');
  }
  const data = await res.json();
  if (!data?.translatedText) {
    throw new Error('Empty translation response');
  }
  return {
    translatedText: String(data.translatedText),
    provider: String(data.provider || 'translate'),
  };
}
