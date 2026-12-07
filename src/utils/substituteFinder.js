import Fuse from "fuse.js";

const EQUIVALENCE_GROUPS = [
  ["paracetamol", "dolo", "crocin", "calpol", "pacimol", "panadol"],
  ["azithromycin", "azithral", "azee"],
  ["amoxicillin", "mox", "novamox", "amoxil"],
  ["amoxicillin clavulanate", "augmentin", "moxikind", "clavam"],
  ["cetirizine", "cetzine", "okacet", "alerid", "levocetirizine"],
  ["ibuprofen", "brufen", "combiflam"],
  ["pantoprazole", "pantocid", "pan", "pantodac"],
  ["acyclovir", "acivir", "zovirax"],
  ["doxycycline", "doxt"],
  ["clindamycin", "dalacin"],
  ["metformin", "glycomet", "glucophage"],
  ["atorvastatin", "atorva", "lipitor"],
  ["losartan", "losar"],
  ["amlodipine", "amlopres", "stamlo"],
  ["omeprazole", "omez"],
  ["esomeprazole", "nexpro"],
  ["rabeprazole", "rablet", "razo"],
  ["ciprofloxacin", "cifran", "ciplox"],
  ["levofloxacin", "levoflox", "livoflox"],
  ["montelukast", "montair", "montek"],
];

function getBaseMolecule(med) {
  const raw = (med?.genericName || med?.salt || med?.name || "").toLowerCase();
  return raw
    .replace(/\b\d+\s*(mg|ml|mcg|g|%)\b/gi, "")
    .replace(/\b\d+\b/g, "")
    .replace(/\b(tablet|tablets|capsule|capsules|syrup|cream|ointment|drops|gel|gargle|injection|sr|xr|er|plus)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

function getStrength(med) {
  const raw = `${med?.name || ""} ${med?.code || ""}`;
  const m = raw.match(/\b(\d+)\b/);
  return m ? m[1] : null;
}

function getEquivalenceGroupIndex(text) {
  const clean = text.toLowerCase();
  for (let i = 0; i < EQUIVALENCE_GROUPS.length; i++) {
    if (EQUIVALENCE_GROUPS[i].some((term) => clean.includes(term))) {
      return i;
    }
  }
  return -1;
}

/**
 * Finds available (in-stock & non-expired) alternative medicines
 * matching the same salt, therapeutic group, or base molecule.
 */
export function findSubstituteMedicines(targetMed, allMedicines = [], limit = 3) {
  if (!targetMed || !Array.isArray(allMedicines) || allMedicines.length === 0) {
    return [];
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const available = allMedicines.filter((m) => {
    if (!m || m._id === targetMed._id) return false;
    if ((Number(m.quantity) || 0) <= 0) return false;
    if (m.expiryDate) {
      const exp = new Date(m.expiryDate);
      if (exp < today) return false;
    }
    return true;
  });

  if (available.length === 0) return [];

  const targetBase = getBaseMolecule(targetMed);
  const targetStrength = getStrength(targetMed);
  const targetGroup = getEquivalenceGroupIndex(
    `${targetMed.name || ""} ${targetMed.genericName || ""} ${targetMed.salt || ""}`
  );

  const scored = [];

  for (const cand of available) {
    let score = 0;
    const candBase = getBaseMolecule(cand);
    const candStrength = getStrength(cand);
    const candGroup = getEquivalenceGroupIndex(
      `${cand.name || ""} ${cand.genericName || ""} ${cand.salt || ""}`
    );

    if (targetMed.salt && cand.salt && targetMed.salt.toLowerCase() === cand.salt.toLowerCase()) {
      score += 80;
    } else if (
      targetMed.genericName &&
      cand.genericName &&
      targetMed.genericName.toLowerCase() === cand.genericName.toLowerCase()
    ) {
      score += 75;
    }

    if (targetGroup !== -1 && candGroup === targetGroup) {
      score += 65;
    }

    if (targetBase && candBase) {
      if (targetBase === candBase) {
        score += 60;
      } else if (
        targetBase.split(" ")[0] === candBase.split(" ")[0] &&
        targetBase.split(" ")[0].length >= 4
      ) {
        score += 45;
      }
    }

    if (targetStrength && candStrength && targetStrength === candStrength) {
      score += 20;
    }

    if (score > 0) {
      // Slight preference for healthier stock
      score += Math.min(10, Math.floor((Number(cand.quantity) || 0) / 20));
      scored.push({ medicine: cand, score });
    }
  }

  if (scored.length > 0) {
    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((s) => s.medicine);
  }

  // Fuzzy fallback if no direct salt/molecule match
  const fuse = new Fuse(available, {
    keys: ["name", "genericName", "salt", "brand"],
    threshold: 0.45,
    ignoreLocation: true,
  });

  return fuse
    .search(targetBase || targetMed.name || "")
    .slice(0, limit)
    .map((r) => r.item);
}
