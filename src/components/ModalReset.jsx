// src/components/ModalReset.jsx

import React, { useState } from "react";
import "./styles/modals.css";

function ModalReset({ visible, onConfirm, onCancel }) {
  const [keepNames, setKeepNames] = useState(true);

  if (!visible) return null;

  const handleConfirm = () => {
    onConfirm({ keepNames });
    setKeepNames(true);
  };

  const handleCancel = () => {
    setKeepNames(true);
    onCancel();
  };

  return (
    <div className="modal-backdrop">
      <div className="modal modal--medium modal-reset">
        <button className="modal__close" onClick={handleCancel}>×</button>
        <div className="modal__header">
          <h2 className="modal__title">新規対局（リセット）</h2>
        </div>
        <div className="modal__content">
          <p className="modal-reset__description">
            現在の点数・チップ・局・供託棒・点数移動履歴をリセットし、東1局（50,000点持ち・0本場）から新しく始めます。
          </p>
          <p className="modal-reset__warning">
            ※ リセットすると現在の対局データは元に戻せません。
          </p>
          <label className="modal-reset__option">
            <input
              type="checkbox"
              checked={keepNames}
              onChange={(e) => setKeepNames(e.target.checked)}
            />
            <span>プレイヤー名を引き継ぐ</span>
          </label>
        </div>
        <div className="modal__actions">
          <button className="btn btn--danger" onClick={handleConfirm}>
            リセットして開始
          </button>
          <button className="btn btn--secondary" onClick={handleCancel}>
            キャンセル
          </button>
        </div>
      </div>
    </div>
  );
}

export default ModalReset;
