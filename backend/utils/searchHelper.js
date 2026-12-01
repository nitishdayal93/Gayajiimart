/**
 * Smart Search Helper for Gaya Jii Mart
 * Provides:
 * 1. Bilingual Hindi/Hinglish/English synonym dictionary
 * 2. Phonetic character substitution regex (e.g. charjer <-> charger)
 * 3. Damerau-Levenshtein distance fuzzy matching (typo tolerance)
 */

// Common phonetic and Hindi-English everyday grocery & electronics synonyms
const SYNONYM_MAP = {
  // Electronics
  charjer: ['charger', 'adapter', 'cable', 'type-c', 'mobile charger'],
  chargr: ['charger', 'adapter', 'cable'],
  charjur: ['charger', 'adapter'],
  carger: ['charger'],
  chajer: ['charger'],
  charger: ['charger', 'adapter', 'cable'],
  adapter: ['charger', 'adapter'],
  adaptor: ['charger', 'adapter'],
  cable: ['cable', 'wire', 'cord', 'type-c'],
  taar: ['wire', 'cable', 'cord'],
  wire: ['cable', 'wire', 'cord'],
  cord: ['cord', 'cable', 'wire'],
  blub: ['bulb', 'led'],
  balb: ['bulb', 'led'],
  bulab: ['bulb', 'led'],
  bulb: ['bulb', 'led', 'light'],
  light: ['bulb', 'light', 'batten', 'tube light'],
  batti: ['bulb', 'light', 'batten'],
  tubelight: ['batten', 'tube light', 'led'],
  tube: ['batten', 'tube light'],
  batten: ['batten', 'tube light'],
  swich: ['switch', 'modular switch'],
  swtch: ['switch'],
  sweetch: ['switch'],
  switch: ['switch', 'roma'],
  button: ['switch'],
  bord: ['board', 'extension', 'spike'],
  board: ['board', 'extension', 'spike'],
  extension: ['extension', 'board', 'spike'],
  filips: ['philips', 'bulb'],
  philip: ['philips'],
  philips: ['philips'],
  havels: ['havells'],
  havel: ['havells'],
  havells: ['havells'],
  siska: ['syska'],
  ciska: ['syska'],
  syska: ['syska'],
  orient: ['orient'],
  panasonic: ['anchor', 'panasonic'],
  anchor: ['anchor', 'roma'],

  // Vegetables
  alu: ['potato', 'aloo', 'alu'],
  aalu: ['potato', 'aloo', 'alu'],
  aloo: ['potato', 'aloo', 'alu'],
  potato: ['potato', 'aloo'],
  patato: ['potato', 'aloo'],
  poteto: ['potato', 'aloo'],
  pyaj: ['onion', 'pyaz', 'pyaj'],
  pyaz: ['onion', 'pyaz', 'pyaj'],
  piyaj: ['onion', 'pyaz'],
  onion: ['onion', 'pyaz'],
  tamatar: ['tomato', 'tamatar'],
  tomatar: ['tomato', 'tamatar'],
  tamator: ['tomato', 'tamatar'],
  tomato: ['tomato', 'tamatar'],
  adrak: ['ginger', 'adrak'],
  adrakh: ['ginger', 'adrak'],
  ginger: ['ginger', 'adrak'],
  lahsun: ['garlic', 'lahsun'],
  lahsan: ['garlic', 'lahsun'],
  garlic: ['garlic', 'lahsun'],
  mirch: ['chilli', 'chili', 'mirch'],
  mirchi: ['chilli', 'chili', 'mirch'],
  chili: ['chilli', 'mirch'],
  chilli: ['chilli', 'mirch'],
  kheera: ['cucumber', 'kheera'],
  khira: ['cucumber', 'kheera'],
  cucumber: ['cucumber', 'kheera'],
  gajar: ['carrot', 'gajar'],
  gajr: ['carrot', 'gajar'],
  carrot: ['carrot', 'gajar'],
  mooli: ['radish', 'mooli'],
  muli: ['radish', 'mooli'],
  radish: ['radish', 'mooli'],
  palak: ['spinach', 'palak'],
  spinach: ['spinach', 'palak'],
  gobi: ['gobhi', 'cauliflower'],
  gobhi: ['cauliflower', 'gobhi'],
  phoolgobi: ['cauliflower', 'gobhi'],
  cauliflower: ['cauliflower', 'gobhi'],
  broccoli: ['broccoli'],
  brokoli: ['broccoli'],
  bhutta: ['sweet corn', 'bhutta', 'corn'],
  corn: ['sweet corn', 'bhutta'],
  papita: ['papaya', 'papita'],
  papaya: ['papaya', 'papita'],
  mushroom: ['mushroom', 'dhingri'],
  dhingri: ['mushroom'],
  capsicum: ['capsicum', 'shimla'],
  shimla: ['capsicum', 'apple'],

  // Fruits
  seb: ['apple', 'seb'],
  saib: ['apple', 'seb'],
  apple: ['apple', 'seb'],
  aple: ['apple', 'seb'],
  kela: ['banana', 'kela'],
  kelaa: ['banana', 'kela'],
  banana: ['banana', 'kela'],
  santra: ['orange', 'santra'],
  santre: ['orange', 'santra'],
  orange: ['orange', 'santra'],
  narangi: ['orange', 'santra'],
  anaar: ['pomegranate', 'anaar', 'anar'],
  anar: ['pomegranate', 'anaar'],
  pomegranate: ['pomegranate', 'anaar'],
  dalim: ['pomegranate', 'anaar'],
  angoor: ['grapes', 'angoor'],
  angur: ['grapes', 'angoor'],
  grapes: ['grapes', 'angoor'],

  // Sweets & Dairy
  tilkut: ['tilkut', 'ramna', 'gud', 'khoya'],
  tilkoot: ['tilkut', 'ramna'],
  tilwa: ['tilkut'],
  ramna: ['ramna', 'tilkut'],
  peda: ['peda', 'kesar', 'prasad'],
  pedha: ['peda', 'kesar'],
  prasad: ['peda', 'vishnupad'],
  ghee: ['ghee', 'cow ghee', 'danedar'],
  ghi: ['ghee', 'cow ghee'],
  cowghee: ['ghee'],
  paneer: ['paneer', 'malai paneer'],
  panir: ['paneer'],
  khaja: ['khaja', 'silao'],
  mithai: ['tilkut', 'peda', 'khaja', 'sweets'],
  sweet: ['tilkut', 'peda', 'khaja', 'sweets'],
  sweets: ['tilkut', 'peda', 'khaja', 'sweets'],
  doodh: ['milk', 'dairy', 'paneer', 'ghee'],
  dudh: ['milk', 'dairy'],
  milk: ['dairy', 'milk', 'paneer', 'ghee'],

  // Groceries
  atta: ['atta', 'sharbati', 'wheat', 'chakki'],
  aata: ['atta', 'wheat', 'chakki'],
  aatta: ['atta', 'wheat'],
  wheat: ['atta', 'sharbati', 'wheat'],
  gehu: ['atta', 'wheat'],
  flour: ['atta', 'wheat'],
  dal: ['dal', 'arhar', 'toor'],
  daal: ['dal', 'arhar', 'toor'],
  arhar: ['arhar', 'toor', 'dal'],
  toor: ['toor', 'arhar', 'dal'],
  chawal: ['rice', 'basmati', 'dubar', 'chawal'],
  chawl: ['rice', 'basmati'],
  chaawal: ['rice', 'basmati'],
  rice: ['rice', 'basmati', 'dubar'],
  basmati: ['basmati', 'rice', 'dubar'],
  tel: ['mustard oil', 'oil', 'kachi ghani'],
  tail: ['mustard oil', 'oil'],
  oil: ['mustard oil', 'oil', 'kachi ghani'],
  sarso: ['mustard oil', 'oil'],
  mustard: ['mustard oil', 'oil'],
  jeera: ['cumin', 'jeera'],
  jira: ['cumin', 'jeera'],
  cumin: ['cumin', 'jeera']
};

