// src/types/index.ts
export interface UploadPayload {
  title: string
  location: string
  adaptive_summary: string
  cinemative_description: string
  template_id: string
  game_code: string
  config_yaml: string
  concept_id: number
}

export interface MigratePayload {
  config_yaml: string
  sharepoint_images_urls: string[]
  wordpress_event_id: string
  bokun_id: string
  loquiz_id: string
  game_concept: number
}

export interface WebhookUrls {
  test_upload: string
  prod_upload: string
  test_migrate: string
  prod_migrate: string
}

export interface AuthResponse {
  valid: boolean
  urls?: WebhookUrls
}

export interface ProgressItem {
  type: 'item' | 'begin' | 'end' | 'error'
  content?: string
  metadata?: Record<string, unknown>
}

export interface StreamProgressState {
  active: boolean
  percent: number
  currentStep: number
  stepMessage: string
  totalSteps: number
}