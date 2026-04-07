<template>
  <div class="min-h-screen bg-indigo-900 text-white font-sans flex flex-col items-center p-6">
    
    <div class="w-full max-w-6xl flex justify-between items-center mb-6 bg-indigo-800 p-4 rounded-xl shadow-lg border border-indigo-700">
      <h1 class="text-2xl font-bold text-yellow-400">🏆 Quiz Master</h1>
      <div class="text-xl">
        玩家數: <span class="text-yellow-300 font-mono text-2xl">{{ players ? Object.keys(players).length : 0 }}</span>
      </div>
      <div v-if="gameState.step === 'ACTIVE'" class="text-4xl font-mono font-bold text-white bg-red-600 px-6 py-1 rounded-full animate-pulse shadow-lg">
        {{ gameState.timer }}s
      </div>
    </div>

    <div v-if="gameState.step === 'LOBBY'" class="flex-1 w-full max-w-6xl flex flex-col items-center justify-center space-y-8 animate-fade-in">
      <div class="bg-white p-4 rounded-xl shadow-2xl">
        <canvas id="qr-canvas"></canvas>
      </div>
      <div class="text-center">
        <p class="text-xl text-indigo-200 mb-2">加入網址</p>
        <h2 class="text-4xl font-bold text-yellow-400 tracking-wider">{{ hostUrl }}</h2>
      </div>
      
      <div class="w-full bg-indigo-800/50 rounded-xl p-6 min-h-[150px] border border-indigo-600">
        <h3 class="text-lg text-indigo-300 mb-4">已加入勇者：</h3>
        <div class="flex flex-wrap gap-3">
          <span v-for="p in players" :key="p.name" class="px-4 py-2 bg-indigo-600 text-white rounded-full text-lg shadow-md animate-bounce">
            {{ p.name }}
          </span>
        </div>
      </div>

      <div class="flex flex-col items-center gap-4">
        <div class="flex gap-4">
          <button @click="startGame" class="px-12 py-4 bg-yellow-400 text-indigo-900 text-2xl font-bold rounded-full hover:bg-yellow-300 hover:scale-105 transition shadow-lg shadow-yellow-400/20">
            開始遊戲
          </button>
          <button @click="showEdit = true" class="px-6 py-4 bg-indigo-700 text-white rounded-full hover:bg-indigo-600 transition flex items-center gap-2">
            ✏️ 編輯題目
          </button>
          <button @click="resetGame" class="px-6 py-4 bg-red-800 text-white rounded-full hover:bg-red-700 transition flex items-center gap-2">
            🔄 重置
          </button>
        </div>
        
        <button @click="restoreDefaults" class="text-sm text-indigo-400 underline hover:text-white opacity-60 hover:opacity-100 transition">
          [危險] 還原為預設題庫
        </button>
      </div>

      <QuestionEditor 
        v-if="showEdit" 
        :initial-data="currentQuestions" 
        @save="handleSaveQuestions" 
        @cancel="showEdit = false" 
      />
    </div>

    <div v-if="gameState.step === 'PREP'" class="flex-1 flex flex-col items-center justify-center space-y-8">
      <h2 class="text-3xl text-indigo-300">準備進入第 <span class="text-white text-5xl font-bold">{{ gameState.qIndex + 1 }}</span> 題</h2>
      
      <div class="flex items-center space-x-6 bg-indigo-800 p-6 rounded-2xl shadow-xl">
        <button @click="adjustTime(-1)" class="w-16 h-16 rounded-full bg-indigo-600 text-3xl font-bold hover:bg-indigo-500">-</button>
        <div class="text-center">
          <div class="text-sm text-indigo-300">倒數秒數</div>
          <div class="text-6xl font-mono text-yellow-400 w-32">{{ gameState.timer }}</div>
        </div>
        <button @click="adjustTime(1)" class="w-16 h-16 rounded-full bg-indigo-600 text-3xl font-bold hover:bg-indigo-500">+</button>
      </div>

      <button @click="goActive" class="px-10 py-5 bg-green-500 text-white text-3xl font-bold rounded-full shadow-lg hover:bg-green-400 hover:scale-110 transition mt-8">
        顯示題目!
      </button>
    </div>

    <div v-if="gameState.step === 'ACTIVE'" class="flex-1 w-full flex flex-col items-center justify-center relative">
      <div class="absolute top-0 left-0 h-2 bg-yellow-400 transition-all duration-1000 ease-linear" :style="{ width: (gameState.timer / gameState.totalTime * 100) + '%' }"></div>
      
      <h2 class="text-5xl md:text-6xl font-black text-center mb-12 leading-tight px-4 drop-shadow-lg">
        {{ currentQ.q }}
      </h2>
      
      <div class="grid grid-cols-2 gap-6 w-full max-w-5xl h-[400px]">
        <div v-for="(opt, idx) in currentQ.options" :key="idx"
             class="flex items-center justify-center text-3xl font-bold rounded-2xl border-4 shadow-xl p-4 text-center transform transition-all"
             :class="colorClasses[idx]">
             <span class="mr-4 text-4xl opacity-80">{{ shapes[idx] }}</span>
             {{ opt }}
        </div>
      </div>
      
      <button @click="resetGame" class="absolute bottom-4 right-4 text-xs text-red-400 hover:text-white border border-red-400 px-2 py-1 rounded opacity-50 hover:opacity-100">
        卡住了？點此重置
      </button>
    </div>

    <div v-if="gameState.step === 'RESULT' || gameState.step === 'SCOREBOARD'" class="flex-1 w-full flex flex-col items-center justify-center">
      <div v-if="gameState.step === 'RESULT'" class="text-center mb-10">
        <h2 class="text-4xl font-bold mb-4">正確答案</h2>
        <div v-if="currentQ" class="text-5xl font-bold bg-white text-indigo-900 px-12 py-6 rounded-2xl shadow-2xl inline-block">
            {{ shapes[currentQ.ans] }} {{ currentQ.options[currentQ.ans] }}
        </div>
      </div>

      <div class="w-full max-w-3xl bg-indigo-800 rounded-2xl p-8 shadow-2xl">
        <h3 class="text-2xl text-yellow-400 mb-6 font-bold flex items-center">
          📊 排行榜 <span class="ml-auto text-sm text-indigo-300 font-normal">Top 5</span>
        </h3>
        <div class="space-y-3">
          <div v-for="(p, i) in topPlayers" :key="p.name" class="flex items-center bg-indigo-700 p-4 rounded-xl transform transition hover:scale-105">
            <div class="w-10 text-2xl font-black text-indigo-300">#{{ i + 1 }}</div>
            <div class="flex-1 text-xl font-bold">{{ p.name }}</div>
            <div class="text-2xl font-mono text-yellow-300">{{ Math.round(p.score) }}</div>
          </div>
        </div>
      </div>

      <button @click="nextStep" class="mt-8 px-10 py-4 bg-white text-indigo-900 text-xl font-bold rounded-full hover:bg-gray-100 shadow-lg">
        {{ gameState.step === 'RESULT' ? '查看排名' : '下一題' }}
      </button>
    </div>

    <div v-if="gameState.step === 'FINAL'" class="flex-1 flex flex-col items-center justify-center text-center">
      <h1 class="text-6xl font-black text-yellow-400 mb-8">🎉 遊戲結束 🎉</h1>
      <div class="flex items-end justify-center gap-4 mb-12">
        <div v-if="topPlayers[1]" class="flex flex-col items-center">
          <div class="text-2xl font-bold mb-2">{{ topPlayers[1].name }}</div>
          <div class="w-24 h-32 bg-gray-400 rounded-t-lg flex items-center justify-center text-4xl shadow-lg">2</div>
        </div>
        <div v-if="topPlayers[0]" class="flex flex-col items-center z-10">
          <div class="text-4xl font-black text-yellow-300 mb-4">👑 {{ topPlayers[0].name }}</div>
          <div class="w-32 h-48 bg-yellow-400 rounded-t-lg flex items-center justify-center text-6xl shadow-2xl text-indigo-900 font-black">1</div>
        </div>
        <div v-if="topPlayers[2]" class="flex flex-col items-center">
          <div class="text-2xl font-bold mb-2">{{ topPlayers[2].name }}</div>
          <div class="w-24 h-24 bg-yellow-700 rounded-t-lg flex items-center justify-center text-4xl shadow-lg">3</div>
        </div>
      </div>
      <button @click="resetGame" class="px-8 py-3 border-2 border-white rounded-full hover:bg-white hover:text-indigo-900 transition">重新開始</button>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useGame } from '../composables/useGame';
