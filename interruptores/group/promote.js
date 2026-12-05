import { participantHasJid, resolveLidToRealJid } from '../../nucleo/utils.js'

export default {
  command: ['promote'],
  category: 'grupo',
  isAdmin: true,
  botAdmin: true,
  run: async (client, m, args, usedPrefix, command) => {
    const mentioned = await m.mentionedJid
    const target = mentioned.length > 0 ? mentioned[0] : m.quoted ? await m.quoted.sender : false
    if (!target) return m.reply('💙 Menciona al usuario que deseas promover a administrador.')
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
      if (!participant) return m.reply('💙 El usuario no está en este grupo.')
      if (participant?.admin)
        return client.sendMessage(m.chat, { text: `💙 *@${who.split('@')[0]}* ya es administrador del grupo!`, mentions: [participant.id] }, { quoted: m })
      await client.groupParticipantsUpdate(m.chat, [participant.id], 'promote')
      await client.sendMessage(m.chat, { text: `💙 *@${who.split('@')[0]}* ha sido promovido a administrador del grupo!`, mentions: [participant.id] }, { quoted: m })
    } catch (e) {
      await m.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`)
    }
  },
};
