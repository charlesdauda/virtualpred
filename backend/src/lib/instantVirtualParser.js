function cleanToken(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function isVersus(word) {
  return ["vs", "v5", "vss", "v"].includes(cleanToken(word.text));
}

function isTeamCode(word) {
  return /^[a-z]{2,4}$/i.test(word.text) && !isVersus(word);
}

function readOdds(value) {
  const normalized = String(value ?? "")
    .trim()
    .replace(",", ".")
    .replace(/[^\d.]/g, "");

  if (/^\d{1,3}\.\d{1,2}$/.test(normalized)) {
    const odds = Number(normalized);
    return odds >= 1.01 && odds <= 100 ? odds : null;
  }

  const digits = normalized.replace(/\D/g, "");

  if (digits.length === 3) {
    const odds = Number(`${digits[0]}.${digits.slice(1)}`);
    return odds >= 1.01 && odds <= 100 ? odds : null;
  }

  if (digits.length === 4) {
    const odds = Number(`${digits.slice(0, 2)}.${digits.slice(2)}`);
    return odds >= 1.01 && odds <= 100 ? odds : null;
  }

  return null;
}

function normalizeWords(words = []) {
  return words
    .filter((word) => word?.bbox)
    .map((word) => ({
      ...word,
      text: String(word.text ?? "").trim(),
      centerX: (word.bbox.x0 + word.bbox.x1) / 2,
      centerY: (word.bbox.y0 + word.bbox.y1) / 2,
    }))
    .filter((word) => word.text);
}

function groupWordsByRow(words, tolerance) {
  const sorted = [...words].sort(
    (a, b) => a.centerY - b.centerY || a.bbox.x0 - b.bbox.x0,
  );

  const rows = [];

  for (const word of sorted) {
    let row = rows.find(
      (candidate) => Math.abs(candidate.centerY - word.centerY) <= tolerance,
    );

    if (!row) {
      row = { centerY: word.centerY, words: [] };
      rows.push(row);
    }

    row.words.push(word);
    row.centerY =
      row.words.reduce((sum, item) => sum + item.centerY, 0) /
      row.words.length;
  }

  return rows;
}

function parseRow(words, imageWidth, sourceY) {
  const versusWords = words.filter(isVersus);
  if (versusWords.length === 0) return null;

  const oddsTolerance = Math.max(40, imageWidth * 0.025);

  // Try each recognized “vs” in this row and keep one aligned with the odds.
  for (const versus of versusWords) {
    const oddsWords = words
      .map((word) => ({ word, odds: readOdds(word.text) }))
      .filter(
        ({ word, odds }) =>
          odds !== null &&
          word.centerX >= imageWidth * 0.34 &&
          Math.abs(word.centerY - versus.centerY) <= oddsTolerance,
      )
      .sort((a, b) => a.word.bbox.x0 - b.word.bbox.x0)
      .slice(0, 3);

    if (oddsWords.length !== 3) continue;

    const firstOddsX = oddsWords[0].word.bbox.x0;

    const teamWords = words
      .filter(
        (word) =>
          word.bbox.x0 < firstOddsX &&
          Math.abs(word.centerY - versus.centerY) <= oddsTolerance &&
          isTeamCode(word),
      )
      .sort((a, b) => a.bbox.x0 - b.bbox.x0);

    const homeTeam = teamWords
      .filter((word) => word.bbox.x1 <= versus.bbox.x0)
      .at(-1);

    const awayTeam = teamWords.find(
      (word) =>
        word.bbox.x0 >= versus.bbox.x1 &&
        word.bbox.x0 < firstOddsX,
    );

    if (!homeTeam || !awayTeam) continue;

    const relevantWords = [
      homeTeam,
      versus,
      awayTeam,
      ...oddsWords.map((item) => item.word),
    ];

    const confidences = relevantWords
      .map((word) => Number(word.confidence))
      .filter(Number.isFinite);

    const quality =
      confidences.length > 0
        ? confidences.reduce((sum, value) => sum + value, 0) /
          confidences.length
        : 0;

    return {
      homeTeam: homeTeam.text,
      awayTeam: awayTeam.text,
      odds: {
        home: oddsWords[0].odds,
        draw: oddsWords[1].odds,
        away: oddsWords[2].odds,
      },
      _y: sourceY ?? versus.centerY,
      _quality: quality,
    };
  }

  return null;
}

export function parseInstantVirtualFixtures(ocrResult) {
  const fullWords = normalizeWords(ocrResult?.words);
  const imageWidth =
    Number(ocrResult?.imageWidth) ||
    Math.max(0, ...fullWords.map((word) => word.bbox.x1));

  if (!imageWidth) return [];

  const fullScreenTolerance = Math.max(35, imageWidth * 0.035);

  const fullScreenCandidates = groupWordsByRow(
    fullWords,
    fullScreenTolerance,
  )
    .map((row) => parseRow(row.words, imageWidth, row.centerY))
    .filter(Boolean);

  const croppedCandidates = (ocrResult?.rowReads ?? [])
    .map((row) => {
      const words = normalizeWords(row.words);
      const rowWidth =
        Number(row.imageWidth) ||
        Math.max(0, ...words.map((word) => word.bbox.x1));

      return rowWidth
        ? parseRow(words, rowWidth, row.sourceY)
        : null;
    })
    .filter(Boolean);

  // Prefer the clearer OCR result, then remove duplicate reads of the same row.
  const candidates = [...fullScreenCandidates, ...croppedCandidates].sort(
    (a, b) => b._quality - a._quality,
  );

  const uniqueMatches = [];
  const rowDistance = Math.max(70, imageWidth * 0.06);

  for (const candidate of candidates) {
    const duplicate = uniqueMatches.some(
      (saved) =>
        Math.abs(saved._y - candidate._y) < rowDistance ||
        (
          saved.homeTeam.toLowerCase() === candidate.homeTeam.toLowerCase() &&
          saved.awayTeam.toLowerCase() === candidate.awayTeam.toLowerCase()
        ),
    );

    if (!duplicate) uniqueMatches.push(candidate);
  }

  return uniqueMatches
    .sort((a, b) => a._y - b._y)
    .map(({ _y, _quality, ...match }) => match);
}