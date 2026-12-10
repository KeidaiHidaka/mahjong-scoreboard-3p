// src/utils/chips.js

export const CHIP_POINT_VALUE = 5000; // 1枚 = 5p = 5,000点
export const CHIP_P_VALUE = 5;

export function formatChipsSigned(chips = 0) {
  const n = Number(chips) || 0;
  if (n > 0) return `+${n}`;
  if (n < 0) return `${n}`;
  return '±0';
}

export function formatChips(chips = 0) {
  return `${formatChipsSigned(chips)}枚`;
}

export function formatChipsCsv(chips = 0) {
  const n = Number(chips) || 0;
  if (n > 0) return `+${n}`;
  return `${n}`;
}

export function getChipAdjustedScore(score, chips = 0) {
  return score + (Number(chips) || 0) * CHIP_POINT_VALUE;
}
