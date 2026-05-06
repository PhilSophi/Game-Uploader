# Game Uploader — n8n Streaming Client

A modern, TypeScript-powered Vue 3 application for uploading game configurations to n8n workflows with real-time item-based streaming progress.

## Features

- **Password-protected access** with webhook validation
- **Two operation modes**:
  - **Upload Game**: Submit new game configurations (template ID, title, location, description, config.yml, game code)
  - **Migrate Game**: Migrate existing games with Bokun ID, Loquiz ID, and config.yml
- **Testing/Production toggle** (persisted in localStorage)
- **Real-time streaming progress** showing each n8n workflow step (4 steps)
- **Cancelable requests** with AbortController
- **Fully typed** with TypeScript interfaces
- **Component-based architecture** for maintainability
- **Modern build tooling** (Vite + Vue 3)

## Tech Stack

- Vue 3 (Composition API with `<script setup>`)
- TypeScript
- Vite
- Fetch API with streaming response handling
- CSS custom properties (theming)
- FontAwesome icons (CDN)

## Getting Started

### Prerequisites

- Node.js 18+ and npm/pnpm/yarn

### Installation

```bash
npm install