// src/components/ModalWin.jsx

import React, { useState, useEffect } from "react";
import ModalFuCalculator from "./ModalFuCalculator";
import "./styles/modals.css";

const validFuList = [20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 110];

function getHanFuValidationError(han, fu, method) {
  if (han >= 5) return ""; // 満貫以上は常にOK
  if (!validFuList.includes(fu)) {
    return "その翻数と符の組み合わせは無効です。";
  }

  if (han === 1 && (fu === 20 || fu === 25)) {
    return "1翻で20符・25符の組み合わせは無効です。";
  }

  if (method === "ron" && fu === 20) {
    return "20符はツモ（平和ツモ）のみ有効です。";
  }

  if (method === "tsumo" && han === 2 && fu === 25) {
    return "25符（七対子）のツモは3翻以上になります。";
  }

  return "";
}

function ModalWin({ visible, winnerIndex, players, onSubmit, onCancel, initialMethod = "ron"}) {
  const [han, setHan] = useState(3);
  const [fu, setFu] = useState(30);
  const [method, setMethod] = useState(initialMethod);
  const [loserIndex, setLoserIndex] = useState(null);
  const [waremeIndex, setWaremeIndex] = useState(null);
  const [ippatsu, setIppatsu] = useState(false);
  const [redDora, setRedDora] = useState(0);
  const [uraDora, setUraDora] = useState(0);
  const [error, setError] = useState("");
  
  // 符計算モーダルの状態を追加
  const [showFuCalculator, setShowFuCalculator] = useState(false);

  useEffect(() => {
    if (visible) {
      setHan(3);
      setFu(30);
      setMethod(initialMethod);
      setLoserIndex(null);
      setWaremeIndex(null);
      setIppatsu(false);
      setRedDora(0);
      setUraDora(0);
      setError("");
      setShowFuCalculator(false);
    }
  }, [visible, initialMethod]);

  const chipUnit = (ippatsu ? 1 : 0) + redDora + uraDora;

  const getWaremeHint = () => {
    if (waremeIndex === null || !players[waremeIndex]) return "";
    const waremeName = players[waremeIndex].name;
    if (waremeIndex === winnerIndex) {
      return `和了者（${waremeName}）が割れ目のため、和了点が2倍になります`;
    }
    if (method === "tsumo") {
      return `${waremeName}の支払い分のみ和了点が2倍になります`;
    }
    if (loserIndex === null) {
      return `${waremeName}が放銃者の場合、和了点が2倍になります`;
    }
    if (waremeIndex === loserIndex) {
      return `放銃者（${waremeName}）が割れ目のため、和了点が2倍になります`;
    }
    return `和了者・放銃者以外が割れ目のため、今回は通常点数です`;
  };

  const waremeHint = getWaremeHint();

  const handleSubmit = () => {
    const validationError = getHanFuValidationError(han, fu, method);
    if (validationError) {
      setError(validationError);
      return;
    }
    if (method === "ron" && loserIndex === null) {
      setError("ロンの場合は放銃者を選択してください。");
      return;
    }
    setError(""); // エラーなしの場合はクリアしてから送信
    onSubmit({ han, fu, method, loserIndex, waremeIndex, ippatsu, redDora, uraDora });
  };

  // 符計算モーダルから符が確定された時の処理
  const handleFuCalculated = (calculatedFu) => {
    setFu(calculatedFu);
    setShowFuCalculator(false);
    setError(""); // エラーをクリア
  };

  // 符計算モーダルがキャンセルされた時の処理
  const handleFuCalculatorCancel = () => {
    setShowFuCalculator(false);
  };

  if (!visible) return null;

  return (
    <div className="modal-backdrop">
      <div className="modal modal--medium win-modal">
        <div className="modal__header">
          <h2>和了入力</h2>
        </div>
        
        <div className="modal__content">
          <div className="form-group">
            <label>翻（1〜13+）</label>
            <select value={han} onChange={(e) => setHan(Number(e.target.value))}>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {i + 1}
                </option>
              ))}
              <option value={13}>13+</option>
            </select>
          </div>
          
          <div className="form-group">
            <p></p>
            <label>符（満貫以上は不要）</label>
              <select
                value={fu}
                onChange={(e) => setFu(Number(e.target.value))}
                disabled={han >= 5}
              >
                {[20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 110].map((val) => (
                  <option key={val} value={val}>
                    {val}
                  </option>
                ))}
              </select>
              <div >
              {han < 5 && (
                <button 
                  type="button"
                  onClick={() => setShowFuCalculator(true)}
                  className="btn btn--light"
                  disabled={han >= 5}
                >
                  符計算
                </button>
              )}
              </div>
          </div>
          
          <div className="form-group">
            <p></p>
            <label>和了方法</label>
            <div className="win-modal__method-options">
              <label>
                <input
                  type="radio"
                  name="win-method"
                  value="ron"
                  checked={method === "ron"}
                  onChange={(e) => setMethod(e.target.value)}
                />
                ロン
              </label>
              <label>
                <input
                  type="radio"
                  name="win-method"
                  value="tsumo"
                  checked={method === "tsumo"}
                  onChange={(e) => setMethod(e.target.value)}
                />
                ツモ
              </label>
            </div>
          </div>
          
          {method === "ron" && (
            <div className="form-group">
              <label>放銃者</label>
              <select
                value={loserIndex ?? ""}
                onChange={(e) => setLoserIndex(Number(e.target.value))}
              >
                <option value="" disabled>
                  選択してください
                </option>
                {players.map((p, i) =>
                  i !== winnerIndex ? (
                    <option key={i} value={i}>
                      {p.name}
                    </option>
                  ) : null
                )}
              </select>
            </div>
          )}

          <div className="form-group">
            <label>割れ目</label>
            <select
              value={waremeIndex === null ? "" : waremeIndex}
              onChange={(e) =>
                setWaremeIndex(e.target.value === "" ? null : Number(e.target.value))
              }
            >
              <option value="">なし</option>
              {players.map((p, i) => (
                <option key={i} value={i}>
                  {p.name}
                </option>
              ))}
            </select>
            {waremeHint && <div className="win-modal__wareme-hint">{waremeHint}</div>}
          </div>

          <div className="win-modal__chips-section">
            <h3 className="win-modal__chips-title">ボーナスチップ</h3>

            <div className="form-group">
              <label className="toggle-switch-row">
                <span className="toggle-switch-row__label">一発</span>
                <span className="toggle-switch">
                  <input
                    type="checkbox"
                    role="switch"
                    aria-checked={ippatsu}
                    checked={ippatsu}
                    onChange={(e) => setIppatsu(e.target.checked)}
                  />
                  <span className="toggle-switch__slider" />
                </span>
              </label>
            </div>

            <div className="win-modal__chips-grid">
              <div className="form-group">
                <label>赤の枚数（0〜12）</label>
                <select value={redDora} onChange={(e) => setRedDora(Number(e.target.value))}>
                  {Array.from({ length: 13 }, (_, i) => (
                    <option key={i} value={i}>
                      {i}枚
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>裏の枚数（0〜14）</label>
                <select value={uraDora} onChange={(e) => setUraDora(Number(e.target.value))}>
                  {Array.from({ length: 15 }, (_, i) => (
                    <option key={i} value={i}>
                      {i}枚
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {chipUnit > 0 && (
              <div className="win-modal__chips-preview">
                {method === "tsumo"
                  ? `チップ移動: 他家2人から各${chipUnit}枚（計 +${chipUnit * 2}枚）`
                  : `チップ移動: 放銃者から +${chipUnit}枚`}
              </div>
            )}
          </div>
          
          {error && <p className="error-message">{error}</p>}
        </div>
        
        <div className="modal__footer">
          <div className="win-modal__actions">
            <button className="btn btn--primary" onClick={handleSubmit}>確定</button>
            <button className="btn btn--secondary" onClick={onCancel}>キャンセル</button>
          </div>
        </div>
      </div>

      {/* 符計算モーダル */}
      <ModalFuCalculator
        visible={showFuCalculator}
        onCalculated={handleFuCalculated}
        onCancel={handleFuCalculatorCancel}
      />
    </div>
  );
}

export default ModalWin;