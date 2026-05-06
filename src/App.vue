<!-- src/App.vue -->
<template>
  <div class="full-screen-center" v-if="!isAuthed">
    <div class="panel">
      <div class="logo" style="justify-content: center">
        <div class="logo-icon"><i class="fas fa-lock"></i></div>
      </div>
      <h2 class="auth-title">Secure Access Required</h2>
      <p class="auth-note"><i class="fas fa-shield-alt"></i> This page is password-protected.</p>
      <div class="field">
        <label for="password"><i class="fas fa-key"></i> Password</label>
        <input
          id="password"
          type="password"
          v-model="passwordInput"
          @keyup.enter="handlePasswordSubmit"
          placeholder="Enter access password"
        />
      </div>
      <div class="btn-row">
        <button type="button" @click="handlePasswordSubmit" :disabled="authLoading">
          <i class="fas fa-unlock-alt"></i>
          <span>{{ authLoading ? 'Checking…' : 'Unlock Portal' }}</span>
        </button>
        <div v-if="authError" class="auth-error"><i class="fas fa-exclamation-circle"></i> {{ authError }}</div>
      </div>
      <div class="footer"><p><i class="fas fa-info-circle"></i> Contact maintainer for password</p></div>
    </div>
  </div>

  <div v-else class="app-root">
    <div class="panel">
      <div class="header">
        <div class="logo">
          <div class="logo-icon"><i class="fas fa-gamepad"></i></div>
          <div>
            <h1>Game Uploader</h1>
            <div class="subheading">Upload game configurations to n8n workflow</div>
          </div>
        </div>
        <div class="mode-toggle">
          <div class="mode-toggle-label"><i class="fas fa-flask"></i><span>Testing Mode:</span></div>
          <label class="mode-toggle-switch">
            <input type="checkbox" v-model="isTestingMode" @change="saveTestingMode" />
            <span class="mode-toggle-slider"></span>
          </label>
          <div class="mode-status" :class="isTestingMode ? 'test' : 'prod'">
            <i :class="isTestingMode ? 'fas fa-flask' : 'fas fa-rocket'"></i>
            <span>{{ isTestingMode ? 'Testing Mode' : 'Production Mode' }}</span>
          </div>
        </div>
      </div>

      <!-- Tab Toggle -->
      <div class="tab-bar">
        <button class="tab-btn" :class="{ active: activeTab === 'upload' }" @click="activeTab = 'upload'">
          <i class="fas fa-cloud-upload-alt"></i> Upload Game
        </button>
        <button class="tab-btn" :class="{ active: activeTab === 'migrate' }" @click="activeTab = 'migrate'">
          <i class="fas fa-exchange-alt"></i> Migrate Game
        </button>
      </div>

      <UploadForm
        v-if="activeTab === 'upload'"
        v-model="uploadForm"
        :disabled="isSubmitting"
        :submitting-text="isSubmitting ? 'Uploading...' : 'Upload'"
        :status-message="statusMessage"
        :is-error="lastError"
        @submit="handleUpload"
        @reset="resetUploadForm"
      />

      <MigrateForm
        v-else
        v-model="migrateForm"
        :disabled="isMigrateSubmitting"
        :submitting-text="isMigrateSubmitting ? 'Migrating...' : 'Run Migrate'"
        :status-message="migrateStatusMessage"
        :is-error="migrateLastError"
        @submit="handleMigrate"
        @reset="resetMigrateForm"
      />

      <div class="footer"><p><i class="fas fa-user"></i> By Philip | Progress from n8n 'item' events</p></div>
    </div>
  </div>

  <ProgressModal :progress="progress" @cancel="cancelStreaming" />
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useAuth } from '@/composables/useAuth'
import { useStreamingSubmit } from '@/composables/useStreamingSubmit'
import type { UploadPayload, MigratePayload } from '@/types'
import UploadForm from '@/components/UploadForm.vue'
import MigrateForm from '@/components/MigrateForm.vue'
import ProgressModal from '@/components/ProgressModal.vue'

// Auth
const { isAuthed, authError, authLoading, webhookUrls, checkPassword } = useAuth()
const passwordInput = ref('')
const handlePasswordSubmit = async () => {
  const success = await checkPassword(passwordInput.value)
  if (success) passwordInput.value = ''
}

