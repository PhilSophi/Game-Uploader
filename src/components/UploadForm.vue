<!-- src/components/UploadForm.vue -->
<template>
  <form @submit.prevent="emit('submit')">
    <div class="field">
      <label><i class="fas fa-th-large"></i> New Bokun Template ID *</label>
      <input required type="text" v-model="localTemplateId" placeholder="e.g. 12345" />
    </div>
    <div class="field">
      <label><i class="fas fa-ticket"></i> Title Placeholder *</label>
      <input required type="text" v-model="localTitle" placeholder="e.g. Gardens of West" />
    </div>
    <div class="field">
      <label><i class="fas fa-map-marker-alt"></i> Location *</label>
      <input required type="text" v-model="localLocation" placeholder="e.g. Amsterdam" />
    </div>
    <div class="field">
      <label><i class="fas fa-film"></i> Cinematic Description *</label>
      <textarea required v-model="localCinemativeDescription" placeholder="A thrilling adventure..."></textarea>
    </div>
    <div class="field">
      <label><i class="fas fa-align-left"></i> One-Liner Summary *</label>
      <textarea required v-model="localAdaptiveSummary" placeholder="Exciting challenge..."></textarea>
    </div>
    <div class="field">
      <label><i class="fas fa-cog"></i> config.yml *</label>
      <textarea required v-model="localConfigYaml" placeholder="# Paste config.yml"></textarea>
    </div>
    <div class="field">
      <label><i class="fas fa-code"></i> Game Code *</label>
      <input required type="text" v-model="localGameCode" placeholder="e.g. 69426a65..." />
    </div>
    <div class="field">
      <label><i class="fas fa-lightbulb"></i> Game Concept *</label>
      <select required v-model="localConceptId">
        <option :value="36">Secrets</option>
        <option :value="38" disabled>Sherlock</option>
        <option :value="37" disabled>Syndicate</option>
      </select>
    </div>
    <div class="btn-row">
      <button type="submit" :disabled="disabled || !canSubmit">
        <i class="fas fa-paper-plane"></i> {{ submittingText }}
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
import { computed, ref, watch } from 'vue'

const props = defineProps<{
  modelValue: {
    title: string
    location: string
    templateId: string
    adaptiveSummary: string
    cinemativeDescription: string
    gameCode: string
    configYaml: string
    conceptId: number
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

const localTitle = computed({
  get: () => props.modelValue.title,
  set: (val) => emit('update:modelValue', { ...props.modelValue, title: val }),
})
const localLocation = computed({
  get: () => props.modelValue.location,
  set: (val) => emit('update:modelValue', { ...props.modelValue, location: val }),
})
const localTemplateId = computed({
  get: () => props.modelValue.templateId,
  set: (val) => emit('update:modelValue', { ...props.modelValue, templateId: val }),
})
const localAdaptiveSummary = computed({
  get: () => props.modelValue.adaptiveSummary,
  set: (val) => emit('update:modelValue', { ...props.modelValue, adaptiveSummary: val }),
})
const localCinemativeDescription = computed({
  get: () => props.modelValue.cinemativeDescription,
  set: (val) => emit('update:modelValue', { ...props.modelValue, cinemativeDescription: val }),
})
const localGameCode = computed({
  get: () => props.modelValue.gameCode,
  set: (val) => emit('update:modelValue', { ...props.modelValue, gameCode: val }),
})
const localConfigYaml = computed({
  get: () => props.modelValue.configYaml,
  set: (val) => emit('update:modelValue', { ...props.modelValue, configYaml: val }),
})
const localConceptId = computed({
  get: () => props.modelValue.conceptId,
  set: (val) => emit('update:modelValue', { ...props.modelValue, conceptId: val }),
})

const canSubmit = computed(() => {
  const v = props.modelValue
  return !!(
    v.gameCode &&
    v.configYaml &&
    v.adaptiveSummary &&
    v.location &&
    v.title &&
    v.conceptId &&
    v.cinemativeDescription
  )
})

const resetForm = () => {
  emit('reset')
}
</script>