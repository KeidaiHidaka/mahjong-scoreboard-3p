// src/components/PlayerPanel.jsx

import React, { useState, useEffect } from "react";
import { formatChipsSigned } from "../utils/chips";

function PlayerPanel({
  name,
  score,
  chips = 0,
  reached,
  reversed,
  onReach,
  onRequestCancel,
  onWin,
  isDealer,
  onNameChange,
  className,
  wind, // 自風を受け取る
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [inputName, setInputName] = useState(name);

  useEffect(() => {
    setInputName(name);
  }, [name]);

  const handleNameClick = () => {
    setIsEditing(true);
  };

  const handleNameSubmit = () => {
    setIsEditing(false);
    if (inputName.trim() && onNameChange) {
      onNameChange(inputName.trim());
    } else {
      setInputName(name);
    }
  };

  const isTobi = score < 0;

  const panelClasses = [
    "panel",
    "panel--player",
    "player-panel",
    className,
    reversed ? "panel--reversed" : "",
    reached ? "panel--reached" : "",
    isDealer ? "panel--dealer" : "",
    isTobi ? "panel--tobi" : "",
  ].filter(Boolean).join(" ");

  return (
    <div className={panelClasses}>
      <div className="player-info">
        {isEditing ? (
          <input
            type="text"
            value={inputName}
            onChange={(e) => setInputName(e.target.value)}
            onBlur={handleNameSubmit}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleNameSubmit();
            }}
            autoFocus
          />
        ) : (
          <div className="player-panel__name-section">
            <span
              className={`player-panel__name ${isDealer ? "player-panel__name--dealer" : ""}`}
              onClick={handleNameClick}
            >
              {name}
            </span>
            <span className="player-panel__wind">{wind}</span>
            {isTobi && <span className="player-panel__tobi-badge">飛び</span>}
          </div>
        )}
        <div className="player-panel__stats">
          <span className={`player-panel__score ${isTobi ? "player-panel__score--negative" : ""}`}>
            {score}
          </span>
          <span
            className={`player-panel__chips ${
              chips > 0
                ? "player-panel__chips--positive"
                : chips < 0
                  ? "player-panel__chips--negative"
                  : ""
            }`}
          >
            チップ {formatChipsSigned(chips)}
          </span>
        </div>
      </div>

      <div className="player-panel__buttons">
        {reached ? (
          <button className="btn btn--light" onClick={onRequestCancel}>リーチ取消</button>
        ) : (
          <button className="btn btn--light" onClick={onReach}>リーチ</button>
        )}
        <button className="btn btn--light" onClick={() => onWin("ron")}>ロン</button>
        <button className="btn btn--light" onClick={() => onWin("tsumo")}>ツモ</button>
      </div>
    </div>
  );
}

export default PlayerPanel;
