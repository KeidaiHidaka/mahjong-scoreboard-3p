// src/App.jsx

// ========================================
// App.jsx - メインアプリケーション（3人麻雀用）
// ========================================

import { useState, useEffect } from 'react'
import PlayerPanel from './components/PlayerPanel'
import CenterInfo from './components/CenterInfo'
import ModalWin from './components/ModalWin'
import ModalTenpai from './components/ModalTenpai'
import ModalResult from './components/ModalResult'
import ModalCancel from './components/ModalCancel'
import ModalHaipai from './components/ModalHaipai'
import ModalOthers from './components/ModalOthers'
import ModalRanking from './components/ModalRanking'
import ModalPenalty from './components/ModalPenalty'
import ModalExport from './components/ModalExport'
import ModalScoreHistory from './components/ModalScoreHistory'
import ModalUrlGenerator from './components/ModalUrlGenerator'
import ModalReset from './components/ModalReset'
import {
  PLAYER_COUNT,
  clearGameState,
  createDefaultPlayers,
  createInitialBustedBy,
  createInitialRound,
  loadGameState,
  parseUrlGameParams,
  saveGameState,
} from './utils/gameStorage'

import scoreTable from './scoreTable'

import './App.css'

const winds = ["東", "南", "西"];

// 3人麻雀（ツモ損あり：通常のツモ点数表を他家2人から徴収）
function calculateScore({ han, fu, isDealer, isTsumo }) {
  if (isTsumo) {
    // ツモ
    if (isDealer) {
      // 親ツモ（他家2人から各 child 点）
      if (han >= 5) {
        const score = scoreTable.tsumoManganPlusDealer[han];
        return {
          type: 'ツモ（親）',
          payments: [
            { from: '他家1', to: '親', points: score.child },
            { from: '他家2', to: '親', points: score.child },
          ],
          total: score.child * 2,
          child: score.child,
        };
      } else {
        const score = scoreTable.tsumoDealerScoreTable[han]?.[fu];
        if (!score) return { error: '無効な符・翻の組み合わせ（親ツモ）' };
        return {
          type: 'ツモ（親）',
          payments: [
            { from: '他家1', to: '親', points: score.child },
            { from: '他家2', to: '親', points: score.child },
          ],
          total: score.child * 2,
          child: score.child,
        };
      }
    } else {
      // 子ツモ（親から parent 点、もう1人の子から child 点）
      if (han >= 5) {
        const score = scoreTable.tsumoManganPlusChild[han];
        return {
          type: 'ツモ（子）',
          payments: [
            { from: '親', to: '子', points: score.parent },
            { from: '子', to: '子', points: score.child },
          ],
          total: score.parent + score.child,
          parent: score.parent,
          child: score.child,
        };
      } else {
        const score = scoreTable.tsumoChildScoreTable[han]?.[fu];
        if (!score) return { error: '無効な符・翻の組み合わせ（子ツモ）' };
        return {
          type: 'ツモ（子）',
          payments: [
            { from: '親', to: '子', points: score.parent },
            { from: '子', to: '子', points: score.child },
          ],
          total: score.parent + score.child,
          parent: score.parent,
          child: score.child,
        };
      }
    }
  } else {
    // ロン
    if (isDealer) {
      if (han >= 5) {
        const score = scoreTable.ronManganPlusDealer[han] || 48000;
        return {
          type: 'ロン（親）',
          payments: [{ from: '振り込み者', to: '親', points: score }],
          total: score,
        };
      } else {
        const score = scoreTable.ronDealerScoreTable[han]?.[fu];
        if (!score) return { error: '無効な符・翻の組み合わせ（親ロン）' };
        return {
          type: 'ロン（親）',
          payments: [{ from: '振り込み者', to: '親', points: score }],
          total: score,
        };
      }
    } else {
      if (han >= 5) {
        const total = scoreTable.ronManganPlusChild[han] || 32000;
        return {
          type: 'ロン（子）',
          payments: [{ from: '振り込み者', to: '子', points: total }],
          total,
          score: total,
        };
      } else {
        const score = scoreTable.ronChildScoreTable[han]?.[fu];
        if (!score) return { error: '無効な符・翻の組み合わせ（子ロン）' };
        return {
          type: 'ロン（子）',
          payments: [{ from: '振り込み者', to: '子', points: score }],
          total: score,
        };
      }
    }
  }
}

