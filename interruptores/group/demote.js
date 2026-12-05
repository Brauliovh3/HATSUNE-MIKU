import { areSameJid, participantHasJid, resolveLidToRealJid } from '../../nucleo/utils.js'

export default {
  command: ['demote'],
  category: 'grupo',
  isAdmin: true,
  botAdmin: true,
  run: async (client, m, args, usedPrefix, command) => {
    const mentioned = await m.mentionedJid
    const target = mentioned.length > 0 ? mentioned[0] : m.quoted ? await m.quoted.sender : false
    if (!target) return m.reply('💙 Menciona al usuario que deseas degradar de administrador.')
    try {
      const who = await resolveLidToRealJid(target, client, m.chat)
      const groupMetadata = await client.groupMetadata(m.chat)
      let participant
      for (const groupParticipant of groupMetadata.participants) {
        if (await participantHasJid(groupParticipant, who, client, m.chat)) {
          participant = groupParticipant
          break
        }
      }
      if (!participant?.admin) return client.sendMessage(m.chat, { text: `💙 *@${who.split('@')[0]}* no es administrador del grupo!`, mentions: [who] }, { quoted: m },)
      if (areSameJid(who, groupMetadata.owner) || areSameJid(who, groupMetadata.ownerPn)) return m.reply('💙 No puedes degradar al creador del grupo de administrador.')
      if (areSameJid(who, client.user?.id || client.user?.lid)) return m.reply('💙 No puedes degradar al bot de administrador.')
      await client.groupParticipantsUpdate(m.chat, [participant.id], 'demote')
      await client.sendMessage(m.chat, { text: `💙 *@${who.split('@')[0]}* ha sido degradado de administrador del grupo!`, mentions: [participant.id] }, { quoted: m })
    } catch (e) {
      await m.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`)
    }
  },
};