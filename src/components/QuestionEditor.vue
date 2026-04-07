<template>
  <div class="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
    <div class="bg-slate-800 w-full max-w-4xl h-[90vh] rounded-2xl shadow-2xl flex flex-col border border-slate-600">
      
      <div class="p-6 border-b border-slate-700 flex justify-between items-center bg-slate-900 rounded-t-2xl">
        <h2 class="text-2xl font-bold text-white flex items-center gap-2">
          ✏️ 題庫編輯器
          <span class="text-sm font-normal text-slate-400 bg-slate-800 px-2 py-1 rounded">共 {{ localQuestions.length }} 題</span>
        </h2>
        <div class="flex gap-3">
          <button @click="$emit('cancel')" class="px-4 py-2 text-slate-300 hover:text-white hover:bg-slate-700 rounded transition">
            取消
          </button>
          <button @click="save" class="px-6 py-2 bg-green-600 hover:bg-green-500 text-white font-bold rounded shadow-lg transition flex items-center gap-2">
            <span>💾</span> 儲存變更
          </button>
        </div>
      </div>

      <div class="flex-1 overflow-y-auto p-6 space-y-6">
        
        <div v-for="(q, index) in localQuestions" :key="index" 
             class="bg-slate-700 p-4 rounded-xl border border-slate-600 shadow-md relative group transition hover:border-indigo-500">
          
          <div class="flex justify-between items-center mb-3">
            <span class="font-mono text-indigo-300 font-bold text-lg">Question {{ index + 1 }}</span>
            <button @click="removeQ(index)" class="text-slate-400 hover:text-red-400 p-1 rounded hover:bg-slate-800 transition" title="刪除此題">
              🗑️
            </button>
          </div>

          <div class="mb-4">
            <label class="block text-xs text-slate-400 mb-1">題目內容</label>
            <input v-model="q.q" type="text" placeholder="請輸入題目..." 
                   class="w-full bg-slate-800 text-white p-3 rounded border border-slate-600 focus:border-indigo-500 focus:outline-none">
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div v-for="(opt, optIdx) in q.options" :key="optIdx" class="relative">
              <span class="absolute left-3 top-3 font-bold" :class="colorText(optIdx)">{{ shapes[optIdx] }}</span>
              <input v-model="q.options[optIdx]" type="text" :placeholder="'選項 ' + (optIdx+1)"
                     class="w-full bg-slate-800 text-white pl-10 p-3 rounded border border-slate-600 focus:outline-none focus:ring-1"
                     :class="focusColors[optIdx]">
            </div>
          </div>

          <div class="flex flex-wrap gap-4 items-center bg-slate-800/50 p-3 rounded-lg border border-slate-600/50">
            <div class="flex-1 min-w-[200px]">
              <label class="block text-xs text-slate-400 mb-1">正確答案</label>
              <select v-model="q.ans" class="w-full bg-slate-900 text-white p-2 rounded border border-slate-600 focus:border-indigo-500">
                <option v-for="(opt, i) in q.options" :key="i" :value="i">
                  {{ shapes[i] }} {{ opt || `選項 ${i+1}` }}
                </option>
              </select>
            </div>

            <div class="w-24">
              <label class="block text-xs text-slate-400 mb-1">秒數</label>
              <input v-model.number="q.time" type="number" min="5" max="120"
                     class="w-full bg-slate-900 text-white p-2 rounded border border-slate-600 text-center focus:border-indigo-500">
            </div>
          </div>

        </div>

        <button @click="addQ" class="w-full py-4 border-2 border-dashed border-slate-600 text-slate-400 rounded-xl hover:bg-slate-700/50 hover:border-indigo-500 hover:text-indigo-400 transition flex items-center justify-center gap-2 font-bold text-lg">
          ➕ 新增一題
        </button>

      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';

const props = defineProps({
  initialData: { type: Array, required: true }
});

const emit = defineEmits(['save', 'cancel']);

const localQuestions = ref([]);
const shapes = ['▲', '■', '●', '◆'];

// 顏色輔助樣式
const colorText = (i) => ['text-red-400', 'text-blue-400', 'text-yellow-400', 'text-green-400'][i];
const focusColors = [
  'focus:border-red-500 focus:ring-red-500', 
  'focus:border-blue-500 focus:ring-blue-500', 
  'focus:border-yellow-500 focus:ring-yellow-500', 
  'focus:border-green-500 focus:ring-green-500'
];

onMounted(() => {
  // 深拷貝傳入的資料，避免直接改到母體
  localQuestions.value = JSON.parse(JSON.stringify(props.initialData));
});

const addQ = () => {
  localQuestions.value.push({
    q: '',
    options: ['', '', '', ''],
    ans: 0,
    time: 10
  });
  // 自動捲到底部 (簡單實作)
  setTimeout(() => {
    const container = document.querySelector('.overflow-y-auto');
    if(container) container.scrollTop = container.scrollHeight;
  }, 100);
};

const removeQ = (idx) => {
  if (confirm('確定要刪除這一題嗎？')) {
    localQuestions.value.splice(idx, 1);
  }
};

const save = () => {
  // 簡單防呆：檢查有沒有空題目
  const hasEmpty = localQuestions.value.some(q => !q.q.trim() || q.options.some(o => !o.trim()));
  if (hasEmpty) {
    if(!confirm('部分題目或選項是空白的，確定要儲存嗎？')) return;
  }
  emit('save', localQuestions.value);
};
</script>