// 飛び（0点未満）の発生と飛ばした人の記録を更新する
function computeNextBustedBy(prevBustedBy, originalScores, nextPlayers, busterIndex = null) {
  const nextBustedBy = nextPlayers.map((player, idx) => {
    if (player.score >= 0) return null;
    if (originalScores[idx] >= 0) {
      return busterIndex !== null && busterIndex !== idx ? busterIndex : null;
    }
    return prevBustedBy[idx] ?? null;
  });

  const newlyBusted = nextPlayers
    .map((player, idx) => ({
      index: idx,
      name: player.name,
      score: player.score,
      busterIndex: nextBustedBy[idx],
      busterName: nextBustedBy[idx] !== null ? nextPlayers[nextBustedBy[idx]].name : null,
    }))
    .filter((item) => originalScores[item.index] >= 0 && item.score < 0);

  return { nextBustedBy, newlyBusted };
}

// 配牌開始列を計算する関数（3人麻雀：東・南・西）
const generateHaipaiStart = () => {
  const randomWind = winds[Math.floor(Math.random() * winds.length)];
  const randomColumn = Math.floor(Math.random() * 11) + 2; // 2-12の範囲
  return `${randomWind}家の右から${randomColumn}列`;
};

function resolveInitialGameState() {
  const urlParams = parseUrlGameParams(window.location.search);
  const saved = loadGameState();

  if (saved) {
    const hasDifferentUrlParams = urlParams.hasParams && saved.sourceQuery !== urlParams.search;
    return {
      players: saved.players,
      reachSticks: saved.reachSticks,
      round: saved.round,
      bustedBy: saved.bustedBy ?? createInitialBustedBy(),
      scoreHistory: saved.scoreHistory,
      sourceQuery: saved.sourceQuery,
      pendingUrlParams: hasDifferentUrlParams ? urlParams : null,
    };
  }

  return {
    players: createDefaultPlayers(urlParams.playerNames),
    reachSticks: 0,
    round: createInitialRound(urlParams.dealerIndex),
    bustedBy: createInitialBustedBy(),
    scoreHistory: [],
    sourceQuery: urlParams.hasParams ? urlParams.search : '',
    pendingUrlParams: null,
  };
}