/**
 * Calculates Damerau-Levenshtein distance between two strings
 * Handles insertions, deletions, substitutions, and transpositions.
 */
export function damerauLevenshtein(a, b) {
  if (a === b) return 0;
  if (!a) return (b || '').length;
  if (!b) return (a || '').length;

  const al = a.length;
  const bl = b.length;
  const matrix = Array.from({ length: al + 1 }, () => new Array(bl + 1).fill(0));

  for (let i = 0; i <= al; i++) matrix[i][0] = i;
  for (let j = 0; j <= bl; j++) matrix[0][j] = j;

  for (let i = 1; i <= al; i++) {
    for (let j = 1; j <= bl; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,       // deletion
        matrix[i][j - 1] + 1,       // insertion
        matrix[i - 1][j - 1] + cost // substitution
      );

      // Transposition
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        matrix[i][j] = Math.min(matrix[i][j], matrix[i - 2][j - 2] + 1);
      }
    }
  }

  return matrix[al][bl];
}

/**
 * Escapes special regex characters in a string
 */
export function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Converts a search word into a phonetic/flexible regular expression pattern.
 * E.g., 'charjer' -> matches 'charger' or 'charjer'
 */
export function buildPhoneticPattern(word) {
  if (!word || word.length < 2) return escapeRegex(word);

  let p = word.toLowerCase().trim();

  // Character normalization mappings for common Indian phonetic variations
  p = p
    // j and soft g
    .replace(/[jg]/g, '[jg]')
    // ph and f
    .replace(/(ph|f)/g, '(?:ph|f)')
    // v and w
    .replace(/[vw]/g, '[vw]')
    // s and sh
    .replace(/(sh|s)/g, '(?:sh|s)')
    // ee and i and y
    .replace(/(ee|i|y)/g, '(?:ee|i|y)')
    // oo and u
    .replace(/(oo|u)/g, '(?:oo|u)')
    // z and j
    .replace(/[zj]/g, '[zj]');

  return p;
}

/**
 * Extracts and expands search terms including synonyms and phonetic variations
 */
