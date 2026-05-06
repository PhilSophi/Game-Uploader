// src/composables/useAuth.ts
import { ref, type Ref } from 'vue'
import type { WebhookUrls } from '@/types'

const PASSWORD_CHECK_URL = 'https://citygame.app.n8n.cloud/webhook/validate-pass'

export function useAuth() {
  const isAuthed = ref(false)
  const authError = ref('')
  const authLoading = ref(false)
  const webhookUrls = ref<WebhookUrls | null>(null)

  const checkPassword = async (password: string): Promise<boolean> => {
    authError.value = ''
    if (!password.trim()) {
      authError.value = 'Enter password.'
      return false
    }

    authLoading.value = true
    try {
      const response = await fetch(PASSWORD_CHECK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })

      if (!response.ok) throw new Error(`Server ${response.status}`)

      const contentType = response.headers.get('content-type') || ''
      let isValid = false

      if (contentType.includes('application/json')) {
        const data = await response.json()
        if (data.valid === true) {
          isValid = true
          if (data.urls) {
            webhookUrls.value = {
              test_upload: data.urls.test_upload || '',
              prod_upload: data.urls.prod_upload || '',
              test_migrate: data.urls.test_migrate || '',
              prod_migrate: data.urls.prod_migrate || '',
            }
          }
        }
      } else {
        const text = await response.text()
        if (text.trim() === '1') isValid = true
      }

      if (isValid) {
        isAuthed.value = true
        authError.value = ''
        return true
      } else {
        authError.value = 'Incorrect password.'
        return false
      }
    } catch (err) {
      authError.value = 'Error contacting server.'
      return false
    } finally {
      authLoading.value = false
    }
  }

  return {
    isAuthed,
    authError,
    authLoading,
    webhookUrls,
    checkPassword,
  }
}