function App() {
  const [initialState] = useState(() => resolveInitialGameState());
  const [initialMethod, setInitialMethod] = useState("ron");
  const reachSound = new Audio(import.meta.env.BASE_URL + 'sounds/reach.wav');
  const ryuukyokuAudio = new Audio(import.meta.env.BASE_URL + 'sounds/ryuukyoku.wav');
  const ronAudio = new Audio(import.meta.env.BASE_URL + 'sounds/ron.wav');
  const tsumoAudio = new Audio(import.meta.env.BASE_URL + 'sounds/tsumo.wav');

  const [players, setPlayers] = useState(initialState.players);
  const [reachSticks, setReachSticks] = useState(initialState.reachSticks);
  const [bustedBy, setBustedBy] = useState(initialState.bustedBy);
  const [cancelIndex, setCancelIndex] = useState(null);
  const [showModalWin, setShowModalWin] = useState(false);
  const [winnerIndex, setWinnerIndex] = useState(null);
  const [showModalResult, setShowModalResult] = useState(false);
  const [winResult, setWinResult] = useState(null);
  const [round, setRound] = useState(initialState.round);
  const [showModalTenpai, setShowModalTenpai] = useState(false);

  const [showModalHaipai, setShowModalHaipai] = useState(false);
  const [showModalOthers, setShowModalOthers] = useState(false);
  const [showModalRanking, setShowModalRanking] = useState(false);
  const [showModalPenalty, setShowModalPenalty] = useState(false);
  const [showModalExport, setShowModalExport] = useState(false);
  const [scoreHistory, setScoreHistory] = useState(initialState.scoreHistory);
  const [showModalScoreHistory, setShowModalScoreHistory] = useState(false);
  const [showModalUndoConfirm, setShowModalUndoConfirm] = useState(false);
  const [undoPreview, setUndoPreview] = useState(null);
  const [showModalUrlGenerate, setShowModalUrlGenerate] = useState(false);
  const [showModalReset, setShowModalReset] = useState(false);
  const [sourceQuery, setSourceQuery] = useState(initialState.sourceQuery);
  const [pendingUrlParams, setPendingUrlParams] = useState(initialState.pendingUrlParams);

  // 対局データをlocalStorageに自動保存
  useEffect(() => {
    saveGameState({
      players,
      reachSticks,
      round,
      bustedBy,
      scoreHistory,
      sourceQuery,
    });
  }, [players, reachSticks, round, bustedBy, scoreHistory, sourceQuery]);

  // handle集

  const handleResetRequest = () => {
    setShowModalOthers(false);
    setShowModalReset(true);
  };

  const handleResetConfirm = ({ keepNames }) => {
    clearGameState();
    const nextNames = keepNames ? players.map((p) => p.name) : [];
    setPlayers(createDefaultPlayers(nextNames));
    setReachSticks(0);
    setRound(createInitialRound());
    setBustedBy(createInitialBustedBy());
    setScoreHistory([]);
    setWinResult(null);
    setCancelIndex(null);
    setWinnerIndex(null);
    setUndoPreview(null);
    setShowModalReset(false);

    if (!keepNames && window.location.search) {
      try {
        window.history.replaceState(null, '', window.location.pathname);
      } catch (error) {
        console.warn('URLの更新に失敗しました:', error);
      }
      setSourceQuery('');
    } else {
      setSourceQuery(window.location.search);
    }
  };

  const handleResetCancel = () => {
    setShowModalReset(false);
  };

  const handleApplyUrlParams = () => {
    if (!pendingUrlParams) return;
    clearGameState();
    setPlayers(createDefaultPlayers(pendingUrlParams.playerNames));
    setReachSticks(0);
    setRound(createInitialRound(pendingUrlParams.dealerIndex));
    setBustedBy(createInitialBustedBy());
    setScoreHistory([]);
    setWinResult(null);
    setCancelIndex(null);
    setWinnerIndex(null);
    setUndoPreview(null);
    setSourceQuery(pendingUrlParams.search);
    setPendingUrlParams(null);
  };

  const handleKeepSavedGame = () => {
    setPendingUrlParams(null);
    if (window.location.search) {
      try {
        window.history.replaceState(null, '', window.location.pathname);
      } catch (error) {
        console.warn('URLの更新に失敗しました:', error);
      }
    }
  };

  // URL生成モーダルを開く
  const handleUrlGenerate = () => {
    setShowModalOthers(false);
    setShowModalUrlGenerate(true);
  };

  // URL生成モーダルを閉じる
  const handleUrlGenerateClose = () => {
    setShowModalUrlGenerate(false);
  };

  // 配牌開始列ボタンのハンドラー
  const handleHaipai = () => {
    setShowModalHaipai(true);
  };

  const handleHaipaiClose = () => {
    setShowModalHaipai(false);
  };

  // その他ボタンのハンドラー
  const handleOthers = () => {
    setShowModalOthers(true);
  };

  const handleOthersClose = () => {
    setShowModalOthers(false);
  };

  // 1つ戻るボタンが押された時
  const handleUndoRequest = () => {
    if (scoreHistory.length === 0) {
      alert('戻る履歴がありません');
      return;
    }

    const lastHistory = scoreHistory[scoreHistory.length - 1];

    const currentReachPlayers = players
      .map((player, index) => ({ ...player, index }))
      .filter((player) => player.reached);

    const enhancedPreview = {
      ...lastHistory,
      currentReachPlayers: currentReachPlayers.map((p) => p.name),
      currentReachCount: currentReachPlayers.length,
    };

    setUndoPreview(enhancedPreview);
    setShowModalUndoConfirm(true);
  };

  // 戻ることを確認した時
  const handleUndoConfirm = () => {
    if (scoreHistory.length === 0) return;

    const lastHistory = scoreHistory[scoreHistory.length - 1];
    const updatedPlayers = players.map((p) => ({ ...p, chips: p.chips ?? 0 }));

    if (
      !lastHistory ||
      !lastHistory.reachStates ||
      !Array.isArray(lastHistory.reachStates) ||
      !lastHistory.scoreChanges ||
      !Array.isArray(lastHistory.scoreChanges)
    ) {
      alert('履歴データが不完全で復元できません');
      setShowModalUndoConfirm(false);
      setUndoPreview(null);
      return;
    }

    const currentReachPlayers = players
      .map((player, index) => ({ ...player, index }))
      .filter((player) => player.reached);

    // 点数変動を逆算して復元
    lastHistory.scoreChanges.forEach((change, index) => {
      if (change && typeof change.change === 'number' && index < updatedPlayers.length) {
        updatedPlayers[index].score -= change.change;
      }
    });

    // チップ変動を逆算して復元
    if (Array.isArray(lastHistory.chipChanges)) {
      lastHistory.chipChanges.forEach((change, index) => {
        if (change && typeof change.change === 'number' && index < updatedPlayers.length) {
          updatedPlayers[index].chips -= change.change;
        }
      });
    }

    // 現在リーチしている全ての人を解除し1000点を戻す
    currentReachPlayers.forEach(({ index }) => {
      updatedPlayers[index].score += 1000;
      updatedPlayers[index].reached = false;
    });

    // 履歴時点でリーチしていた人を復元
    lastHistory.reachStates.forEach((wasReached, index) => {
      if (wasReached && index < updatedPlayers.length) {
        updatedPlayers[index].reached = true;
      }
    });

    setReachSticks(lastHistory.currentReachSticks || 0);

    if (lastHistory.roundInfo) {
      setRound({
        ...lastHistory.roundInfo,
        honba: lastHistory.roundInfo.honba ?? 0,
      });
    }

    setBustedBy(
      Array.isArray(lastHistory.bustedBy) && lastHistory.bustedBy.length === PLAYER_COUNT
        ? lastHistory.bustedBy
        : createInitialBustedBy()
    );

    setScoreHistory((prev) => prev.slice(0, -1));
    setPlayers(updatedPlayers);
    setShowModalUndoConfirm(false);
    setShowModalOthers(false);
    setUndoPreview(null);
  };

  const handleUndoCancel = () => {
    setShowModalUndoConfirm(false);
    setUndoPreview(null);
  };

  // 順位モーダルのハンドラー
  const handleRanking = () => {
    setShowModalOthers(false);
    setShowModalRanking(true);
  };

  const handleRankingClose = () => {
    setShowModalRanking(false);
  };

  // 罰符モーダルのハンドラー
  const handlePenalty = () => {
    setShowModalOthers(false);
    setShowModalPenalty(true);
  };

  const handlePenaltyConfirm = (chonboPlayerIndex) => {
    const originalScores = players.map((p) => p.score);
    const originalBustedBy = [...bustedBy];
    const updatedPlayers = players.map((p) => ({ ...p, chips: p.chips ?? 0 }));
    const chonboPlayer = updatedPlayers[chonboPlayerIndex];
    const isChonboDealer = chonboPlayerIndex === round.dealerIndex;

    let details = [];
    let totalPenalty = 0;

    if (isChonboDealer) {
      // 親のチョンボ：他家2人に4000点ずつ支払い
      updatedPlayers.forEach((player, index) => {
        if (index !== chonboPlayerIndex) {
          player.score += 4000;
          chonboPlayer.score -= 4000;
          totalPenalty += 4000;
          details.push({
            from: chonboPlayer.name,
            to: player.name,
            points: 4000,
          });
        }
      });
    } else {
      // 子のチョンボ：親に4000点、もう1人の子に2000点支払い
      updatedPlayers.forEach((player, index) => {
        if (index !== chonboPlayerIndex) {
          const penalty = index === round.dealerIndex ? 4000 : 2000;
          player.score += penalty;
          chonboPlayer.score -= penalty;
          totalPenalty += penalty;
          details.push({
            from: chonboPlayer.name,
            to: player.name,
            points: penalty,
          });
        }
      });
    }

    const { nextBustedBy, newlyBusted } = computeNextBustedBy(
      originalBustedBy,
      originalScores,
      updatedPlayers,
      null
    );

    const scoreChanges = updatedPlayers.map((player, index) => ({
      name: player.name,
      change: player.score - originalScores[index],
    }));

    setPlayers(updatedPlayers);
    setBustedBy(nextBustedBy);
    setShowModalPenalty(false);

    addToHistory(
      `チョンボ（${chonboPlayer.name}）`,
      details,
      0,
      scoreChanges,
      players[round.dealerIndex].name,
      originalBustedBy,
      newlyBusted
    );

    setWinResult({
      winner: "チョンボ",
      method: "penalty",
      han: 0,
      fu: 0,
      details,
      reachBonus: 0,
      totalGain: totalPenalty,
      dealerIndex: round.dealerIndex,
      chonboPlayer: chonboPlayer.name,
      tobiEvents: newlyBusted,
    });

    setShowModalResult(true);
  };

  const handlePenaltyCancel = () => {
    setShowModalPenalty(false);
  };

  // エクスポートモーダルのハンドラー
  const handleExport = () => {
    setShowModalOthers(false);
    setShowModalExport(true);
  };

  const handleExportClose = () => {
    setShowModalExport(false);
  };

  const handleCsvExport = (csvContent, filename) => {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
    setShowModalExport(false);
  };

  // 自風を計算する関数（3人麻雀：親が東、反時計回りに南・西）
  const getPlayerWind = (playerIndex) => {
    const windIndex = (playerIndex - round.dealerIndex + PLAYER_COUNT) % PLAYER_COUNT;
    return winds[windIndex];
  };

  const handleNameChange = (index, newName) => {
    const updated = players.map((p, i) => (i === index ? { ...p, name: newName } : p));
    setPlayers(updated);
  };

  const advanceRound = (winnerIdx = null, tenpaiIdxList = []) => {
    setRound((prev) => {
      const dealerIndex = prev.dealerIndex;
      const currentHonba = prev.honba ?? 0;
      let nextDealerIndex = dealerIndex;
      let nextNumber = prev.number;
      let nextWind = prev.wind;
      let nextHonba = currentHonba;

      if (winnerIdx !== null) {
        const dealerWon = winnerIdx === dealerIndex;
        if (dealerWon) {
          // 親和了 → 連荘・本場+1
          nextHonba = currentHonba + 1;
        } else {
          // 子和了 → 親交代・本場リセット
          nextDealerIndex = (dealerIndex + 1) % PLAYER_COUNT;
          nextNumber++;
          nextHonba = 0;
        }
      } else {
        // 流局 → 親テンパイなら連荘、親ノーテンなら親流れ。どちらも本場+1
        if (!tenpaiIdxList.includes(dealerIndex)) {
          nextDealerIndex = (dealerIndex + 1) % PLAYER_COUNT;
          nextNumber++;
        }
        nextHonba = currentHonba + 1;
      }

      if (nextNumber > PLAYER_COUNT) {
        const nextWindIndex = winds.indexOf(prev.wind) + 1;
        if (nextWindIndex < winds.length) {
          nextWind = winds[nextWindIndex];
          nextNumber = 1;
        } else {
          nextWind = "終了";
          nextNumber = 0;
        }
      }

      return {
        dealerIndex: nextDealerIndex,
        wind: nextWind,
        number: nextNumber,
        honba: nextHonba,
      };
    });
  };

  const handleDraw = () => {
    ryuukyokuAudio.play();
    setShowModalOthers(false);
    setShowModalTenpai(true);
  };

  // 流局処理（3人麻雀：ノーテン罰符 場に2,000点）
  const handleTenpaiConfirm = (indexes) => {
    setShowModalTenpai(false);

    const originalScores = players.map((p) => p.score);
    const originalBustedBy = [...bustedBy];
    const updated = players.map((p) => ({ ...p, chips: p.chips ?? 0 }));
    const tenpai = indexes;
    const noten = players.map((_, i) => i).filter((i) => !tenpai.includes(i));

    let details = [];
    let totalPenalty = 0;

    if (tenpai.length > 0 && noten.length > 0) {
      totalPenalty = 2000;
      const eachPenalty = Math.floor(totalPenalty / noten.length);
      const eachReward = Math.floor(totalPenalty / tenpai.length);

      noten.forEach((i) => (updated[i].score -= eachPenalty));
      tenpai.forEach((i) => (updated[i].score += eachReward));

      details = tenpai.map((i) => ({
        from: "ノーテン",
        to: players[i].name,
        points: eachReward,
      }));
    }

    const { nextBustedBy, newlyBusted } = computeNextBustedBy(
      originalBustedBy,
      originalScores,
      updated,
      null
    );

    const scoreChanges = updated.map((player, index) => ({
      name: player.name,
      change: player.score - originalScores[index],
    }));

    const resetPlayers = updated.map((p) => ({ ...p, reached: false }));
    setPlayers(resetPlayers);
    setBustedBy(nextBustedBy);

    const tenpaiNames = tenpai.map((i) => players[i].name).join(', ');
    const historyType =
      tenpai.length === 0
        ? "流局（全員ノーテン）"
        : tenpai.length === PLAYER_COUNT
          ? "流局（全員テンパイ）"
          : `流局（テンパイ: ${tenpaiNames}）`;
    addToHistory(
      historyType,
      details,
      0,
      scoreChanges,
      players[round.dealerIndex].name,
      originalBustedBy,
      newlyBusted
    );

    setWinResult({
      winner: "流局",
      method: "ryukyoku",
      han: 0,
      fu: 0,
      details,
      reachBonus: 0,
      totalGain: totalPenalty,
      dealerIndex: round.dealerIndex,
      tobiEvents: newlyBusted,
    });

    setShowModalResult(true);
    advanceRound(null, indexes);
  };

  const handleTenpaiCancel = () => {
    setShowModalTenpai(false);
  };

  const handleWin = (index, method) => {
    if (method === "tsumo") {
      tsumoAudio.play();
    } else {
      ronAudio.play();
    }
    setInitialMethod(method);
    setWinnerIndex(index);
    setShowModalWin(true);
  };

  // 和了処理（3人麻雀：ツモ損あり・1本場1,000点（ツモ各500点）・チップ他家2人から徴収・割れ目和了点2倍）
  const handleWinSubmit = ({
    han,
    fu,
    method,
    loserIndex,
    waremeIndex = null,
    ippatsu = false,
    redDora = 0,
    uraDora = 0,
  }) => {
    const originalScores = players.map((p) => p.score);
    const originalChips = players.map((p) => p.chips ?? 0);
    const originalBustedBy = [...bustedBy];
    const currentHonba = round.honba ?? 0;
    const originalRound = { ...round, honba: currentHonba };
    const originalReachStates = players.map((p) => p.reached);
    const originalReachSticks = reachSticks;

    const updatedPlayers = players.map((p) => ({ ...p, chips: p.chips ?? 0 }));
    const winner = updatedPlayers[winnerIndex];
    const winnerIsDealer = winnerIndex === round.dealerIndex;

    const result = calculateScore({
      han,
      fu,
      isDealer: winnerIsDealer,
      isTsumo: method === "tsumo",
    });

    if (result.error) {
      alert(result.error);
      return;
    }

    let details = [];
    let gain = 0;
    let reachBonus = 0;
    const honbaBonus = currentHonba * 1000;
    const tsumoHonbaEach = currentHonba * 500;
    const chipUnit = (ippatsu ? 1 : 0) + redDora + uraDora;

    const validWaremeIndex =
      typeof waremeIndex === "number" &&
      waremeIndex >= 0 &&
      waremeIndex < updatedPlayers.length
        ? waremeIndex
        : null;

    if (method === "tsumo") {
      // ツモの場合（和了点のみ割れ目2倍。本場は他家2人それぞれ+500点×本場、チップは他家2人から各chipUnit枚）
      if (winnerIsDealer) {
        // 親ツモ
        updatedPlayers.forEach((player, index) => {
          if (index !== winnerIndex) {
            const isWaremeDoubled =
              validWaremeIndex !== null &&
              (validWaremeIndex === winnerIndex || validWaremeIndex === index);
            const basePay = isWaremeDoubled ? result.child * 2 : result.child;
            const payment = basePay + tsumoHonbaEach;
            player.score -= payment;
            if (chipUnit > 0) player.chips -= chipUnit;
            gain += payment;
            details.push({
              from: player.name,
              to: winner.name,
              points: payment,
              isWaremeDoubled,
            });
          }
        });
      } else {
        // 子ツモ
        updatedPlayers.forEach((player, index) => {
          if (index !== winnerIndex) {
            const rawBase = index === round.dealerIndex ? result.parent : result.child;
            const isWaremeDoubled =
              validWaremeIndex !== null &&
              (validWaremeIndex === winnerIndex || validWaremeIndex === index);
            const basePay = isWaremeDoubled ? rawBase * 2 : rawBase;
            const payment = basePay + tsumoHonbaEach;
            player.score -= payment;
            if (chipUnit > 0) player.chips -= chipUnit;
            gain += payment;
            details.push({
              from: player.name,
              to: winner.name,
              points: payment,
              isWaremeDoubled,
            });
          }
        });
      }
      if (chipUnit > 0) {
        winner.chips += chipUnit * 2;
      }
    } else {
      // ロンの場合（和了点のみ割れ目2倍。本場は放銃者から+1000点×本場、チップは放銃者からchipUnit枚）
      const loser = updatedPlayers[loserIndex];
      const isWaremeDoubled =
        validWaremeIndex !== null &&
        (validWaremeIndex === winnerIndex || validWaremeIndex === loserIndex);
      const basePay = isWaremeDoubled ? result.total * 2 : result.total;
      const payment = basePay + honbaBonus;
      loser.score -= payment;
      if (chipUnit > 0) {
        loser.chips -= chipUnit;
        winner.chips += chipUnit;
      }
      gain = payment;
      details.push({
        from: loser.name,
        to: winner.name,
        points: payment,
        isWaremeDoubled,
      });
    }

    const waremeInfo =
      validWaremeIndex !== null
        ? {
            playerIndex: validWaremeIndex,
            playerName: updatedPlayers[validWaremeIndex].name,
            applied: details.some((d) => d.isWaremeDoubled),
            isWinner: validWaremeIndex === winnerIndex,
          }
        : null;

    // リーチボーナスの計算
    if (reachSticks > 0) {
      reachBonus = reachSticks * 1000;
      gain += reachBonus;
    }

    // 勝者に得点を加算
    winner.score += gain;

    // 飛び判定（0点未満になったプレイヤーの飛ばし元を和了者として記録）
    const { nextBustedBy, newlyBusted } = computeNextBustedBy(
      originalBustedBy,
      originalScores,
      updatedPlayers,
      winnerIndex
    );

    const scoreChanges = updatedPlayers.map((player, index) => ({
      name: player.name,
      change: player.score - originalScores[index],
    }));
    const chipChanges = updatedPlayers.map((player, index) => ({
      name: player.name,
      change: player.chips - originalChips[index],
    }));
    const chipInfo = {
      ippatsu,
      redDora,
      uraDora,
      unit: chipUnit,
      totalGain: method === "tsumo" ? chipUnit * 2 : chipUnit,
    };

    const resetPlayers = updatedPlayers.map((p) => ({ ...p, reached: false }));
    setPlayers(resetPlayers);
    setBustedBy(nextBustedBy);
    setReachSticks(0);
    setShowModalWin(false);

    const historyType = `${winner.name} ${method === "tsumo" ? "ツモ" : "ロン"} ${han}翻${fu}符${waremeInfo?.applied ? "（割れ目）" : ""}`;
    const historyItem = {
      wind: originalRound.wind,
      number: originalRound.number,
      honba: currentHonba,
      type: historyType,
      details,
      reachBonus,
      honbaBonus,
      scoreChanges,
      chipChanges,
      chipInfo,
      waremeInfo,
      tobiEvents: newlyBusted,
      bustedBy: originalBustedBy,
      dealerName: players[originalRound.dealerIndex].name,
      timestamp: new Date().toLocaleTimeString('ja-JP', {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
      }),
      roundInfo: originalRound,
      reachStates: originalReachStates,
      currentReachSticks: originalReachSticks,
    };
    setScoreHistory((prev) => [...prev, historyItem]);

    setWinResult({
      winner: winner.name,
      han,
      fu,
      method,
      details,
      reachBonus,
      honba: currentHonba,
      honbaBonus,
      chipInfo,
      waremeInfo,
      tobiEvents: newlyBusted,
      totalGain: gain,
      dealerIndex: round.dealerIndex,
      label: result.type || null,
    });

    setShowModalResult(true);
    advanceRound(winnerIndex, []);
  };

  const handleWinCancel = () => {
    setShowModalWin(false);
  };

  const handleReach = (index) => {
    if (players[index].reached || players[index].score < 1000) return;
    reachSound.play();
    const updated = players.map((p, i) =>
      i === index ? { ...p, score: p.score - 1000, reached: true } : p
    );
    setPlayers(updated);
    setReachSticks(reachSticks + 1);
  };

  const handleRequestCancel = (index) => {
    setCancelIndex(index);
  };

  const handleConfirmCancel = () => {
    const index = cancelIndex;
    if (players[index]?.reached) {
      const updated = players.map((p, i) =>
        i === index ? { ...p, score: p.score + 1000, reached: false } : p
      );
      setPlayers(updated);
      setReachSticks((r) => Math.max(0, r - 1));
    }
    setCancelIndex(null);
  };

  const handleModalCancel = () => {
    setCancelIndex(null);
  };

  const addToHistory = (
    type,
    details,
    reachBonus = 0,
    scoreChanges = [],
    dealerName = "",
    prevBustedBy = bustedBy,
    tobiEvents = []
  ) => {
    const timestamp = new Date().toLocaleTimeString('ja-JP', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
    });

    const currentHonba = round.honba ?? 0;
    const historyItem = {
      wind: round.wind,
      number: round.number,
      honba: currentHonba,
      type,
      details,
      reachBonus,
      honbaBonus: 0,
      scoreChanges,
      tobiEvents,
      bustedBy: [...prevBustedBy],
      dealerName,
      timestamp,
      roundInfo: {
        wind: round.wind,
        number: round.number,
        dealerIndex: round.dealerIndex,
        honba: currentHonba,
      },
      reachStates: players.map((p) => p.reached),
      currentReachSticks: reachSticks,
    };

    setScoreHistory((prev) => [...prev, historyItem]);
  };

  const handleScoreHistory = () => {
    setShowModalOthers(false);
    setShowModalScoreHistory(true);
  };

  const handleScoreHistoryClose = () => {
    setShowModalScoreHistory(false);
  };

  const handleScoreHistoryCsvExport = (csvContent, filename) => {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
    setShowModalScoreHistory(false);
  };

  return (
    <div className="mahjong-app mahjong-app--3p">
      {/* 左側プレイヤー（上家：左向き） */}
      <PlayerPanel
        {...players[2]}
        className="player-panel player-panel--left"
        onReach={() => handleReach(2)}
        onRequestCancel={() => handleRequestCancel(2)}
        onWin={(method) => handleWin(2, method)}
        isDealer={round.dealerIndex === 2}
        onNameChange={(newName) => handleNameChange(2, newName)}
        wind={getPlayerWind(2)}
      />

      {/* センター情報 */}
      <CenterInfo
        round={round}
        reachSticks={reachSticks}
        onHaipai={handleHaipai}
        onOthers={handleOthers}
        className="center-info"
      />

      {/* 右側プレイヤー（下家：右向き） */}
      <PlayerPanel
        {...players[1]}
        className="player-panel player-panel--right"
        onReach={() => handleReach(1)}
        onRequestCancel={() => handleRequestCancel(1)}
        onWin={(method) => handleWin(1, method)}
        isDealer={round.dealerIndex === 1}
        onNameChange={(newName) => handleNameChange(1, newName)}
        wind={getPlayerWind(1)}
      />

      {/* 下側プレイヤー（通常） */}
      <div className="mahjong-app__bottom-half">
        <PlayerPanel
          {...players[0]}
          className="player-panel player-panel--bottom"
          onReach={() => handleReach(0)}
          onRequestCancel={() => handleRequestCancel(0)}
          onWin={(method) => handleWin(0, method)}
          isDealer={round.dealerIndex === 0}
          onNameChange={(newName) => handleNameChange(0, newName)}
          wind={getPlayerWind(0)}
        />
      </div>

      {/* モーダル類 */}
      <ModalCancel
        visible={cancelIndex !== null}
        onConfirm={handleConfirmCancel}
        onCancel={handleModalCancel}
      />

      <ModalWin
        visible={showModalWin}
        winnerIndex={winnerIndex}
        players={players}
        onSubmit={handleWinSubmit}
        onCancel={handleWinCancel}
        initialMethod={initialMethod}
      />

      <ModalResult
        visible={showModalResult}
        result={winResult}
        players={players.map((p, i) => ({
          ...p,
          isDealer: i === winResult?.dealerIndex,
        }))}
        onClose={() => setShowModalResult(false)}
      />

      <ModalTenpai
        visible={showModalTenpai}
        players={players}
        onConfirm={handleTenpaiConfirm}
        onCancel={handleTenpaiCancel}
      />

      <ModalHaipai
        visible={showModalHaipai}
        onClose={handleHaipaiClose}
        generateStart={generateHaipaiStart}
      />

      <ModalOthers
        visible={showModalOthers}
        onClose={handleOthersClose}
        onRanking={handleRanking}
        onPenalty={handlePenalty}
        onExport={handleExport}
        onScoreHistory={handleScoreHistory}
        onConfirm={handleTenpaiConfirm}
        onCancel={handleTenpaiCancel}
        onDraw={handleDraw}
        onUndo={handleUndoRequest}
        onUrlGenerate={handleUrlGenerate}
        onReset={handleResetRequest}
      />

      <ModalRanking
        visible={showModalRanking}
        players={players}
        bustedBy={bustedBy}
        onClose={handleRankingClose}
      />

      <ModalPenalty
        visible={showModalPenalty}
        players={players}
        round={round}
        onConfirm={handlePenaltyConfirm}
        onCancel={handlePenaltyCancel}
      />

      <ModalExport
        visible={showModalExport}
        players={players}
        bustedBy={bustedBy}
        round={round}
        onClose={handleExportClose}
        onExport={handleCsvExport}
      />

      <ModalScoreHistory
        visible={showModalScoreHistory}
        history={scoreHistory}
        onClose={handleScoreHistoryClose}
        onCsvExport={handleScoreHistoryCsvExport}
      />

      <ModalUrlGenerator
        visible={showModalUrlGenerate}
        players={players}
        onClose={handleUrlGenerateClose}
      />

      <ModalReset
        visible={showModalReset}
        onConfirm={handleResetConfirm}
        onCancel={handleResetCancel}
      />

      {pendingUrlParams && (
        <div className="modal-backdrop">
          <div className="modal modal--medium modal-url-conflict">
            <div className="modal__header">
              <h2 className="modal__title">保存データがあります</h2>
            </div>
            <div className="modal__content">
              <p className="modal-url-conflict__description">
                前回の対局データが保存されています。URLに指定されたプレイヤーで新しく対局を始めますか？
              </p>
              <ul className="modal-url-conflict__list">
                {pendingUrlParams.playerNames.map((name, index) => (
                  <li key={index}>プレイヤー{index + 1}: {name}</li>
                ))}
              </ul>
            </div>
            <div className="modal__actions">
              <button className="btn btn--danger" onClick={handleApplyUrlParams}>
                URLの設定で新規対局
              </button>
              <button className="btn btn--primary" onClick={handleKeepSavedGame}>
                前回の対局を続ける
              </button>
            </div>
          </div>
        </div>
      )}

      {showModalUndoConfirm && (
        <div className="modal-backdrop">
          <div className="modal modal--medium">
            <div className="modal__header">
              <h2 className="modal__title">1つ戻る確認</h2>
            </div>
            <div className="modal__content">
              <p>本当に1つ戻しますか？</p>
              {undoPreview && (
                <div className="undo-preview">
                  <h3>削除される履歴:</h3>
                  <div className="undo-preview__item">
                    <div className="undo-preview__header">
                      <span className="undo-preview__round">
                        {undoPreview.wind}{undoPreview.number}局{undoPreview.honba > 0 ? ` ${undoPreview.honba}本場` : ''}
                      </span>
                      <span className="undo-preview__time">{undoPreview.timestamp}</span>
                    </div>
                    <div className="undo-preview__type">{undoPreview.type}</div>
                    <div className="undo-preview__changes">
                      {undoPreview.scoreChanges.map((change, index) => {
                        const changeClass =
                          change.change > 0
                            ? 'undo-preview__change--positive'
                            : change.change < 0
                              ? 'undo-preview__change--negative'
                              : 'undo-preview__change--neutral';
                        return (
                          <div key={index} className={`undo-preview__change ${changeClass}`}>
                            {change.name}: {change.change > 0 ? '+' : ''}{change.change}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="modal__actions">
              <button className="btn btn--danger" onClick={handleUndoConfirm}>
                はい
              </button>
              <button className="btn btn--secondary" onClick={handleUndoCancel}>
                いいえ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