// Testing mode
const isTestingMode = ref(true)
const saveTestingMode = () => {
  localStorage.setItem('n8nGameSender_testingMode', JSON.stringify(isTestingMode.value))
}
onMounted(() => {
  const saved = localStorage.getItem('n8nGameSender_testingMode')
  if (saved !== null) {
    try {
      isTestingMode.value = JSON.parse(saved)
    } catch {
      isTestingMode.value = true
    }
  }
})

// Tab state
const activeTab = ref<'upload' | 'migrate'>('upload')

// Upload form state
const uploadForm = ref({
  title: '',
  location: '',
  templateId: '',
  adaptiveSummary: '',
  cinemativeDescription: '',
  gameCode: '',
  configYaml: '',
  conceptId: 36,
})

const isSubmitting = ref(false)
const statusMessage = ref('')
const lastError = ref(false)

const resetUploadForm = () => {
  uploadForm.value = {
    title: '',
    location: '',
    templateId: '',
    adaptiveSummary: '',
    cinemativeDescription: '',
    gameCode: '',
    configYaml: '',
    conceptId: 36,
  }
  statusMessage.value = ''
  lastError.value = false
}

// Migrate form state
const migrateForm = ref({
  configYaml: '',
  loquizId: '',
  bokunId: '',
  gameConcept: 36,
})

const isMigrateSubmitting = ref(false)
const migrateStatusMessage = ref('')
const migrateLastError = ref(false)

const resetMigrateForm = () => {
  migrateForm.value = {
    configYaml: '',
    loquizId: '',
    bokunId: '',
    gameConcept: 36,
  }
  migrateStatusMessage.value = ''
  migrateLastError.value = false
}

// Streaming progress
const { progress, submitWithStreaming, cancelStreaming } = useStreamingSubmit()

// Webhook URL getters
const currentUploadWebhook = computed(() => {
  if (!webhookUrls.value) return null
  return isTestingMode.value ? webhookUrls.value.test_upload : webhookUrls.value.prod_upload
})

const currentMigrateWebhook = computed(() => {
  if (!webhookUrls.value) return null
  return isTestingMode.value ? webhookUrls.value.test_migrate : webhookUrls.value.prod_migrate
})

// Upload handler
const handleUpload = async () => {
  if (!currentUploadWebhook.value) {
    statusMessage.value = 'Webhook URL missing. Re-authenticate.'
    lastError.value = true
    return
  }

  isSubmitting.value = true
  statusMessage.value = ''
  lastError.value = false

  try {
    const payload: UploadPayload = {
      title: uploadForm.value.title,
      location: uploadForm.value.location,
      adaptive_summary: uploadForm.value.adaptiveSummary,
      cinemative_description: uploadForm.value.cinemativeDescription,
      template_id: uploadForm.value.templateId,
      game_code: uploadForm.value.gameCode,
      config_yaml: uploadForm.value.configYaml,
      concept_id: uploadForm.value.conceptId,
    }

    const result = await submitWithStreaming(currentUploadWebhook.value, payload, 'Upload')
    alert(`✅ Upload finished!\nMode: ${isTestingMode.value ? 'Testing' : 'Production'}\nAll steps processed.`)
    statusMessage.value = result.message
    lastError.value = false
    setTimeout(resetUploadForm, 2000)
  } catch (err) {
    console.error(err)
    statusMessage.value = `Stream error: ${err instanceof Error ? err.message : 'Unknown error'}`
    lastError.value = true
  } finally {
    isSubmitting.value = false
  }
}

// Migrate handler
const handleMigrate = async () => {
  if (!currentMigrateWebhook.value) {
    migrateStatusMessage.value = 'Migrate URL missing. Re-authenticate.'
    migrateLastError.value = true
    return
  }

  isMigrateSubmitting.value = true
  migrateStatusMessage.value = ''
  migrateLastError.value = false

  try {
    const payload: MigratePayload = {
      config_yaml: migrateForm.value.configYaml,
      sharepoint_images_urls: [], // Hidden field - kept for API compatibility
      wordpress_event_id: '', // Hidden field
      bokun_id: migrateForm.value.bokunId,
      loquiz_id: migrateForm.value.loquizId,
      game_concept: migrateForm.value.gameConcept,
    }

    const result = await submitWithStreaming(currentMigrateWebhook.value, payload, 'Migration')
    alert(`✅ Migration stream completed!\nMode: ${isTestingMode.value ? 'Testing' : 'Production'}`)
    migrateStatusMessage.value = result.message
    migrateLastError.value = false
    setTimeout(resetMigrateForm, 2000)
  } catch (err) {
    console.error(err)
    migrateStatusMessage.value = `Migration stream error: ${err instanceof Error ? err.message : 'Unknown error'}`
    migrateLastError.value = true
  } finally {
    isMigrateSubmitting.value = false
  }
}
</script>

