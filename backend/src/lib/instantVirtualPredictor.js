import { randomInt } from "node:crypto";

const OUTCOMES = ["home", "draw", "away"];

function getProbabilities(odds) {
  const values = {
    home: Number(odds.home),
    draw: Number(odds.draw),
    away: Number(odds.away),
  };

  if (OUTCOMES.some((outcome) => !Number.isFinite(values[outcome]) || values[outcome] <= 1)) {
    return null;
  }

  const implied = {
    home: 1 / values.home,
    draw: 1 / values.draw,
    away: 1 / values.away,
  };

  const total = implied.home + implied.draw + implied.away;

  return {
    home: implied.home / total,
    draw: implied.draw / total,
    away: implied.away / total,
  };
}

function chooseWeightedOutcome(probabilities) {
  const roll = randomInt(1_000_000) / 1_000_000;
  let cumulative = 0;

  for (const outcome of OUTCOMES) {
    cumulative += probabilities[outcome];

    if (roll < cumulative) {
      return outcome;
    }
  }

  return "away";
}

export function predictInstantVirtualPicks(fixtures) {
  const validFixtures = (fixtures ?? [])
    .map((fixture) => ({
      fixture,
      probabilities: getProbabilities(fixture?.odds ?? {}),
    }))
    .filter(
      ({ fixture, probabilities }) =>
        fixture?.homeTeam &&
        fixture?.awayTeam &&
        probabilities,
    );

  if (validFixtures.length < 2) {
    throw new Error("At least two readable fixtures are required.");
  }

  const pool = [...validFixtures];
  const picks = [];

  while (picks.length < 2) {
    const index = randomInt(pool.length);
    const [{ fixture, probabilities }] = pool.splice(index, 1);
    const outcome = chooseWeightedOutcome(probabilities);

    const predictedTeam =
      outcome === "home"
        ? fixture.homeTeam
        : outcome === "away"
          ? fixture.awayTeam
          : "Draw";

    picks.push({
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
    });
  }

  return picks;
}