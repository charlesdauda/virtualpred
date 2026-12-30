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

  let odds = null;

  if (/^\d{1,3}\.\d{1,2}$/.test(normalized)) {
    odds = Number(normalized);
  } else {
    const digits = normalized.replace(/\D/g, "");

    if (digits.length === 3) {
      odds = Number(`${digits[0]}.${digits.slice(1)}`);
    } else if (digits.length === 4) {
      odds = Number(`${digits.slice(0, 2)}.${digits.slice(2)}`);
    }
  }

  return odds >= 1.01 && odds <= 100 ? odds : null;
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

function parseRow(rowRead) {
  const words = normalizeWords(rowRead.words);
  if (words.length === 0) return null;

  const imageWidth =
    Number(rowRead.imageWidth) ||
    Math.max(...words.map((word) => word.bbox.x1));

  const oddsWords = words
    .map((word) => ({ word, odds: readOdds(word.text) }))
    .filter(
      ({ word, odds }) =>
        odds !== null && word.centerX >= imageWidth * 0.34,
    )
    .sort((a, b) => a.word.bbox.x0 - b.word.bbox.x0)
    .slice(0, 3);

  if (oddsWords.length !== 3) return null;

  const firstOddsX = oddsWords[0].word.bbox.x0;
  const oddsCenterY =
    oddsWords.reduce((sum, item) => sum + item.word.centerY, 0) /
    oddsWords.length;
  const teamTolerance = Math.max(30, imageWidth * 0.025);

  const teamWords = words
    .filter(
      (word) =>
        word.bbox.x0 < firstOddsX &&
        Math.abs(word.centerY - oddsCenterY) <= teamTolerance &&
        isTeamCode(word),
    )
    .sort((a, b) => a.bbox.x0 - b.bbox.x0);

  const versus = words.find(isVersus);
  let homeTeam;
  let awayTeam;

  if (versus) {
    homeTeam = teamWords
      .filter((word) => word.bbox.x1 <= versus.bbox.x0)
      .at(-1);

    awayTeam = teamWords.find(
      (word) =>
        word.bbox.x0 >= versus.bbox.x1 &&
        word.bbox.x0 < firstOddsX,
    );
  } else if (teamWords.length >= 2) {
    homeTeam = teamWords[0];
    awayTeam = teamWords.at(-1);
  }

  if (!homeTeam || !awayTeam) return null;

  return {
    homeTeam: homeTeam.text,
    awayTeam: awayTeam.text,
    odds: {
      home: oddsWords[0].odds,
      draw: oddsWords[1].odds,
      away: oddsWords[2].odds,
    },
  };
}

export function parseInstantVirtualFixtures(ocrResult) {
  const rowReads = Array.isArray(ocrResult?.rowReads)
    ? ocrResult.rowReads
    : [];

  const matches = rowReads.map(parseRow).filter(Boolean);

  // Avoid returning the same fixture twice if OCR found overlapping row bands.
  const uniqueMatches = [];
  const seen = new Set();

  for (const match of matches) {
    const key =
      `${match.homeTeam.toLowerCase()}|` +
      `${match.awayTeam.toLowerCase()}|` +
      `${match.odds.home}|${match.odds.draw}|${match.odds.away}`;

    if (!seen.has(key)) {
      seen.add(key);
      uniqueMatches.push(match);
    }
  }

  return uniqueMatches;
}