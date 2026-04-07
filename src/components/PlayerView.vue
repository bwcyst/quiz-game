<template>
  <div class="h-screen w-full bg-slate-900 text-white flex flex-col overflow-hidden">
    
    <div v-if="isInGame" class="flex justify-between items-center p-4 bg-slate-800 border-b border-slate-700 shrink-0">
      <div class="font-bold text-lg truncate max-w-[150px]">{{ myName }}</div>
      <div class="bg-indigo-600 px-3 py-1 rounded-full text-sm font-mono">Score: {{ myScore }}</div>
    </div>

    <div v-if="!isInGame" class="flex-1 flex flex-col items-center justify-center p-6 space-y-6 bg-indigo-900">
      <h1 class="text-4xl font-bold text-yellow-400 mb-8">準備挑戰</h1>
      <input 
        v-model="inputName" 
        @keyup.enter="join"
        placeholder="輸入你的暱稱" 
        class="w-full max-w-xs p-4 text-center text-xl text-indigo-900 rounded-xl focus:outline-none focus:ring-4 focus:ring-yellow-400 shadow-lg"
      >
      <button @click="join" :disabled="!inputName" 
              class="w-full max-w-xs py-4 bg-green-500 hover:bg-green-400 text-white text-2xl font-bold rounded-xl shadow-xl transition transform active:scale-95 disabled:opacity-50">
        加入遊戲
      </button>
    </div>

    <div v-else-if="['LOBBY', 'PREP', 'SCOREBOARD', 'FINAL'].includes(gameState.step)" 
         class="flex-1 flex flex-col items-center justify-center p-6 text-center animate-pulse">
      
      <div v-if="gameState.step === 'FINAL'" class="text-yellow-400">
        <div class="text-6xl mb-4">🏆</div>
        <h2 class="text-3xl font-bold">遊戲結束</h2>
        <p class="mt-4 text-xl">最終得分: {{ myScore }}</p>
      </div>

      <div v-else>
        <div class="text-6xl mb-6">⏳</div>
        <h2 class="text-2xl font-bold text-slate-300">
          {{ gameState.step === 'PREP' ? '準備下一題...' : '等待主持人...' }}
        </h2>
        <p class="mt-4 text-slate-500">請緊盯大螢幕</p>
      </div>
    </div>

    <div v-else-if="gameState.step === 'ACTIVE'" class="flex-1 flex flex-col p-4 pb-8 min-h-0">
      
      <div class="mb-4 bg-slate-800 p-4 rounded-xl shadow-lg border border-slate-700 shrink-0">
        <h3 class="text-xl md:text-2xl font-bold text-white text-center leading-snug">
           {{ currentQ.q }}
        </h3>
      </div>

      <div class="flex-1 grid grid-cols-2 gap-3 min-h-0">
        <button v-for="(color, idx) in colors" :key="idx"
                @click="submit(idx)"
                :disabled="hasAnswered"
                class="h-full w-full rounded-2xl shadow-lg flex flex-col items-center justify-center p-2 transition-all duration-200 active:scale-95 border-b-8 border-black/20 overflow-hidden"
                :class="[
                  color.bg, 
                  hasAnswered ? 'opacity-20 grayscale cursor-not-allowed' : 'opacity-100'
                ]">
          <span class="text-3xl text-white/70 mb-2 drop-shadow-md">{{ shapes[idx] }}</span>
          
          <span class="text-lg md:text-xl font-bold text-white leading-tight text-center break-words w-full px-1">
             {{ currentQ.options ? currentQ.options[idx] : '' }}
          </span>
        </button>
      </div>

      <div v-if="hasAnswered" class="absolute inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm pointer-events-none">
        <div class="text-center">
          <div class="text-5xl mb-2">🚀</div>
          <div class="text-2xl font-bold text-white">答案已送出</div>
          <div class="text-sm text-gray-300 mt-2">祈禱吧...</div>
        </div>
      </div>
    </div>

    <div v-else-if="gameState.step === 'RESULT'" 
         class="flex-1 flex flex-col items-center justify-center p-6 transition-colors duration-500"
         :class="isCorrect ? 'bg-green-600' : 'bg-red-600'">
      
      <div class="text-8xl mb-6 animate-bounce">{{ isCorrect ? '😎' : '😱' }}</div>
      <h2 class="text-4xl font-black text-white mb-2">{{ isCorrect ? '答對了!' : '答錯了...' }}</h2>
      
      <div v-if="!isCorrect && currentQ.options" class="mt-2 text-white/80 text-sm">
        正確答案是: {{ currentQ.options[currentQ.ans] }}
      </div>

      <div v-if="isCorrect" class="text-2xl text-white/90 font-mono mt-4">
        + {{ lastGain }} 分
      </div>
      <div class="mt-8 px-6 py-2 bg-black/20 rounded-full text-white">
        目前總分: {{ myScore }}
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useGame } from '../composables/useGame';

const { 
  gameState, players, playerJoin, playerSubmitAnswer, 
  initListener, myLocalPid, isInGame,
  currentQuestions // ★ 1. 記得取出題目資料
} = useGame();

const inputName = ref('');
const shapes = ['▲', '■', '●', '◆'];
const colors = [
  { bg: 'bg-red-500' }, { bg: 'bg-blue-500' }, 
  { bg: 'bg-yellow-500' }, { bg: 'bg-green-500' }
];

onMounted(() => {
  initListener();
  const savedName = localStorage.getItem('quiz_name');
  if (savedName) inputName.value = savedName;
});

const myData = computed(() => {
  if (myLocalPid.value && players.value) {
    return players.value[myLocalPid.value] || {};
  }
  return {};
});

// ★ 2. 計算當前題目物件，方便模板使用
const currentQ = computed(() => {
  // 確保題目陣列存在且 index 合法
  if (currentQuestions.value && currentQuestions.value[gameState.value.qIndex]) {
    return currentQuestions.value[gameState.value.qIndex];
  }
  return { q: '載入中...', options: ['', '', '', ''], ans: 0 };
});

const myName = computed(() => myData.value.name || inputName.value);
const myScore = computed(() => Math.round(myData.value.score || 0));
const lastGain = computed(() => Math.round(myData.value.lastGain || 0));
const hasAnswered = computed(() => myData.value.answer !== undefined && myData.value.answer !== -1);
const isCorrect = computed(() => lastGain.value > 0);

const join = async () => {
  if (!inputName.value) return;
  await playerJoin(inputName.value);
  localStorage.setItem('quiz_name', inputName.value);
};

const submit = (idx) => {
  if (hasAnswered.value || !isInGame.value) return;
  if (navigator.vibrate) navigator.vibrate(50);
  playerSubmitAnswer(idx);
};
</script>