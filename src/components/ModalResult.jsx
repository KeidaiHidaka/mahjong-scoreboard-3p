// src/components/ModalResult.jsx

import React from "react";
import "./styles/modals.css";

function ModalResult({ visible, result, players, onClose }) {
  if (!visible || !result) return null;

  const dealerName = players.find((p) => p.isDealer)?.name ?? "不明";
  const isWin = result.method === "ron" || result.method === "tsumo";

  return (
    <div className="modal-backdrop">
      <div className="modal modal--medium modal-result">
        <div className="modal-result__info">
          <h2>
            {result.method === "ryukyoku"
              ? "流局結果"
              : result.method === "penalty"
                ? "満貫罰符結果"
                : "和了結果"}
          </h2>

          <span>
            <span className="modal-result__info-label">
              {result.method === "penalty" ? "対象：" : "和了者："}
            </span>
            <span className="modal-result__info-value">
              {result.method === "penalty" ? result.chonboPlayer : result.winner}
            </span>
          </span>
          <p></p>
          <span>
            <span className="modal-result__info-label">親：</span>
            <span className="modal-result__info-value">{dealerName}</span>
          </span>
          <p></p>
          <span>
            <span className="modal-result__info-label">形式：</span>
            <span className="modal-result__info-value">
              {result.method === "ron"
                ? "ロン"
                : result.method === "tsumo"
                  ? "ツモ"
                  : result.method === "ryukyoku"
                    ? "流局"
                    : result.method === "penalty"
                      ? "チョンボ"
                      : ""}
            </span>
          </span>
        </div>

        {isWin && (
          <div className="modal-result__score">
            {result.han >= 5 ? (
              <div>{result.han}翻</div>
            ) : (
              <div>{result.han}翻 {result.fu}符</div>
            )}
          </div>
        )}

        <div className="modal-result__details">
          <h3>点数移動</h3>
          <ul>
            {result.details.map((item, idx) => (
              <li key={idx}>
                <span className="modal-result__transfer">
                  {item.from} → {item.to}
                  {item.isWaremeDoubled && (
                    <span className="modal-result__wareme-tag">割れ目×2</span>
                  )}
                </span>
                <span
                  className={`modal-result__points ${
                    item.points > 0
                      ? "modal-result__points--positive"
                      : "modal-result__points--negative"
                  }`}
                >
                  {`${item.points > 0 ? "+" : ""}${item.points}点`}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {result.waremeInfo && (
          <div className="modal-result__wareme-bonus">
            割れ目: {result.waremeInfo.playerName}
            {result.waremeInfo.applied
              ? "（和了点2倍適用）"
              : "（今回の和了は対象外）"}
          </div>
        )}

        {result.honbaBonus > 0 && (
          <div className="modal-result__reach-bonus">
            本場（{result.honba}本場）: +{result.honbaBonus}点（支払い内訳に含む）
          </div>
        )}

        {result.reachBonus > 0 && (
          <div className="modal-result__reach-bonus">
            リーチ棒: +{result.reachBonus}点
          </div>
        )}

        {result.chipInfo && result.chipInfo.unit > 0 && (
          <div className="modal-result__chip-bonus">
            ボーナスチップ: +{result.chipInfo.totalGain}枚（
            {result.method === "tsumo"
              ? `他家各${result.chipInfo.unit}枚`
              : `放銃者から${result.chipInfo.unit}枚`}
            {[
              result.chipInfo.ippatsu ? "一発" : null,
              result.chipInfo.redDora > 0 ? `赤${result.chipInfo.redDora}` : null,
              result.chipInfo.uraDora > 0 ? `裏${result.chipInfo.uraDora}` : null,
            ].filter(Boolean).length > 0
              ? `｜${[
                  result.chipInfo.ippatsu ? "一発" : null,
                  result.chipInfo.redDora > 0 ? `赤${result.chipInfo.redDora}` : null,
                  result.chipInfo.uraDora > 0 ? `裏${result.chipInfo.uraDora}` : null,
                ]
                  .filter(Boolean)
                  .join("・")}`
              : ""}
            ）
          </div>
        )}

        {Array.isArray(result.tobiEvents) && result.tobiEvents.length > 0 && (
          <div className="modal-result__tobi-alert">
            <div className="modal-result__tobi-title">飛び発生！（0点未満）</div>
            {result.tobiEvents.map((ev, idx) => (
              <div key={idx} className="modal-result__tobi-detail">
                {ev.busterName
                  ? `${ev.name}（-10p） ← ${ev.busterName}（+10p）`
                  : `${ev.name}（-10p）／トップへ（+10p）`}
              </div>
            ))}
          </div>
        )}

        <div className="modal-result__total">
          {result.method === "penalty"
            ? `合計罰符: ${result.totalGain}点`
            : `合計得点: +${result.totalGain}点`}
        </div>

        <div className="modal-result__actions">
          <button className="btn btn--primary" onClick={onClose}>OK</button>
        </div>
      </div>
    </div>
  );
}

export default ModalResult;
