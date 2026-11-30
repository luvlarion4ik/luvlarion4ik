import type { StudioBot } from './workflow'
import runtime from './bot-runtime.mjs?raw'

const filenames = { Telegram: 'telegram-bot.mjs', ВКонтакте: 'vk-bot.mjs', MAX: 'max-bot.mjs' }
const variables = { Telegram: 'TELEGRAM_BOT_TOKEN', ВКонтакте: 'VK_BOT_TOKEN, VK_GROUP_ID', MAX: 'MAX_BOT_TOKEN' }

export function botRuntimeSetup(channel: StudioBot['channel']) {
  const filename = filenames[channel]
  return { filename, variables: variables[channel], command: 'node ' + filename, launchCommand: 'node --env-file=.env ' + filename }
}

export function buildBotRuntime(bot: StudioBot) {
  const setup = botRuntimeSetup(bot.channel)
  const scenario: StudioBot = {
    name: bot.name.trim() || bot.channel,
    channel: bot.channel,
    welcome: bot.welcome.trim(),
    handoff: bot.handoff.trim(),
    actions: bot.actions.map(({ label, reply }) => ({ label: label.trim(), reply: reply.trim() })),
  }
  return '// СБОРКА · Node.js 22+\n' +
    '// Офлайн-проверка: ' + setup.command + ' --demo\n' +
    '// Запуск: задайте ' + setup.variables + ' в файле .env и выполните ' + setup.launchCommand + '\n\n' +
    'const scenario = JSON.parse(' + JSON.stringify(JSON.stringify(scenario)) + ')\n\n' + runtime
}
