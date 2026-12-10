// src/components/ModalRanking.jsx

import React from "react";
import "./styles/modals.css";
import { CHIP_P_VALUE, CHIP_POINT_VALUE, formatChips } from "../utils/chips";
import {
  calculatePlayerRankings,
  formatPoints,
  rankByFinalPoints,
} from "../utils/rankingPoints";

function ModalRanking({ visible, players, bustedBy = [], onClose }) {
  if (!visible) return null;

  // 素点・順位点・飛び（50,000点持ち / 50,000点返し / +30, 0, -30 / 飛び ±10p / 同点折半）
  const rankedByScore = calculatePlayerRankings(players, bustedBy);

  // 最終ポイント（順位点・飛び ＋ チップ1枚 = 5p / 5,000点）
  const rankedByFinal = rankByFinalPoints(rankedByScore);

  const getPointColorClass = (value) => {
    if (value > 0) return "ranking-item__score--positive";
    if (value < 0) return "ranking-item__score--negative";
    return "";
  };

  return (
    <div className="modal-backdrop">
      <div className="modal modal--large modal-ranking">
        <button className="modal__close" onClick={onClose}>×</button>
        <div className="modal__header">
          <h2 className="modal__title">現在の順位</h2>
        </div>
        <div className="modal__content">
          <div className="ranking-section">
            <h3 className="ranking-section__title">
              素点・順位点・飛び
              <span className="ranking-section__subtitle">
                （50,000点持ち・50,000点返し ／ 順位点 +30, 0, -30 ／ 飛び ±10p ／ 同点折半）
              </span>
            </h3>
            <div className="ranking-list">
              {rankedByScore.map((player) => (
                <div key={player.originalIndex} className="ranking-item">
                  <div className="ranking-item__position">{player.ranking}位</div>
                  <div className="ranking-item__name">
                    <div className="ranking-item__name-row">
                      <span>{player.name}</span>
                      {player.isTobi && <span className="ranking-item__tobi-badge">飛び</span>}
                    </div>
                    <div className="ranking-item__detail">
                      <div>素点 {player.score.toLocaleString()}点（{formatPoints(player.basePoints)}）</div>
                      <div>順位点 {formatPoints(player.rankPoints)}</div>
                      {player.tobiPoints !== 0 && (
                        <div>
                          飛ばしボーナス {formatPoints(player.tobiPoints)}
                          {player.isTobi && player.bustedByIndex !== null
                            ? `（${players[player.bustedByIndex]?.name ?? ''}に飛び）`
                            : ""}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="ranking-item__values">
                    <span className={`ranking-item__score ${getPointColorClass(player.scorePoints)}`}>
                      {formatPoints(player.scorePoints)}
                    </span>
                    <span
                      className={`ranking-item__chips ${
                        player.chips > 0
                          ? "ranking-item__chips--positive"
                          : player.chips < 0
                            ? "ranking-item__chips--negative"
                            : ""
                      }`}
                    >
                      チップ {formatChips(player.chips)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="ranking-section">
            <h3 className="ranking-section__title">
              最終ポイント
              <span className="ranking-section__subtitle">
                （素点・順位点・飛び ＋ チップ反映：1枚 = {CHIP_P_VALUE}p / {CHIP_POINT_VALUE.toLocaleString()}点）
              </span>
            </h3>
            <div className="ranking-list">
              {rankedByFinal.map((player) => (
                <div key={player.originalIndex} className="ranking-item">
                  <div className="ranking-item__position">{player.finalRanking}位</div>
                  <div className="ranking-item__name">
                    <div className="ranking-item__name-row">
                      <span>{player.name}</span>
                      {player.isTobi && <span className="ranking-item__tobi-badge">飛び</span>}
                    </div>
                    <div className="ranking-item__detail">
                      <div>順位点・飛び込 {formatPoints(player.scorePoints)}</div>
                      <div>チップ {formatChips(player.chips)}（{formatPoints(player.chipPoints)}）</div>
                    </div>
                  </div>
                  <div className="ranking-item__values">
                    <span className={`ranking-item__score ${getPointColorClass(player.finalPoints)}`}>
                      {formatPoints(player.finalPoints)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="modal__actions">
          <button className="btn btn--primary" onClick={onClose}>
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
}

export default ModalRanking;
