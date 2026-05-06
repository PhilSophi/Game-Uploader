<!-- src/components/MigrateForm.vue -->
<template>
  <form @submit.prevent="emit('submit')">
    <div class="field">
      <label><i class="fas fa-cog"></i> config.yml</label>
      <textarea v-model="localConfigYaml" placeholder="# Paste config.yml"></textarea>
    </div>
    <div class="field">
      <label><i class="fas fa-cog"></i> Loquiz ID</label>
      <input type="text" v-model="localLoquizId" placeholder="e.g. F3EUSZJCJC" />
    </div>
    <div class="field">
      <label><i class="fas fa-ticket"></i> Bokun ID *</label>
      <input required type="text" v-model="localBokunId" placeholder="e.g. 67890" />
    </div>
    <div class="field">
      <label><i class="fas fa-lightbulb"></i> Game Concept *</label>
      <select required v-model="localGameConcept">
        <option :value="36">Secrets</option>
        <option :value="38">Sherlock</option>
        <option :value="37">Syndicate</option>
      </select>
    </div>
    <div class="btn-row">
      <button type="submit" :disabled="disabled || !canSubmit">
        <i class="fas fa-right-left"></i> {{ submittingText }}
      </button>
      <button type="button" class="btn-secondary" @click="resetForm" :disabled="disabled">
        <i class="fas fa-eraser"></i> Clear
      </button>
      <div v-if="statusMessage" class="status" :class="{ error: isError, success: !isError }">
        <i :class="isError ? 'fas fa-exclamation-circle' : 'fas fa-check-circle'"></i>
        {{ statusMessage }}
      </div>
    </div>
  </form>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  modelValue: {
    configYaml: string
    loquizId: string
    bokunId: string
    gameConcept: number
  }
  disabled: boolean
  submittingText: string
  statusMessage: string
  isError: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: typeof props.modelValue): void
  (e: 'submit'): void
  (e: 'reset'): void
}>()

const localConfigYaml = computed({
  get: () => props.modelValue.configYaml,
  set: (val) => emit('update:modelValue', { ...props.modelValue, configYaml: val }),
})
const localLoquizId = computed({
  get: () => props.modelValue.loquizId,
  set: (val) => emit('update:modelValue', { ...props.modelValue, loquizId: val }),
})
const localBokunId = computed({
  get: () => props.modelValue.bokunId,
  set: (val) => emit('update:modelValue', { ...props.modelValue, bokunId: val }),
})
const localGameConcept = computed({
  get: () => props.modelValue.gameConcept,
  set: (val) => emit('update:modelValue', { ...props.modelValue, gameConcept: val }),
})

const canSubmit = computed(() => !!props.modelValue.bokunId && !!props.modelValue.gameConcept)

const resetForm = () => {
  emit('reset')
}
</script>