<style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');

* {
  box-sizing: border-box;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

:root {
  --primary: #0ea5e9;
  --primary-dark: #0284c7;
  --secondary: #8b5cf6;
  --dark-bg: #0f172a;
  --darker-bg: #020617;
  --card-bg: rgba(15, 23, 42, 0.85);
  --card-border: rgba(148, 163, 184, 0.2);
  --text-primary: #f8fafc;
  --text-secondary: #cbd5e1;
  --text-muted: #94a3b8;
  --success: #10b981;
  --error: #ef4444;
  --warning: #f59e0b;
  --radius-lg: 16px;
  --radius-md: 12px;
  --radius-sm: 8px;
}

body {
  margin: 0;
  padding: 0;
  background: linear-gradient(rgba(2, 6, 23, 0.78), rgba(2, 6, 23, 0.78)),
    url('https://trello-backgrounds.s3.amazonaws.com/66d6bb87a0b30e32c038c240/1920x1080/82cebc0c014226d323d253376e883cb3/Workshop_Phase_3_%282%29.webp');
  background-size: cover;
  background-position: center;
  background-attachment: fixed;
  color: var(--text-primary);
  min-height: 100vh;
  overflow-x: hidden;
}

body::before {
  content: '';
  position: fixed;
  inset: 0;
  background: radial-gradient(circle at 20% 80%, rgba(56, 189, 248, 0.05) 0%, transparent 50%),
    radial-gradient(circle at 80% 20%, rgba(139, 92, 246, 0.05) 0%, transparent 50%);
  pointer-events: none;
  z-index: 0;
}

.app-root,
.full-screen-center {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  width: 100%;
  position: relative;
  z-index: 1;
}

.panel {
  background: var(--card-bg);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-radius: var(--radius-lg);
  padding: 32px;
  border: 1px solid var(--card-border);
  box-shadow: 0 20px 60px rgba(2, 6, 23, 0.8), 0 0 0 1px rgba(255, 255, 255, 0.05);
  width: 100%;
  max-width: 780px;
  position: relative;
  overflow: hidden;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.panel::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, var(--primary), var(--secondary));
}

.header {
  margin-bottom: 20px;
}

h1 {
  font-size: 2rem;
  margin: 0 0 8px;
  background: linear-gradient(90deg, #f8fafc, #cbd5e1);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  font-weight: 700;
  letter-spacing: -0.5px;
}

.subheading {
  font-size: 1rem;
  color: var(--text-secondary);
  margin-bottom: 18px;
  line-height: 1.6;
}

.field {
  margin-bottom: 22px;
}

label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.9rem;
  font-weight: 600;
  margin-bottom: 8px;
  color: var(--text-primary);
}

label i {
  color: var(--primary);
  font-size: 0.85rem;
}

input[type='text'],
input[type='password'],
textarea,
select {
  width: 100%;
  padding: 14px 16px;
  border-radius: var(--radius-md);
  border: 1px solid rgba(71, 85, 105, 0.5);
  background: rgba(15, 23, 42, 0.7);
  color: var(--text-primary);
  font-size: 0.95rem;
  transition: all 0.2s ease;
}

input:focus,
textarea:focus,
select:focus {
  outline: none;
  border-color: var(--primary);
  box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.2);
  background: rgba(15, 23, 42, 0.9);
}

textarea {
  min-height: 140px;
  resize: vertical;
  line-height: 1.5;
  font-family: 'JetBrains Mono', 'Fira Code', 'Courier New', monospace;
}

.btn-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 30px;
  flex-wrap: wrap;
  gap: 16px;
}

button {
  border: none;
  border-radius: var(--radius-md);
  padding: 14px 28px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  color: white;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: linear-gradient(135deg, var(--primary), var(--primary-dark));
  transition: all 0.2s ease;
  box-shadow: 0 4px 12px rgba(14, 165, 233, 0.3);
}

button:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(14, 165, 233, 0.4);
  background: linear-gradient(135deg, var(--primary-dark), #0369a1);
}

button:active:not(:disabled) {
  transform: translateY(0);
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  transform: none;
}

.btn-secondary {
  background: rgba(71, 85, 105, 0.5);
  box-shadow: none;
}

.btn-secondary:hover:not(:disabled) {
  background: rgba(71, 85, 105, 0.7);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.status {
  font-size: 0.9rem;
  font-weight: 500;
  padding: 10px 16px;
  border-radius: var(--radius-md);
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 200px;
}

.status.error {
  background: rgba(239, 68, 68, 0.15);
  color: #fca5a5;
  border-left: 3px solid var(--error);
}

.status.success {
  background: rgba(16, 185, 129, 0.15);
  color: #a7f3d0;
  border-left: 3px solid var(--success);
}

.auth-title {
  font-size: 1.8rem;
  margin: 0 0 12px;
  background: linear-gradient(90deg, #f8fafc, #cbd5e1);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  font-weight: 700;
  text-align: center;
}

.auth-note {
  font-size: 0.95rem;
  color: var(--text-secondary);
  margin-bottom: 28px;
  text-align: center;
  line-height: 1.6;
}

.auth-error {
  font-size: 0.9rem;
  color: var(--error);
  margin-top: 10px;
  padding: 10px 14px;
  background: rgba(239, 68, 68, 0.1);
  border-radius: var(--radius-sm);
  border-left: 3px solid var(--error);
}

.logo {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.logo-icon {
  width: 48px;
  height: 48px;
  background: linear-gradient(135deg, var(--primary), var(--secondary));
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
  color: white;
  box-shadow: 0 6px 20px rgba(14, 165, 233, 0.3);
  flex-shrink: 0;
}

.footer {
  margin-top: 32px;
  text-align: center;
  font-size: 0.85rem;
  color: var(--text-muted);
  padding-top: 20px;
  border-top: 1px solid rgba(148, 163, 184, 0.1);
}

.mode-toggle {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
}

.mode-toggle-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--text-secondary);
}

.mode-toggle-switch {
  position: relative;
  display: inline-block;
  width: 52px;
  height: 26px;
}

.mode-toggle-switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.mode-toggle-slider {
  position: absolute;
  cursor: pointer;
  inset: 0;
  background-color: rgba(71, 85, 105, 0.5);
  transition: all 0.3s ease;
  border-radius: 34px;
}

.mode-toggle-slider:before {
  position: absolute;
  content: '';
  height: 18px;
  width: 18px;
  left: 4px;
  bottom: 4px;
  background-color: white;
  transition: transform 0.3s ease;
  border-radius: 50%;
}

input:checked + .mode-toggle-slider {
  background-color: var(--warning);
}

input:checked + .mode-toggle-slider:before {
  transform: translateX(26px);
}

.mode-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.85rem;
  font-weight: 500;
  padding: 6px 14px;
  border-radius: 50px;
  transition: all 0.2s ease;
}

.mode-status.test {
  background: rgba(245, 158, 11, 0.15);
  color: #fcd34d;
  border: 1px solid rgba(245, 158, 11, 0.3);
}

.mode-status.prod {
  background: rgba(16, 185, 129, 0.15);
  color: #a7f3d0;
  border: 1px solid rgba(16, 185, 129, 0.3);
}

.tab-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.2);
  padding-bottom: 12px;
}

.tab-btn {
  background: transparent;
  box-shadow: none;
  padding: 8px 20px;
  font-size: 0.95rem;
  font-weight: 500;
  color: var(--text-secondary);
  border-radius: 40px;
  transition: all 0.2s ease;
}

.tab-btn:hover:not(:disabled) {
  background: rgba(14, 165, 233, 0.1);
  transform: none;
  box-shadow: none;
}

.tab-btn.active {
  background: rgba(14, 165, 233, 0.2);
  color: var(--primary);
}

@media (max-width: 768px) {
  .panel {
    padding: 24px 20px;
  }
  h1 {
    font-size: 1.7rem;
  }
  .btn-row {
    flex-direction: column;
    align-items: stretch;
  }
  .status {
    min-width: 100%;
    justify-content: center;
  }
}
</style>