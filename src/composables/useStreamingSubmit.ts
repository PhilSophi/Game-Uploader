// src/composables/useStreamingSubmit.ts
import { ref, type Ref } from 'vue'
import type { ProgressItem, StreamProgressState } from '@/types'

const TOTAL_STEPS = 4

export function useStreamingSubmit() {
  const progress = ref<StreamProgressState>({
    active: false,
    percent: 0,
    currentStep: 0,
    stepMessage: 'Waiting for n8n stream...',
    totalSteps: TOTAL_STEPS,
  })

  let currentAbortController: AbortController | null = null

  const cancelStreaming = () => {
    if (currentAbortController) {
      currentAbortController.abort()
      currentAbortController = null
    }
    progress.value.active = false
    progress.value.percent = 0
    progress.value.currentStep = 0
    progress.value.stepMessage = 'Cancelled'
  }

  const consumeItemStream = async (response: Response, signal: AbortSignal): Promise<number> => {
    if (!response.body) throw new Error('Streaming not supported by this endpoint')

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let itemsReceived = 0

    while (true) {
      if (signal.aborted) {
        await reader.cancel()
        throw new Error('Cancelled')
      }

      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split(/\r?\n/)
      buffer = lines.pop() || ''

      for (const line of lines) {
        if (line.trim().length === 0) continue

        try {
          const parsed: ProgressItem = JSON.parse(line)
          if (parsed.type === 'item' && parsed.content !== undefined) {
            itemsReceived++
            const step = Math.min(itemsReceived, TOTAL_STEPS)
            progress.value.currentStep = step
            progress.value.percent = Math.floor((step / TOTAL_STEPS) * 100)
            progress.value.stepMessage = parsed.content || `Processing step ${step} of ${TOTAL_STEPS}`
          }
        } catch (e) {
          // Non-JSON line - ignore (could be incomplete chunk)
          console.debug('Non-JSON line:', line)
        }
      }
    }

    if (itemsReceived >= TOTAL_STEPS) {
      progress.value.percent = 100
      progress.value.currentStep = TOTAL_STEPS
      progress.value.stepMessage = 'All steps completed!'
    } else if (itemsReceived > 0 && itemsReceived < TOTAL_STEPS) {
      throw new Error(`Stream ended early: only ${itemsReceived}/${TOTAL_STEPS} items received`)
    }

    return itemsReceived
  }

  const submitWithStreaming = async <TPayload>(
    url: string,
    payload: TPayload,
    actionName: string
  ): Promise<{ success: true; message: string }> => {
    const abortController = new AbortController()
    currentAbortController = abortController

    progress.value = {
      active: true,
      percent: 0,
      currentStep: 0,
      stepMessage: 'Connecting to n8n stream...',
      totalSteps: TOTAL_STEPS,
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: abortController.signal,
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`HTTP ${response.status}: ${errorText.substring(0, 100)}`)
      }

      const itemsReceived = await consumeItemStream(response, abortController.signal)

      if (abortController.signal.aborted) throw new Error('Cancelled')

      progress.value.active = false
      return {
        success: true,
        message: `${actionName} completed successfully (${itemsReceived} items processed).`,
      }
    } catch (err) {
      progress.value.active = false
      if (err instanceof Error) {
        if (err.name === 'AbortError' || err.message === 'Cancelled') {
          throw new Error('Streaming cancelled by user')
        }
        throw err
      }
      throw new Error('Unknown streaming error')
    } finally {
      currentAbortController = null
    }
  }

  return {
    progress,
    submitWithStreaming,
    cancelStreaming,
  }
}