// src/components/ModalExport.jsx

import React from "react";
import { formatCsvFilename } from "../utils/csvFilename";
import {
  CHIP_P_VALUE,
  CHIP_POINT_VALUE,
  formatChips,
  formatChipsCsv,
} from "../utils/chips";
import {
  calculatePlayerRankings,
  formatPoints,
  formatPointsCsv,
} from "../utils/rankingPoints";

function ModalExport({ visible, players, bustedBy = [], round, onClose, onExport }) {
  if (!visible) return null;

  const currentDate = new Date();
  const dateStr =
    currentDate.getFullYear() +
    '-' +
    String(currentDate.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(currentDate.getDate()).padStart(2, '0');
  const timeStr =
    String(currentDate.getHours()).padStart(2, '0') +
    ':' +
    String(currentDate.getMinutes()).padStart(2, '0');

  const honba = round?.honba ?? 0;

  // プレイヤー順（1〜3）に戻して出力する
  const rankedList = calculatePlayerRankings(players, bustedBy);
  const playersWithPoints = [...rankedList].sort(
    (a, b) => a.originalIndex - b.originalIndex
  );

  const escapeCsv = (field) => {
    const str = String(field);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const playerHeaders = playersWithPoints.flatMap((_, index) => [
    `プレイヤー${index + 1}名`,
    `プレイヤー${index + 1}持ち点`,
    `プレイヤー${index + 1}順位`,
    `プレイヤー${index + 1}飛びp`,
    `プレイヤー${index + 1}順位点込p`,
    `プレイヤー${index + 1}チップ`,
    `プレイヤー${index + 1}チップ反映点`,
    `プレイヤー${index + 1}最終p`,
  ]);

  const playerValues = playersWithPoints.flatMap((p) => [
    p.name,
    p.score,
    p.ranking,
    formatPointsCsv(p.tobiPoints),
    formatPointsCsv(p.scorePoints),
    formatChipsCsv(p.chips),
    p.adjustedScore,
    formatPointsCsv(p.finalPoints),
  ]);

  const csvData = [
    ['日付', '時刻', '風', '局', '本場', ...playerHeaders],
    [dateStr, timeStr, round.wind, round.number, honba, ...playerValues],
  ];

  const csvContent = csvData.map((row) => row.map(escapeCsv).join(',')).join('\n');

  const handleExport = () => {
    onExport(csvContent, formatCsvFilename('3人麻雀結果'));
  };

  return (
    <div className="modal-backdrop">
      <div className="modal modal--large modal-export">
        <button className="modal__close" onClick={onClose}>×</button>
        <div className="modal__header">
          <h2 className="modal__title">試合結果出力</h2>
        </div>
        <div className="modal__content">
          <div className="export-preview">
            <h3>出力データプレビュー</h3>
            <p className="export-preview__note">
              ※50,000点持ち・50,000点返し／順位点（+30, 0, -30、同点折半）／飛ばしボーナス（±10p）／チップ1枚 = {CHIP_P_VALUE}p（{CHIP_POINT_VALUE.toLocaleString()}点）
            </p>
            <div className="csv-preview">
              <table className="export-table">
                <thead>
                  <tr>
                    <th>日付</th>
                    <th>時刻</th>
                    <th>風</th>
                    <th>局</th>
                    <th>本場</th>
                    {playersWithPoints.map((_, index) => (
                      <React.Fragment key={index}>
                        <th>P{index + 1}名</th>
                        <th>持ち点</th>
                        <th>順位</th>
                        <th>飛びp</th>
                        <th>順位点込p</th>
                        <th>チップ</th>
                        <th>チップ反映点</th>
                        <th>最終p</th>
                      </React.Fragment>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>{dateStr}</td>
                    <td>{timeStr}</td>
                    <td>{round.wind}</td>
                    <td>{round.number}</td>
                    <td>{honba}</td>
                    {playersWithPoints.map((player, index) => (
                      <React.Fragment key={index}>
                        <td>{player.name}</td>
                        <td>{player.score.toLocaleString()}</td>
                        <td>{player.ranking}位</td>
                        <td>{formatPoints(player.tobiPoints)}</td>
                        <td>{formatPoints(player.scorePoints)}</td>
                        <td>{formatChips(player.chips)}</td>
                        <td>{player.adjustedScore.toLocaleString()}</td>
                        <td>{formatPoints(player.finalPoints)}</td>
                      </React.Fragment>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div className="modal__actions">
          <button className="btn btn--primary" onClick={handleExport}>
            CSVダウンロード
          </button>
          <button className="btn btn--secondary" onClick={onClose}>
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
}

export default ModalExport;
