import { areSameJid, invalidateGroupCache, normalizeJid, participantHasJid, resolveLidToRealJid } from "../../nucleo/utils.js"

const getAllowedBots = () => [...new Set(
  (global.conns || [])
    .filter(bot => bot?.isInit)
    .map(bot => bot.user?.id || bot.user?.lid || bot.userId)
    .filter(Boolean)
)]

export default {
  command: ['setprimary'],
  category: 'grupo',
  isAdmin: true,
  run: async (client, m, args, usedPrefix, command) => {
    try {
      const chat = global.db.data.chats[m.chat]
      const mentioned = Array.isArray(m.mentionedJid) ? m.mentionedJid : []
      const who2 = mentioned.length > 0 ? mentioned[0] : m.quoted?.sender || false
      if (!who2) {
        return client.reply(m.chat, `💙 Por favor menciona un bot para convertirlo en primario.`, m, global.miku)
      }
      const who = await resolveLidToRealJid(who2, client, m.chat)
      const allowedBots = await Promise.all(getAllowedBots().map(bot =>
        resolveLidToRealJid(bot, client, m.chat)
      ))
      if (!allowedBots.some(bot => areSameJid(bot, who))) {
        return client.reply(m.chat, `💙 El usuario mencionado no es una instancia de Sub-Bot.`, m, global.miku)
      }
      const groupMetadata = m.isGroup ? await client.groupMetadata(m.chat).catch(() => null) : null
      let isParticipant = false
      for (const participant of groupMetadata?.participants || []) {
        if (await participantHasJid(participant, who, client, m.chat)) {
          isParticipant = true
          break
        }
      }
      if (!isParticipant) {
        return client.reply(m.chat, ` El bot mencionado no está presente en este grupo.`, m, global.miku)
      }
      if (areSameJid(chat.primaryBot, who)) {
        return client.reply(m.chat, ` @${who.split('@')[0]} ya es el Bot principal del Grupo.`, m, global.miku, { mentions: [who] })
      }
      chat.primaryBot = normalizeJid(who)
      invalidateGroupCache(m.chat)
      await client.reply(m.chat, ` Se ha establecido a @${who.split('@')[0]} como bot primario de este grupo.
> Ahora todos los comandos de este grupo serán ejecutados por @${who.split('@')[0]}.`, m, global.miku, { mentions: [who] })
    } catch (e) {
      console.error(e)
      await m.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`, null, global.miku)
    }
  },
};
