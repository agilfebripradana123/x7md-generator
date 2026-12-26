import { prisma } from '@/lib/db/prisma'
import { decryptSecret } from '@/lib/crypto/secret'

export interface LlmRuntimeConfig {
  id: string | null
  provider: string
  model: string
  baseUrl: string
  apiKey: string
  temperature: number
  maxTokens: number
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface LlmUsage {
  promptTokens: number
  completionTokens: number
  totalTokens: number
}

export async function resolveActiveLlmConfig(): Promise<LlmRuntimeConfig> {
  const dbConfig = await prisma.llmConfig.findFirst({
    where: { isActive: true },
    orderBy: { updatedAt: 'desc' },
  })

  const params = (dbConfig?.params as Record<string, unknown> | null) ?? {}
  const baseUrl =
    (typeof params.baseUrl === 'string' && params.baseUrl) ||
    process.env.NINEROUTER_BASE_URL ||
    process.env.LLM_BASE_URL ||
    'http://127.0.0.1:20128/v1'

  const apiKeyEnvName =
    typeof params.apiKeyEnvName === 'string' && params.apiKeyEnvName
      ? params.apiKeyEnvName
      : 'NINEROUTER_API_KEY'

  const apiKey =
    (dbConfig?.encryptedApiKey ? decryptSecret(dbConfig.encryptedApiKey) : '') ||
    process.env[apiKeyEnvName] ||
    process.env.NINEROUTER_API_KEY ||
    process.env.LLM_API_KEY ||
    ''
  const temperature = typeof params.temperature === 'number' ? params.temperature : 0.3
  const maxTokens = typeof params.maxTokens === 'number' ? params.maxTokens : 4096

  return {
    id: dbConfig?.id ?? null,
    provider: dbConfig?.provider || process.env.LLM_PROVIDER || 'OPENAI_COMPATIBLE',
    model:
      dbConfig?.model ||
      process.env.NINEROUTER_DEFAULT_MODEL ||
      process.env.LLM_MODEL ||
      'bansossss',
    baseUrl: baseUrl.replace(/\/+$/, ''),
    apiKey,
    temperature,
    maxTokens,
  }
}

export async function streamChatCompletion(
  config: LlmRuntimeConfig,
  messages: ChatMessage[],
  options: {
    signal?: AbortSignal
    onChunk: (text: string) => void
  },
): Promise<{ content: string; usage: LlmUsage }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (config.apiKey) {
    headers.Authorization = `Bearer ${config.apiKey}`
  }

  const res = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers,
    signal: options.signal,
    body: JSON.stringify({
      model: config.model,
      messages,
      temperature: config.temperature,
      max_tokens: config.maxTokens,
      stream: true,
      stream_options: { include_usage: true },
    }),
  })

  if (!res.ok || !res.body) {
    const errText = await res.text().catch(() => '')
    throw new Error(
      `LLM upstream error (${res.status}): ${errText.slice(0, 300) || res.statusText}`,
    )
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let fullContent = ''
  let usage: LlmUsage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 }

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''

    for (const rawLine of lines) {
      const line = rawLine.trim()
      if (!line || !line.startsWith('data:')) continue
      const data = line.slice(5).trim()
      if (data === '[DONE]') continue

      try {
        const parsed = JSON.parse(data) as {
          choices?: Array<{ delta?: { content?: string } }>
          usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number }
        }

        const delta = parsed.choices?.[0]?.delta?.content
        if (delta) {
          fullContent += delta
          options.onChunk(delta)
        }

        if (parsed.usage) {
          usage = {
            promptTokens: parsed.usage.prompt_tokens ?? 0,
            completionTokens: parsed.usage.completion_tokens ?? 0,
            totalTokens: parsed.usage.total_tokens ?? 0,
          }
        }
      } catch {
        // Ignore malformed SSE chunk
      }
    }
  }

  return { content: fullContent, usage }
}

export async function completeChat(
  config: LlmRuntimeConfig,
  messages: ChatMessage[],
  signal?: AbortSignal,
): Promise<{ content: string; usage: LlmUsage }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (config.apiKey) {
    headers.Authorization = `Bearer ${config.apiKey}`
  }

  const res = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers,
    signal,
    body: JSON.stringify({
      model: config.model,
      messages,
      temperature: config.temperature,
      max_tokens: 1024,
      stream: false,
    }),
  })

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(
      `LLM upstream error (${res.status}): ${errText.slice(0, 300) || res.statusText}`,
    )
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>
    usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number }
  }

  return {
    content: json.choices?.[0]?.message?.content ?? '',
    usage: {
      promptTokens: json.usage?.prompt_tokens ?? 0,
      completionTokens: json.usage?.completion_tokens ?? 0,
      totalTokens: json.usage?.total_tokens ?? 0,
    },
  }
}
