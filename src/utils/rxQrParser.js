import { parseVoiceInput } from "./voiceParser.js";

export const SAMPLE_RX_DATA = {
  rxId: "RX-2026-4821",
  patient: "Aarav Sharma",
  prescribedBy: "Dr. Meera Nair",
  items: [
    { name: "Dolo 650", qty: 2 },
    { name: "Amoxicillin 250mg", qty: 1 },
    { name: "Cetirizine 10mg", qty: 2 },
    { name: "Azithromycin 500mg", qty: 1 },
  ],
};

export const SAMPLE_RX_PAYLOAD = JSON.stringify(SAMPLE_RX_DATA);

function parseQuantityFromLine(line) {
  let clean = line.trim();
  let qty = 1;

  // Pattern: "2x Dolo 650" or "2 x Dolo 650"
  const prefixMatch = clean.match(/^(\d+)\s*[x×]\s+(.+)$/i);
  if (prefixMatch) {
    qty = Math.max(1, parseInt(prefixMatch[1], 10) || 1);
    return { nameQuery: prefixMatch[2].trim(), qty };
  }

  // Pattern: "Dolo 650 x 2" / "Dolo 650 - 2" / "Dolo 650 (2)" / "Dolo 650 : 2"
  const suffixMatch = clean.match(/^(.+?)\s*(?:[x×\-:]|\()\s*(\d+)\s*\)?$/i);
  if (suffixMatch) {
    const possibleQty = parseInt(suffixMatch[2], 10);
    if (possibleQty >= 1 && possibleQty <= 50) {
      qty = possibleQty;
      return { nameQuery: suffixMatch[1].trim(), qty };
    }
  }

  return { nameQuery: clean, qty };
}

/**
 * Parses QR code text (JSON or structured prescription lines) and matches each
 * medicine against inventory using the existing fuzzy voiceParser matcher.
 */
export function parseRxQrPayload(rawText, allMedicines = []) {
  if (!rawText || typeof rawText !== "string") {
    return { meta: null, matchedEntries: [], unmatchedLabels: [] };
  }

  const trimmed = rawText.trim();
  let rawItems = [];
  let meta = null;

  // 1. Try JSON payload first
  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      rawItems = parsed;
    } else if (parsed && typeof parsed === "object") {
      meta = {
        rxId: parsed.rxId || parsed.id || null,
        patient: parsed.patient || null,
        prescribedBy: parsed.prescribedBy || parsed.doctor || null,
      };
      rawItems = parsed.items || parsed.medicines || parsed.rx || [];
    }
  } catch {
    // 2. Fallback: structured multi-line or comma-separated Rx text
    const lines = trimmed
      .split(/\r?\n|;/)
      .map((l) => l.trim())
      .filter((l) => l && !/^(rx|patient|doctor|date)\b[:#\s]/i.test(l));

    const expandedLines = [];
    for (const line of lines) {
      if (line.includes(",") && lines.length === 1) {
        expandedLines.push(...line.split(",").map((s) => s.trim()).filter(Boolean));
      } else {
        expandedLines.push(line);
      }
    }

    rawItems = expandedLines.map((line) => parseQuantityFromLine(line));
  }

  const matchedEntries = [];
  const unmatchedLabels = [];

  for (const entry of rawItems) {
    const label =
      typeof entry === "string"
        ? entry
        : entry?.name || entry?.medicine || entry?.nameQuery || entry?.code || "";
    if (!label || !String(label).trim()) continue;

    const requestedQty = Math.max(
      1,
      Number(entry?.qty ?? entry?.quantity ?? 1) || 1
    );

    const parsedMatch = parseVoiceInput(String(label), allMedicines);

    if (parsedMatch.medicine) {
      matchedEntries.push({
        medicine: parsedMatch.medicine,
        qty: parsedMatch.quantity > 1 && typeof entry === "string" ? parsedMatch.quantity : requestedQty,
        requestedLabel: String(label).trim(),
      });
    } else {
      unmatchedLabels.push({
        label: String(label).trim(),
        qty: requestedQty,
        suggestions: parsedMatch.suggestions || [],
      });
    }
  }

  return { meta, matchedEntries, unmatchedLabels };
}
