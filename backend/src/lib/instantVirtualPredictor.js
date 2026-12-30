function isValidOdds(value) {
  return Number.isFinite(value) && value > 1;
}

function impliedProbabilities(odds) {
  const raw = {
    home: 1 / odds.home,
    draw: 1 / odds.draw,
    away: 1 / odds.away,
  };

  const total = raw.home + raw.draw + raw.away;

  return {
    home: raw.home / total,
    draw: raw.draw / total,
    away: raw.away / total,
  };
}

export function predictInstantVirtualMatches(fixtures) {
  const uniqueFixtures = new Map();

  for (const fixture of fixtures) {
    if (
      !fixture.homeTeam ||
      !fixture.awayTeam ||
      !isValidOdds(fixture.odds?.home) ||
      !isValidOdds(fixture.odds?.draw) ||
      !isValidOdds(fixture.odds?.away)
    ) {
      continue;
    }

    const key =
      `${fixture.homeTeam.trim().toLowerCase()}-` +
      `${fixture.awayTeam.trim().toLowerCase()}`;

    if (!uniqueFixtures.has(key)) {
      uniqueFixtures.set(key, fixture);
    }
  }

  const candidates = [...uniqueFixtures.values()].map((fixture) => {
    const probabilities = impliedProbabilities(fixture.odds);

    const outcome = Object.entries(probabilities).sort(
      ([, probabilityA], [, probabilityB]) => probabilityB - probabilityA,
    )[0][0];

    const predictedTeam =
      outcome === "home"
        ? fixture.homeTeam
        : outcome === "away"
          ? fixture.awayTeam
          : null;

    return {
      homeTeam: fixture.homeTeam,
      awayTeam: fixture.awayTeam,
      odds: fixture.odds,
      probabilities,
      outcome,
      predictedTeam,
      pickLabel:
        outcome === "draw" ? "Draw" : `${predictedTeam} to win`,
      estimatedProbabilityPercent: Number(
        (probabilities[outcome] * 100).toFixed(1),
      ),
    };
  });

  if (candidates.length < 4) {
    throw new Error(
      "Could not read four complete fixtures with 1X2 odds. Try a clearer screenshot.",
    );
  }

  return candidates
    .sort(
      (a, b) =>
        b.estimatedProbabilityPercent - a.estimatedProbabilityPercent,
    )
    .slice(0, 4);
}