import { defaultQuestions } from '../questions';
import QRCode from 'qrcode';
import QuestionEditor from './QuestionEditor.vue'; 

const { 
  gameState, players, currentQuestions, connectionStatus,
  hostInitGame, hostResetGame, hostUpdateQuestions, hostSetStep, 
  hostAdjustTimer, hostNextQuestion, startTimer, stopTimer,
  initListener,
  hostRestoreDefaults // ★ 記得引入這個
} = useGame();

const showEdit = ref(false);
const hostUrl = window.location.origin; 

const shapes = ['▲', '■', '●', '◆'];
const colorClasses = [
  'bg-red-500 border-red-700 text-white',
  'bg-blue-500 border-blue-700 text-white',
  'bg-yellow-500 border-yellow-700 text-black',
  'bg-green-500 border-green-700 text-white'
];

const currentQ = computed(() => currentQuestions.value[gameState.value.qIndex] || {});
const topPlayers = computed(() => {
  if (!players.value) return [];
  return Object.values(players.value)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
});

onMounted(async () => {
  await hostInitGame(defaultQuestions);
  initListener();

  if (gameState.value.step === 'ACTIVE') {
      startTimer();
  }

  setTimeout(() => {
    const canvas = document.getElementById('qr-canvas');
    if (canvas) {
      QRCode.toCanvas(canvas, hostUrl, { width: 200, margin: 2 }, (error) => {
        if (error) console.error(error);
      });
    }
  }, 500);
});

