<template>
  <div class="antialiased">
    <HostView v-if="isHost" />
    <PlayerView v-else />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useGame } from './composables/useGame';
import HostView from './components/HostView.vue';
import PlayerView from './components/PlayerView.vue';

const { initListener } = useGame();
const isHost = ref(false);

onMounted(() => {
  // 啟動 Firebase 監聽器
  initListener();

  // 檢查網址是否有 ?host=true
  const params = new URLSearchParams(window.location.search);
  if (params.get('host') === 'true') {
    isHost.value = true;
    document.title = "Quiz Host 🎮";
  } else {
    isHost.value = false;
    document.title = "Quiz Player 📱";
  }
});
</script>