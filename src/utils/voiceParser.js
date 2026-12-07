import Fuse from "fuse.js";

/**
 * Phonetic Soundex implementation
 */
export function soundex(str) {
  if (!str) return "";
  const s = str.toUpperCase().replace(/[^A-Z]/g, "");
  if (!s) return "";

  const codes = {
    B: 1, F: 1, P: 1, V: 1,
    C: 2, G: 2, J: 2, K: 2, Q: 2, S: 2, X: 2, Z: 2,
    D: 3, T: 3,
    L: 4,
    M: 5, N: 5,
    R: 6,
  };

  const first = s[0];
  let res = first;
  let prev = codes[first] || 0;

  for (let i = 1; i < s.length && res.length < 4; i++) {
    const char = s[i];
    const code = codes[char];
    if (code !== undefined) {
      if (code !== prev) {
        res += code;
        prev = code;
      }
    } else {
      prev = 0;
    }
  }

  while (res.length < 4) res += "0";
  return res;
}

/**
 * Levenshtein distance between two strings
 */
export function levenshtein(a, b) {
  if (!a || !b) return (a || "").length + (b || "").length;
  const s1 = a.toLowerCase();
  const s2 = b.toLowerCase();
  const matrix = Array.from({ length: s1.length + 1 }, () => []);
  for (let i = 0; i <= s1.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= b.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= s1.length; i++) {
    for (let j = 1; j <= s2.length; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  return matrix[s1.length][s2.length];
}

/**
 * Normalized string similarity (0 to 1)
 */
export function calculateSimilarity(s1, s2) {
  if (!s1 || !s2) return 0;
  const a = s1.toLowerCase().trim();
  const b = s2.toLowerCase().trim();
  if (a === b) return 1.0;

  const maxLen = Math.max(a.length, b.length);
  const minLen = Math.min(a.length, b.length);
  if (minLen === 0) return 0;
  if (minLen / maxLen < 0.4 && minLen > 3) return 0;

  const levDist = levenshtein(a, b);
  const levSim = 1 - levDist / maxLen;
  const isSoundexMatch = soundex(a) === soundex(b);
  const soundexBonus = isSoundexMatch && levSim >= 0.5 ? 0.15 : 0;

  return Math.min(1.0, levSim + soundexBonus);
}

const NUMBER_WORDS = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};

/**
 * Converts spoken numbers and colloquial pharmacy dosage combos
 */
export function convertSpokenNumbers(text) {
  let res = text.toLowerCase();

  const colloquialCombos = {
    "one thousand": "1000",
    "two fifty": "250",
    "two hundred fifty": "250",
    "two hundred and fifty": "250",
    "three seventy five": "375",
    "three hundred seventy five": "375",
    "five hundred": "500",
    "six twenty five": "625",
    "six fifty": "650",
    "six hundred fifty": "650",
    "six hundred and fifty": "650",
    "one twenty": "120",
    "one hundred twenty": "120",
    "one hundred and twenty": "120",
    "four hundred": "400",
    "one hundred": "100",
    "three fifty": "350",
    "seven fifty": "750",
    "eight hundred": "800",
    "six five zero": "650",
    "two five zero": "250",
    "five zero zero": "500",
  };

  for (const [phrase, replacement] of Object.entries(colloquialCombos)) {
    const regex = new RegExp(`\\b${phrase}\\b`, "gi");
    res = res.replace(regex, replacement);
  }

  for (const [word, val] of Object.entries(NUMBER_WORDS)) {
    const regex = new RegExp(`\\b${word}\\b`, "gi");
    res = res.replace(regex, val.toString());
  }

  return res;
}

/**
 * Normalize speech while preserving comma boundaries for multi-item splitting
 */
export function normalizeSpeech(input, preserveSeparators = false) {
  if (!input) return "";
  let text = input.toLowerCase();

  // Separate letter-digit boundaries: "amx250" -> "amx 250"
  text = text.replace(/([a-zA-Z]+)(\d+)/g, "$1 $2");
  text = text.replace(/(\d+)([a-zA-Z]+)/g, "$1 $2");

  if (preserveSeparators) {
    text = text.replace(/,/g, " , ");
    text = text.replace(/[^a-zA-Z0-9,\s]/g, " ");
  } else {
    text = text.replace(/[^a-zA-Z0-9\s]/g, " ");
  }

  text = convertSpokenNumbers(text);
  text = text.replace(/\b(milligrams|milligram|mgs)\b/gi, "mg");
  text = text.replace(/\b(milliliters|milliliter|mls)\b/gi, "ml");
  text = text.replace(/\s+/g, " ").trim();
  return text;
}

/**
 * Pharmacy abbreviation map for common shorthand & speech-to-text variants
 */
export const PHARMACY_ALIASES = {
  amx: "Amoxicillin",
  amox: "Amoxicillin",
  amoxi: "Amoxicillin",
  mox: "Amoxicillin",
  amoxicilin: "Amoxicillin",
  para: "Paracetamol",
  pcm: "Paracetamol",
  parasitamol: "Paracetamol",
  parasetamol: "Paracetamol",
  crocin: "Paracetamol",
  calpol: "Paracetamol",
  pacimol: "Paracetamol",
  panadol: "Paracetamol",
  dolo: "Dolo 650",
  az: "Azithromycin",
  azee: "Azithromycin",
  azithro: "Azithromycin",
  azithrol: "Azithromycin",
  azithromycin: "Azithromycin",
  azithral: "Azithral",
  cetri: "Cetirizine",
  ctz: "Cetirizine",
  cetzine: "Cetirizine",
  okacet: "Cetirizine",
  alerid: "Cetirizine",
  setrizine: "Cetirizine",
  cs: "Cough Syrup",
  cough: "Cough Syrup",
  syrup: "Cough Syrup",
  benadryl: "Cough Syrup",
  ascoril: "Cough Syrup",
  ibu: "Ibuprofen",
  brufen: "Ibuprofen",
  combiflam: "Ibuprofen",
  pantop: "Pantoprazole",
  pantocid: "Pantoprazole",
  atorva: "Atorvastatin",
  met: "Metformin",
};

/**
 * Expand abbreviations in a spoken query to improve fuzzy matching
 */
export function expandPharmacyAbbreviations(query) {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  const hasExplicitNumber = tokens.some((t) => /^\d+$/.test(t));

  const expandedTokens = tokens.map((tok) => {
    if (tok === "dolo" && hasExplicitNumber) {
      return "dolo";
    }
    return PHARMACY_ALIASES[tok] ? PHARMACY_ALIASES[tok].toLowerCase() : tok;
  });

  return expandedTokens.join(" ").replace(/\s+/g, " ").trim();
}

export const COMMAND_TRIGGERS = [
  { command: "check_stock", trigger: "check stock of" },
  { command: "check_stock", trigger: "check stock" },
  { command: "check_stock", trigger: "check inventory" },
  { command: "check_stock", trigger: "check availability" },
  { command: "check_stock", trigger: "how much stock" },
  { command: "check_stock", trigger: "how many left" },
  { command: "check_stock", trigger: "is it in stock" },
  { command: "check_stock", trigger: "in stock" },
  { command: "check_stock", trigger: "stock of" },
  { command: "check_stock", trigger: "stock for" },
  { command: "check_stock", trigger: "stock" },

  { command: "clear", trigger: "clear cart" },
  { command: "clear", trigger: "clear all" },
  { command: "clear", trigger: "empty cart" },
  { command: "clear", trigger: "reset cart" },
  { command: "clear", trigger: "clear" },

  { command: "bill", trigger: "generate bill" },
  { command: "bill", trigger: "create bill" },
  { command: "bill", trigger: "print bill" },
  { command: "bill", trigger: "make bill" },
  { command: "bill", trigger: "complete sale" },
  { command: "bill", trigger: "checkout" },
  { command: "bill", trigger: "bill" },

  { command: "stop", trigger: "stop listening" },
  { command: "stop", trigger: "stop mic" },
  { command: "stop", trigger: "stop recording" },
  { command: "stop", trigger: "turn off mic" },
  { command: "stop", trigger: "shut down" },
  { command: "stop", trigger: "quiet" },
  { command: "stop", trigger: "mute" },
  { command: "stop", trigger: "stop" },

  { command: "remove", trigger: "remove from cart" },
  { command: "remove", trigger: "delete from cart" },
  { command: "remove", trigger: "take out" },
  { command: "remove", trigger: "remove" },
  { command: "remove", trigger: "delete" },
  { command: "remove", trigger: "drop" },

  { command: "add", trigger: "add to the cart" },
  { command: "add", trigger: "add to cart" },
  { command: "add", trigger: "add into cart" },
  { command: "add", trigger: "put in cart" },
  { command: "add", trigger: "put into cart" },
  { command: "add", trigger: "please add" },
  { command: "add", trigger: "add" },
  { command: "add", trigger: "buy" },
  { command: "add", trigger: "include" },

  { command: "search", trigger: "search for" },
  { command: "search", trigger: "find medicine" },
  { command: "search", trigger: "look for" },
  { command: "search", trigger: "search" },
  { command: "search", trigger: "lookup" },
  { command: "search", trigger: "find" },
];

export function extractCommand(normalizedText) {
  for (const { command, trigger } of COMMAND_TRIGGERS) {
    const regex = new RegExp(`\\b${trigger}\\b`, "i");
    if (regex.test(normalizedText)) {
      const cleaned = normalizedText.replace(regex, " ").replace(/\s+/g, " ").trim();
      return { command, cleanedText: cleaned, matchedTrigger: trigger };
    }
  }
  return { command: null, cleanedText: normalizedText, matchedTrigger: null };
}

const DOSAGE_NUMBERS = new Set([
  "50", "75", "80", "100", "120", "125", "150", "200", "250",
  "300", "350", "375", "400", "450", "500", "600", "625", "650",
  "750", "800", "1000",
]);

/**
 * Separately extracts quantity ("3", "two", "a", "2 tablets") and dosage ("250", "500", "650")
 * so dosage numbers are never mistaken for cart quantities.
 */
export function extractStrengthAndQuantity(text) {
  let remaining = text.trim();
  let quantity = 1;
  let strength = null;

  // 1. Explicit unit quantity anywhere: e.g. "2 tablets", "qty 3", "3 strips"
  const explicitUnitRegex = /\b(?:qty|quantity|count|take)?\s*(\d+)\s*(?:tablets?|tabs?|capsules?|caps?|bottles?|strips?|units?|items?|packs?)\b/i;
  const unitMatch = remaining.match(explicitUnitRegex);
  if (unitMatch && unitMatch[1]) {
    const q = parseInt(unitMatch[1], 10);
    if (q > 0 && q < 100) {
      quantity = q;
      remaining = remaining.replace(unitMatch[0], " ").replace(/\s+/g, " ").trim();
    }
  } else {
    // 2. Leading indefinite article ("a dolo 650", "an azithro 500")
    const articleMatch = remaining.match(/^(?:a|an)\s+(?=[a-zA-Z])/i);
    if (articleMatch) {
      quantity = 1;
      remaining = remaining.slice(articleMatch[0].length).trim();
    } else {
      // 3. Leading numeric quantity before medicine name (e.g. "3 paracetamol 650", "2 amx 250")
      const leadingQtyMatch = remaining.match(/^(\d+)\s+(?!mg\b|ml\b|mcg\b|g\b)([a-zA-Z].*)$/i);
      if (leadingQtyMatch) {
        const candidateQty = parseInt(leadingQtyMatch[1], 10);
        if (candidateQty >= 1 && candidateQty <= 30 && !DOSAGE_NUMBERS.has(leadingQtyMatch[1])) {
          quantity = candidateQty;
          remaining = leadingQtyMatch[2].trim();
        }
      }
    }
  }

  // Strip leftover filler words like "of", "the", "please"
  const cleanedQuery = remaining
    .replace(/\b(please|uh|um|the|to|cart|in|of|for|with)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  // 4. Extract dosage strength from cleanedQuery (e.g. "650", "250mg", "500 mg")
  const strengthUnitMatch = cleanedQuery.match(/\b(\d+)\s*(?:mg|ml|mcg|g)\b/i);
  if (strengthUnitMatch) {
    strength = strengthUnitMatch[1];
  } else {
    const standaloneStrength = cleanedQuery.match(/\b(1000|800|750|650|625|600|500|450|400|375|350|300|250|200|150|125|120|100|80|75|50|40|30|25|20|15|10|5)\b/);
    if (standaloneStrength) {
      strength = standaloneStrength[1];
    }
  }

  return { strength, quantity, cleanedQuery };
}

/**
 * Builds Fuse.js index across name, genericName, salt, brand, code, and expanded aliases
 */
export function buildMedicineIndex(medicines = []) {
  const index = [];

  for (const med of medicines) {
    const rawName = med.name || "";
    const rawCode = med.code || "";
    const genericName = med.genericName || "";
    const salt = med.salt || "";
    const brand = med.brand || "";

    const strengthMatch = rawName.match(/(\d+)/) || rawCode.match(/(\d+)/);
    const medStrength = strengthMatch ? strengthMatch[1] : null;
    const baseName = rawName.replace(/\d+\s*(mg|ml|mcg|g)?/gi, "").replace(/\s+/g, " ").trim();

    const searchTerms = new Set([
      rawName.toLowerCase(),
      baseName.toLowerCase(),
    ]);

    if (genericName) searchTerms.add(genericName.toLowerCase());
    if (salt) searchTerms.add(salt.toLowerCase());
    if (brand) searchTerms.add(brand.toLowerCase());

    if (rawCode) {
      searchTerms.add(rawCode.toLowerCase());
      searchTerms.add(rawCode.replace(/([a-zA-Z]+)(\d+)/g, "$1 $2").toLowerCase());
      searchTerms.add(rawCode.replace(/\d+/g, "").toLowerCase());
    }

    for (const [alias, canonical] of Object.entries(PHARMACY_ALIASES)) {
      const canLower = canonical.toLowerCase();
      if (
        canLower === baseName.toLowerCase() ||
        canLower === rawName.toLowerCase() ||
        (genericName && canLower === genericName.toLowerCase()) ||
        (salt && canLower === salt.toLowerCase())
      ) {
        searchTerms.add(alias);
        if (medStrength) {
          searchTerms.add(`${alias} ${medStrength}`);
        }
      }
    }

    index.push({
      medicine: med,
      rawName,
      genericName,
      salt,
      brand,
      code: rawCode,
      baseName,
      strength: medStrength,
      searchTerms: Array.from(searchTerms).filter(Boolean),
    });
  }

  const fuse = new Fuse(index, {
    keys: [
      { name: "rawName", weight: 0.4 },
      { name: "searchTerms", weight: 0.4 },
      { name: "genericName", weight: 0.25 },
      { name: "salt", weight: 0.25 },
      { name: "brand", weight: 0.2 },
      { name: "code", weight: 0.2 },
      { name: "baseName", weight: 0.25 },
    ],
    threshold: 0.4,
    includeScore: true,
    minMatchCharLength: 2,
    ignoreLocation: true,
  });

  return { index, fuse };
}

export function generateNgrams(tokens) {
  const ngrams = [];
  const maxN = Math.min(4, tokens.length);
  for (let n = 1; n <= maxN; n++) {
    for (let i = 0; i <= tokens.length - n; i++) {
      ngrams.push(tokens.slice(i, i + n).join(" "));
    }
  }
  return ngrams;
}

const COMMON_CONVERSATIONAL_WORDS = new Set([
  "hello", "hi", "hey", "how", "are", "you", "today", "good", "morning",
  "evening", "afternoon", "what", "is", "this", "that", "there", "here",
  "like", "phrase", "test", "gibberish", "okay", "fine", "cool", "yeah",
  "yes", "no", "not", "why", "who", "when", "where", "can", "could",
  "would", "should", "will", "shall", "about", "some", "any", "more",
]);

function matchClauseToMedicine(cleanedQuery, extractedStrength, indexData) {
  const { index, fuse } = indexData;
  if (!cleanedQuery || index.length === 0) {
    return { medicine: null, confidence: 0, suggestions: [], matchedPhrase: "" };
  }

  const expandedQuery = expandPharmacyAbbreviations(cleanedQuery);
  const queryVariants = Array.from(new Set([cleanedQuery, expandedQuery])).filter(Boolean);

  const candidates = [];

  for (const variant of queryVariants) {
    const tokens = variant.split(/\s+/).filter(Boolean);
    const ngrams = Array.from(new Set([...generateNgrams(tokens), variant]));

    for (const phrase of ngrams) {
      const trimmed = phrase.trim();
      if (!trimmed || trimmed.length < 2) continue;

      const phraseWords = trimmed.split(/\s+/);
      if (phraseWords.every((w) => COMMON_CONVERSATIONAL_WORDS.has(w))) continue;

      // A. Fuse.js fuzzy match (threshold 0.4)
      const fuseResults = fuse.search(trimmed);
      for (const r of fuseResults.slice(0, 6)) {
        const fuseScore = 1 - (r.score || 0);
        if (fuseScore >= 0.52) {
          candidates.push({ entry: r.item, score: fuseScore, phrase: trimmed });
        }
      }

      // B. Phonetic / Levenshtein fallback
      for (const item of index) {
        for (const term of item.searchTerms) {
          const sim = calculateSimilarity(trimmed, term);
          if (sim >= 0.68) {
            candidates.push({ entry: item, score: sim, phrase: trimmed });
          }
        }
      }
    }
  }

  if (candidates.length === 0) {
    // Broad fallback for suggestions
    const broadSuggestions = fuse
      .search(expandedQuery || cleanedQuery)
      .slice(0, 3)
      .map((r) => r.item.medicine);

    return {
      medicine: null,
      confidence: 0,
      suggestions: broadSuggestions,
      matchedPhrase: "",
    };
  }

  const medicineScoreMap = new Map();

  for (const cand of candidates) {
    const medId = cand.entry.medicine._id || cand.entry.medicine.name;
    let score = cand.score;

    if (extractedStrength && cand.entry.strength) {
      if (cand.entry.strength === extractedStrength) {
        score += 0.35;
      } else {
        score -= 0.3;
      }
    }

    // If user simply said "dolo" without dosage, favor "Dolo 650"
    if (
      !extractedStrength &&
      /\bdolo\b/i.test(cleanedQuery) &&
      cand.entry.rawName.toLowerCase() === "dolo 650"
    ) {
      score += 0.25;
    }

    score = Math.max(0, score);

    if (!medicineScoreMap.has(medId) || medicineScoreMap.get(medId).score < score) {
      medicineScoreMap.set(medId, {
        medicine: cand.entry.medicine,
        score,
        phrase: cand.phrase,
        entry: cand.entry,
      });
    }
  }

  const sorted = Array.from(medicineScoreMap.values()).sort((a, b) => b.score - a.score);
  const bestMatch = sorted[0];

  const suggestions = sorted
    .slice(1, 4)
    .filter((s) => s.score >= 0.35)
    .map((s) => s.medicine);

  const confidenceThreshold = 0.6;

  if (bestMatch && bestMatch.score >= confidenceThreshold) {
    const finalConf = Math.min(1.0, bestMatch.score);
    return {
      medicine: bestMatch.medicine,
      confidence: Number(finalConf.toFixed(2)),
      suggestions: finalConf < 0.85 ? suggestions : [],
      matchedPhrase: bestMatch.phrase,
      strength: extractedStrength || bestMatch.entry.strength,
    };
  }

  return {
    medicine: null,
    confidence: bestMatch ? Number(Math.min(1.0, bestMatch.score).toFixed(2)) : 0,
    suggestions: sorted.slice(0, 3).map((s) => s.medicine),
    matchedPhrase: bestMatch ? bestMatch.phrase : "",
    strength: extractedStrength,
  };
}

/**
 * Multi-item Voice Parser:
 * Splits compound speech on "and", "also", "plus", or commas,
 * parses separate quantity vs dosage, and fuzzy-matches against MongoDB medicines.
 */
export function parseVoiceCommands(rawSpeech, medicines = []) {
  if (!rawSpeech || typeof rawSpeech !== "string" || !rawSpeech.trim()) {
    return [];
  }

  const normalizedFull = normalizeSpeech(rawSpeech, true);
  const segments = normalizedFull
    .split(/\s*(?:,|\b(?:and|also|plus)\b)\s*/i)
    .map((s) => s.trim())
    .filter(Boolean);

  const indexData = buildMedicineIndex(medicines);
  const results = [];
  let inheritedCommand = null;

  for (const segment of segments) {
    const cleanSeg = segment.replace(/,/g, " ").replace(/\s+/g, " ").trim();
    if (!cleanSeg) continue;

    const { command: explicitCommand, cleanedText } = extractCommand(cleanSeg);
    const command = explicitCommand || inheritedCommand;

    if (explicitCommand && ["add", "remove"].includes(explicitCommand)) {
      inheritedCommand = explicitCommand;
    }

    const strippedSystem = cleanedText.replace(/\b(cart|all|mic|listening)\b/g, "").trim();
    if (["clear", "bill", "stop"].includes(command) && (!strippedSystem || strippedSystem.length <= 2)) {
      results.push({
        command,
        medicine: null,
        strength: null,
        quantity: 1,
        query: cleanSeg,
        confidence: 1.0,
        suggestions: [],
        rawText: segment,
        matchedPhrase: command,
      });
      continue;
    }

    const { strength, quantity, cleanedQuery } = extractStrengthAndQuantity(cleanedText);
    const match = matchClauseToMedicine(cleanedQuery, strength, indexData);

    results.push({
      command: command || "add",
      medicine: match.medicine,
      strength: match.strength || strength,
      quantity,
      query: cleanedQuery,
      confidence: match.confidence,
      suggestions: match.suggestions,
      rawText: segment,
      matchedPhrase: match.matchedPhrase,
    });
  }

  return results;
}

/**
 * Single-result wrapper preserved for backward compatibility
 */
export function parseVoiceInput(rawSpeech, medicines = []) {
  const list = parseVoiceCommands(rawSpeech, medicines);
  if (list.length === 0) {
    return {
      command: null,
      medicine: null,
      strength: null,
      quantity: 1,
      confidence: 0,
      suggestions: [],
      rawText: rawSpeech || "",
      matchedPhrase: "",
    };
  }
  return list[0];
}