onUnmounted(() => {
  stopTimer();
});

watch(() => gameState.value.step, (newStep) => {
    if (newStep === 'ACTIVE') {
        startTimer();
    }
});

const startGame = () => hostSetStep('PREP');

const adjustTime = (val) => {
  const newTime = Math.max(1, gameState.value.timer + val);
  hostAdjustTimer(newTime);
};

const handleSaveQuestions = (newQuestions) => {
  hostUpdateQuestions(newQuestions);
  showEdit.value = false;
  alert('題庫更新成功！');
};

const goActive = () => {
  hostSetStep('ACTIVE');
  startTimer();
};

const nextStep = () => {
  if (gameState.value.step === 'RESULT') {
    hostSetStep('SCOREBOARD');
  } else {
    hostNextQuestion();
  }
};

// ★ 安全的重置：只重置狀態，保留題目
const resetGame = async () => {
  if(confirm('確定要清除所有紀錄並重置遊戲嗎？\n(放心，這不會刪除你編輯過的題目)')) {
    await hostResetGame(); 
    alert('遊戲已重置，玩家已剔除，題目已保留。');
  }
}

// ★ 危險的還原：這才會把題目洗掉
const restoreDefaults = async () => {
  if(confirm('警告！這將會「刪除」你目前編輯的所有題目，並恢復成系統預設值。\n確定要執行嗎？')) {
    await hostRestoreDefaults(defaultQuestions);
    alert('已恢復預設題庫！');
  }
}
</script>

<style scoped>
.animate-fade-in { animation: fadeIn 0.5s ease-out; }
@keyframes fadeIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
</style>