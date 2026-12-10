// src/utils/rankingPoints.js

import { CHIP_P_VALUE, CHIP_POINT_VALUE, getChipAdjustedScore } from './chips.js';

export const STARTING_SCORE = 50000;
export const RETURN_SCORE = 50000;
// 3人麻雀：50,000点持ち・50,000点返し／順位点(+30, 0, -30)
export const UMA_OKA_POINTS = [30, 0, -30];
// 飛ばしボーナス：0点未満（マイナス）で飛び（飛ばした人 +10p、飛んだ人 -10p）
export const TOBI_BONUS_POINTS = 10;

export function roundToOneDecimal(value) {
  const rounded = Math.round(value * 10) / 10;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function formatPoints(value) {
  const rounded = roundToOneDecimal(value);
  if (rounded > 0) return `+${rounded.toFixed(1)}p`;
  if (rounded < 0) return `${rounded.toFixed(1)}p`;
  return '±0.0p';
}

export function formatPointsCsv(value) {
  const rounded = roundToOneDecimal(value);
  if (rounded > 0) return `+${rounded.toFixed(1)}`;
  return rounded.toFixed(1);
}

/**
 * 3人麻雀：50,000点持ち・50,000点返し／順位点(+30, 0, -30)／飛ばしボーナス(±10p)の計算を行う。
 * 同点のプレイヤーがいる場合は該当順位の順位点を折半する。
 * 0点未満（マイナス）のプレイヤーは飛び（-10p）。
 * 飛ばした和了者（bustedBy[i]）が記録されていればその人に+10p、
 * 流局等で和了者以外により飛んだ場合はトップ（同点トップの場合は折半）に+10pを加算する。
 */
export function calculatePlayerRankings(players, bustedBy = []) {
  const indexed = players.map((player, index) => ({
    ...player,
    chips: player.chips ?? 0,
    originalIndex: index,
  }));

  const sortedByScore = [...indexed].sort(
    (a, b) => b.score - a.score || a.originalIndex - b.originalIndex
  );

  // トップのプレイヤー（同点トップ含む）を特定
  const topScore = sortedByScore[0]?.score;
  const topIndexes = sortedByScore
    .filter((p) => p.score === topScore)
    .map((p) => p.originalIndex);

  // 飛ばしボーナス（±10p）を各プレイヤー（originalIndex基準）で集計
  const tobiPointsMap = Array.from({ length: players.length }, () => 0);
  indexed.forEach((player) => {
    if (player.score < 0) {
      tobiPointsMap[player.originalIndex] -= TOBI_BONUS_POINTS;

      const buster = bustedBy?.[player.originalIndex];
      if (
        typeof buster === 'number' &&
        Number.isInteger(buster) &&
        buster >= 0 &&
        buster < players.length &&
        buster !== player.originalIndex
      ) {
        tobiPointsMap[buster] += TOBI_BONUS_POINTS;
      } else {
        const recipients = topIndexes.filter((idx) => idx !== player.originalIndex);
        if (recipients.length > 0) {
          const share = TOBI_BONUS_POINTS / recipients.length;
          recipients.forEach((idx) => {
            tobiPointsMap[idx] += share;
          });
        }
      }
    }
  });

  const enriched = [];
  let i = 0;
  while (i < sortedByScore.length) {
    let j = i;
    while (j + 1 < sortedByScore.length && sortedByScore[j + 1].score === sortedByScore[i].score) {
      j++;
    }

    const groupSize = j - i + 1;
    let rankPointSum = 0;
    for (let k = i; k <= j; k++) {
      rankPointSum += UMA_OKA_POINTS[k] ?? 0;
    }
    const splitRankPoints = rankPointSum / groupSize;
    const ranking = i + 1;

    for (let k = i; k <= j; k++) {
      const player = sortedByScore[k];
      const basePoints = (player.score - RETURN_SCORE) / 1000;
      const tobiPoints = tobiPointsMap[player.originalIndex] ?? 0;
      const scorePoints = roundToOneDecimal(basePoints + splitRankPoints + tobiPoints);
      const chipPoints = player.chips * CHIP_P_VALUE;
      const finalPoints = roundToOneDecimal(scorePoints + chipPoints);
      const adjustedScore = getChipAdjustedScore(player.score, player.chips);
      const isTobi = player.score < 0;
      const busterIndex =
        isTobi &&
        typeof bustedBy?.[player.originalIndex] === 'number' &&
        bustedBy[player.originalIndex] !== player.originalIndex
          ? bustedBy[player.originalIndex]
          : null;

      enriched.push({
        ...player,
        ranking,
        isTobi,
        bustedByIndex: busterIndex,
        basePoints: roundToOneDecimal(basePoints),
        rankPoints: roundToOneDecimal(splitRankPoints),
        tobiPoints: roundToOneDecimal(tobiPoints),
        scorePoints,
        chipPoints,
        chipScoreDiff: player.chips * CHIP_POINT_VALUE,
        finalPoints,
        adjustedScore,
      });
    }

    i = j + 1;
  }

  return enriched;
}

/**
 * 最終ポイント（順位点＋飛び＋チップ込み）で順位付けした一覧を返す（同点は同順位）。
 */
export function rankByFinalPoints(enrichedPlayers) {
  const sorted = [...enrichedPlayers].sort(
    (a, b) => b.finalPoints - a.finalPoints || b.score - a.score || a.originalIndex - b.originalIndex
  );

  let currentRank = 1;
  return sorted.map((player, index) => {
    if (index > 0 && sorted[index - 1].finalPoints !== player.finalPoints) {
      currentRank = index + 1;
    }
    return {
      ...player,
      finalRanking: currentRank,
    };
  });
}
