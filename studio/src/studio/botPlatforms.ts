import type { StudioBot } from './workflow'

export const botPlatforms = {
  telegram: { name: 'Telegram', channel: 'Telegram', label: 'Бот Telegram' },
  vk: { name: 'VK', channel: 'ВКонтакте', label: 'Бот VK' },
  max: { name: 'MAX', channel: 'MAX', label: 'Бот MAX' },
} as const satisfies Record<string, { name: string; channel: StudioBot['channel']; label: string }>

export type BotPlatform = keyof typeof botPlatforms
export type StarterProduct = 'site' | BotPlatform
export type GeneratedBot = { name: string; greeting: string; steps: { id: string; label: string; reply: string }[] }

export function isBotPlatform(value: unknown): value is BotPlatform {
  return typeof value === 'string' && Object.hasOwn(botPlatforms, value)
}
