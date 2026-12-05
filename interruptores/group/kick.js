import { areSameJid, participantHasJid, resolveLidToRealJid } from '../../nucleo/utils.js'

export default {
  command: ['kick'],
  category: 'grupo',
  isAdmin: true,
  botAdmin: true,
  run: async (client, m, args, usedPrefix, command) => {
    if (!m.mentionedJid[0] && !m.quoted) {
      return m.reply('💙 Etiqueta o responde al *mensaje* de la *persona* que quieres eliminar', m, global.miku)
    }
    let user = m.mentionedJid[0] ? m.mentionedJid[0] : m.quoted.sender
    
    const realUser = await resolveLidToRealJid(user, client, m.chat)
    const groupInfo = await client.groupMetadata(m.chat)
    const ownerGroup = groupInfo.ownerPn || groupInfo.owner || m.chat.split`-`[0] + '@s.whatsapp.net'
    let participant
    for (const groupParticipant of groupInfo.participants) {
      if (await participantHasJid(groupParticipant, realUser, client, m.chat)) {
        participant = groupParticipant
        break
      }
    }
    const phone = realUser.split('@')[0]
    if (!participant) {
      return client.sendMessage(m.chat, { text: `💙 @${phone} ya no está en el grupo.`, mentions: [realUser], ...global.miku }, { quoted: m })
    }
    if (areSameJid(realUser, client.decodeJid(client.user.id))) {
      return m.reply('💙 No puedo eliminar al *bot* del grupo')
    }
    if (areSameJid(realUser, ownerGroup)) {
      return m.reply('💙 No puedo eliminar al *propietario* del grupo')
    }
    if (global.owner.some(owner => areSameJid(realUser, `${owner}@s.whatsapp.net`))) {
      return m.reply('💙 No puedo eliminar al *propietario* del bot')
    }
    if (participant.admin) {
      return m.reply('💙 No puedo eliminar a un *administrador* del grupo')
    }
    try {
      await client.groupParticipantsUpdate(m.chat, [participant.id], 'remove')
      await client.sendMessage(m.chat, { text: `💙 @${phone} eliminado correctamente`, mentions: [realUser], ...global.miku }, { quoted: m })
    } catch (e) {
      if (e.message === 'forbidden' || e.message?.includes('forbidden')) {
        return m.reply('💙 No tengo *permisos* para eliminar a este usuario', m, global.miku)
      }
      return m.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`)
    }
  },
};
