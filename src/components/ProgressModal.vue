<!-- src/components/ProgressModal.vue -->
<template>
  <div v-if="progress.active" class="progress-modal">
    <div class="progress-card">
      <i class="fas fa-sync-alt fa-spin" style="font-size: 2rem; color: var(--primary); margin-bottom: 12px;"></i>
      <h3 style="margin: 0 0 8px;">Processing with n8n</h3>
      <p style="font-size: 0.85rem; margin: 0 0 12px; color: var(--text-muted);">
        {{ progress.stepMessage }}
      </p>
      <div class="progress-bar-container">
        <div class="progress-bar-fill" :style="{ width: progress.percent + '%' }"></div>
      </div>
      <div class="progress-step-message">
        <i class="fas fa-stream"></i>
        <span>{{ progress.percent }}% • step {{ progress.currentStep }}/{{ progress.totalSteps }}</span>
      </div>
      <button class="btn-secondary progress-cancel-btn" @click="$emit('cancel')" :disabled="!progress.active">
        <i class="fas fa-stop"></i> Cancel
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { StreamProgressState } from '@/types'

defineProps<{
  progress: StreamProgressState
}>()

defineEmits<{
  cancel: []
}>()
</script>

<style scoped>
.progress-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  transition: all 0.2s ease;
}

.progress-card {
  background: var(--card-bg);
  border-radius: var(--radius-lg);
  padding: 32px;
  width: 90%;
  max-width: 480px;
  border: 1px solid var(--card-border);
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
  text-align: center;
  animation: slideUp 0.3s ease-out;
}

.progress-bar-container {
  background: rgba(30, 41, 59, 0.6);
  border-radius: 40px;
  height: 12px;
  margin: 24px 0;
  overflow: hidden;
}

.progress-bar-fill {
  width: 0%;
  height: 100%;
  background: linear-gradient(90deg, var(--primary), var(--secondary));
  border-radius: 40px;
  transition: width 0.3s ease;
  box-shadow: 0 0 8px rgba(14, 165, 233, 0.5);
}

.progress-step-message {
  font-size: 0.9rem;
  color: var(--text-secondary);
  margin: 12px 0;
  font-weight: 500;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.progress-cancel-btn {
  background: rgba(71, 85, 105, 0.4);
  padding: 8px 20px;
  font-size: 0.85rem;
  margin-top: 12px;
  border-radius: 40px;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>