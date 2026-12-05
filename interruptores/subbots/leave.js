export default {
  command: ['leave'],
  category: 'socket',
  run: async (client, m, args, usedPrefix, command) => {
    if (!m.isOwner) return m.reply(mess.socket)
    const groupId = args[0] || m.chat
    try {
      await client.groupLeave(groupId)
    } catch (e) {
      return m.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`)
    }
  },
};