export function expandSearchTerms(searchStr) {
  if (!searchStr || typeof searchStr !== 'string') return [];

  const rawTokens = searchStr
    .toLowerCase()
    .trim()
    .split(/[\s,+-]+/)
    .filter((t) => t.length > 0);

  const expanded = new Set();
  const searchPhrases = new Set();

  // Add the full query phrase
  searchPhrases.add(searchStr.trim());

  rawTokens.forEach((token) => {
    expanded.add(token);

    // Look up in synonym map
    if (SYNONYM_MAP[token]) {
      SYNONYM_MAP[token].forEach((syn) => {
        expanded.add(syn);
        searchPhrases.add(syn);
      });
    }

    // Check fuzzy match against synonym keys if token is >= 3 chars
    if (token.length >= 3) {
      Object.keys(SYNONYM_MAP).forEach((key) => {
        const dist = damerauLevenshtein(token, key);
        if (dist <= 1 || (token.length >= 6 && dist <= 2)) {
          SYNONYM_MAP[key].forEach((syn) => {
            expanded.add(syn);
            searchPhrases.add(syn);
          });
        }
      });
    }
  });

  return {
    rawTokens,
    expandedTokens: Array.from(expanded),
    searchPhrases: Array.from(searchPhrases)
  };
}

/**
 * Builds MongoDB $or search conditions for products
 */
export function buildProductSearchFilter(searchStr) {
  if (!searchStr || typeof searchStr !== 'string' || searchStr.trim() === '') {
    return null;
  }

  const { rawTokens, expandedTokens, searchPhrases } = expandSearchTerms(searchStr);
  const orConditions = [];

  // 1. Exact or partial phrase matching across name, brand, description
  searchPhrases.forEach((phrase) => {
    const escaped = escapeRegex(phrase);
    const phraseRegex = new RegExp(escaped, 'i');
    orConditions.push({ name: phraseRegex });
    orConditions.push({ brand: phraseRegex });
    orConditions.push({ shortDescription: phraseRegex });
    orConditions.push({ description: phraseRegex });
    orConditions.push({ subcategory: phraseRegex });
  });

  // 2. Phonetic regex for raw tokens (e.g. charjer -> char[jg]er)
  rawTokens.forEach((token) => {
    try {
      const phoneticPattern = buildPhoneticPattern(token);
      const phoneticRegex = new RegExp(phoneticPattern, 'i');
      orConditions.push({ name: phoneticRegex });
      orConditions.push({ shortDescription: phoneticRegex });
      orConditions.push({ description: phoneticRegex });
    } catch {
      // fallback to standard regex if regex compile fails
      const fallback = new RegExp(escapeRegex(token), 'i');
      orConditions.push({ name: fallback });
    }
  });

  // 3. Expanded synonyms matching
  expandedTokens.forEach((token) => {
    const escaped = escapeRegex(token);
    const tokenRegex = new RegExp(escaped, 'i');
    orConditions.push({ name: tokenRegex });
    orConditions.push({ brand: tokenRegex });
  });

  return { $or: orConditions };
}

/**
 * Fuzzy in-memory ranker / matcher for typo fallback
 * Compares query tokens with product fields and returns matched products
 */
export function fuzzyMatchProducts(products, searchStr) {
  if (!searchStr || !Array.isArray(products) || products.length === 0) return [];

  const rawTokens = searchStr
    .toLowerCase()
    .trim()
    .split(/[\s,+-]+/)
    .filter((t) => t.length > 0);

  if (rawTokens.length === 0) return products;

  const scored = [];

  for (const prod of products) {
    const nameLower = (prod.name || '').toLowerCase();
    const brandLower = (prod.brand || '').toLowerCase();
    const descLower = (prod.shortDescription || prod.description || '').toLowerCase();
    const prodTokens = `${nameLower} ${brandLower} ${descLower}`
      .split(/[\s,()+-]+/)
      .filter((t) => t.length > 1);

    let bestScore = 0;

    for (const searchToken of rawTokens) {
      // 1. Direct substring in product name
      if (nameLower.includes(searchToken)) {
        bestScore = Math.max(bestScore, 100);
        continue;
      }

      // 2. Check token against each word in product
      for (const pToken of prodTokens) {
        if (pToken === searchToken) {
          bestScore = Math.max(bestScore, 95);
          break;
        }

        const maxLen = Math.max(searchToken.length, pToken.length);
        const dist = damerauLevenshtein(searchToken, pToken);

        // Allow distance 1 for 4-5 letter words, distance 2 for 6+ letter words
        const allowedDist = searchToken.length <= 4 ? 1 : 2;

        if (dist <= allowedDist) {
          // Similarity percentage (0 to 90)
          const similarity = Math.round((1 - dist / maxLen) * 90);
          bestScore = Math.max(bestScore, similarity);
        }
      }
    }

    if (bestScore >= 55) {
      scored.push({ product: prod, score: bestScore });
    }
  }

  // Sort by highest relevance score
  scored.sort((a, b) => b.score - a.score);
  return scored.map((s) => s.product);
}

