import { ref, computed } from 'vue';
import { db } from '../firebase';
import { ref as dbRef, set, get, onValue, update, onDisconnect } from 'firebase/database';

// 建立全域狀態 (Singleton)
const gameState = ref({
    step: 'LOBBY',
    qIndex: 0,
    timer: 10,
    totalTime: 10
});
const currentQuestions = ref([]);
const players = ref({});
const connectionStatus = ref('connecting');
// 追蹤自己的 ID
const myLocalPid = ref(localStorage.getItem('quiz_pid'));

let timerInterval = null;

export function useGame() {
    const roomRef = dbRef(db, 'game_room');

    // --- 1. 監聽 Firebase ---
    const initListener = () => {
        onValue(roomRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                if (data.gameState) gameState.value = data.gameState;

                if (data.players) {
                    players.value = data.players;
                } else {
                    players.value = {};
                }

                if (data.currentQuestions) currentQuestions.value = data.currentQuestions;
                connectionStatus.value = 'connected';
            } else {
                connectionStatus.value = 'empty';
                players.value = {};
            }
        });
    };

    const isInGame = computed(() => {
        return myLocalPid.value && players.value && players.value[myLocalPid.value];
    });

    // --- 2. HOST 功能 ---

    const hostInitGame = async (defaultQList) => {
        const snapshot = await get(roomRef);
        // 只有在完全沒資料時，才寫入預設值
        if (!snapshot.exists() || !snapshot.val().gameState) {
            await set(roomRef, {
                gameState: { step: 'LOBBY', qIndex: 0, timer: 10, totalTime: 10 },
                currentQuestions: defaultQList,
                players: null
            });
        }
    };

    // ★★★ 關鍵修改：安全重置 ★★★
    // 改用 update，只重置「狀態」和「玩家」，完全不動「題目」
    const hostResetGame = async () => {
        stopTimer();
        await update(roomRef, {
            gameState: { step: 'LOBBY', qIndex: 0, timer: 10, totalTime: 10 },
            players: null // 清空玩家
            // 注意：這裡沒寫 currentQuestions，所以題目會被保留！
        });
    };

    // ★★★ 新增：還原預設題庫 (救急用) ★★★
    const hostRestoreDefaults = async (defaultQList) => {
        await update(roomRef, {
            currentQuestions: defaultQList
        });
    };

    const hostUpdateQuestions = async (newQList) => {
        await update(roomRef, { currentQuestions: newQList });
    };

    const hostSetStep = async (step) => {
        await update(dbRef(db, 'game_room/gameState'), { step });
    };

    const hostAdjustTimer = async (seconds) => {
        await update(dbRef(db, 'game_room/gameState'), {
            timer: seconds,
            totalTime: seconds
        });
    };

    const startTimer = () => {
        if (timerInterval) clearInterval(timerInterval);
        timerInterval = setInterval(() => {
            if (gameState.value.timer > 0) {
                gameState.value.timer--;
                update(dbRef(db, 'game_room/gameState'), { timer: gameState.value.timer });
            } else {
                clearInterval(timerInterval);
                hostSetStep('RESULT');
            }
        }, 1000);
    };

    const stopTimer = () => {
        if (timerInterval) clearInterval(timerInterval);
        timerInterval = null;
    };

    const hostNextQuestion = async () => {
        const nextIdx = gameState.value.qIndex + 1;
        if (nextIdx < currentQuestions.value.length) {
            const updates = {};
            if (players.value) {
                Object.keys(players.value).forEach(pid => {
                    updates[`players/${pid}/answer`] = -1;
                    updates[`players/${pid}/lastGain`] = 0;
                });
            }

            const nextTime = currentQuestions.value[nextIdx].time || 10;
            updates['gameState/step'] = 'PREP';
            updates['gameState/qIndex'] = nextIdx;
            updates['gameState/timer'] = nextTime;
            updates['gameState/totalTime'] = nextTime;

            await update(roomRef, updates);
        } else {
            hostSetStep('FINAL');
        }
    };

    // --- 3. PLAYER 功能 ---

    const playerJoin = async (name) => {
        let pid = localStorage.getItem('quiz_pid');
        if (!pid) {
            pid = 'user_' + Math.random().toString(36).substr(2, 9);
            localStorage.setItem('quiz_pid', pid);
        }

        myLocalPid.value = pid;
        const playerRef = dbRef(db, `game_room/players/${pid}`);

        // 斷線自動移除
        onDisconnect(playerRef).remove();

        await set(playerRef, {
            name,
            score: 0,
            answer: -1,
            lastGain: 0
        });
        return pid;
    };

    const playerSubmitAnswer = async (idx) => {
        if (!myLocalPid.value) return;
        const pid = myLocalPid.value;

        const currentQ = currentQuestions.value[gameState.value.qIndex];
        if (!currentQ) return;

        const isCorrect = (idx === currentQ.ans);
        let scoreGain = 0;

        if (isCorrect) {
            const ratio = gameState.value.timer / gameState.value.totalTime;
            scoreGain = 600 + Math.round(400 * ratio);
        }

        const pRef = dbRef(db, `game_room/players/${pid}`);
        const pData = players.value[pid] || {};
        const newScore = (pData.score || 0) + scoreGain;

        await update(pRef, {
            answer: idx,
            score: newScore,
            lastGain: scoreGain
        });
    };

    return {
        gameState,
        currentQuestions,
        players,
        connectionStatus,
        myLocalPid,
        isInGame,
        initListener,
        hostInitGame,
        hostResetGame,
        hostRestoreDefaults, // ★ 記得匯出
        hostUpdateQuestions,
        hostSetStep,
        hostAdjustTimer,
        hostNextQuestion,
        startTimer,
        stopTimer,
        playerJoin,
        playerSubmitAnswer
    };
}