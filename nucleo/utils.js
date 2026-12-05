const groupMetadataCache = new Map()
const lidCache           = new Map()
const pendingMetadataRequests = new Map()
const metadataTTL = 5 * 60 * 1000
const MAX_CACHE_SIZE = 500   

function getCachedMetadata(groupChatId) {
  const cached = groupMetadataCache.get(groupChatId)
  if (!cached || Date.now() - cached.timestamp > metadataTTL) return undefined
  return cached.metadata
}

function normalizeToJid(phone) {
  if (!phone) return null
  const value = String(phone).split('@')[0].split(':')[0]
  const base = value.replace(/\D/g, '')
  return base ? `${base}@s.whatsapp.net` : null
}

export function normalizeJid(jid) {
  const value = String(jid || '').trim()
  if (!value) return ''

  const at = value.lastIndexOf('@')
  if (at === -1) return normalizeToJid(value) || ''

  const user = value.slice(0, at).split(':')[0]
  const server = value.slice(at + 1)
  if (server === 's.whatsapp.net' || server === 'c.us' || server === 'hosted') {
    return normalizeToJid(user) || ''
  }
  return `${user}@${server}`
}

export function areSameJid(left, right) {
  const normalizedLeft = normalizeJid(left)
  return Boolean(normalizedLeft) && normalizedLeft === normalizeJid(right)
}

export async function getGroupMetadata(client, jid) {
  if (!jid?.endsWith('@g.us')) return null

  const cached = getCachedMetadata(jid)
  if (cached !== undefined) return cached

  if (pendingMetadataRequests.has(jid)) {
    return pendingMetadataRequests.get(jid)
  }


  const fetchMetadata = async () => {
    for (let i = 0; i < 2; i++) {
      try {
        const metadata = await Promise.race([
          client.groupMetadata(jid),
          new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 8000))
        ])
        if (metadata) return metadata
      } catch (e) {
        await new Promise(r => setTimeout(r, 1000)) // Espera 1s y reintenta
      }
    }
    return null
  }

  const request = fetchMetadata()
  pendingMetadataRequests.set(jid, request)

  const metadata = await request
  pendingMetadataRequests.delete(jid)
  
  if (metadata) {
    groupMetadataCache.set(jid, { metadata, timestamp: Date.now() })
  }

  return metadata
}

export function invalidateGroupCache(jid) {
  groupMetadataCache.delete(jid)
}

export function pruneGroupCache() {
  const now = Date.now()
  let deleted = 0
  for (const [jid, entry] of groupMetadataCache) {
    if (now - entry.timestamp > metadataTTL) {
      groupMetadataCache.delete(jid)
      deleted++
    }
  }

  if (groupMetadataCache.size > MAX_CACHE_SIZE) {
    const entries = Array.from(groupMetadataCache.entries())
    const toDelete = entries.length - MAX_CACHE_SIZE
    for (let i = 0; i < toDelete; i++) {
      groupMetadataCache.delete(entries[i][0])
    }
  }

  if (lidCache.size > 1000) lidCache.clear()
}

export async function resolveLidToRealJid(lid, client, groupChatId) {
  const input = lid?.toString().trim()
  if (!input) return input

  const normalizedInput = normalizeJid(input)
  if (normalizedInput.endsWith('@s.whatsapp.net')) return normalizedInput

  if (lidCache.has(input)) return lidCache.get(input)

  const lookupPhoneNumber = async () => {
    const mapped = await client?.signalRepository?.lidMapping?.getPNForLID?.(input)
    return normalizeToJid(mapped)
  }

  let phone = await lookupPhoneNumber()
  if (phone) {
    lidCache.set(input, phone)
    return phone
  }

  if (groupChatId?.endsWith('@g.us')) {
    const metadata = await getGroupMetadata(client, groupChatId)
    for (const participant of metadata?.participants || []) {
      const aliases = [participant?.id, participant?.jid, participant?.lid].filter(Boolean)
      if (!aliases.some(alias => areSameJid(alias, input))) continue

      phone = normalizeToJid(participant.phoneNumber)
        || (participant.id && !/@(?:hosted\.)?lid$/.test(participant.id)
          ? normalizeToJid(participant.id)
          : null)
      if (phone) {
        lidCache.set(input, phone)
        return phone
      }
    }

    phone = await lookupPhoneNumber()
    if (phone) {
      lidCache.set(input, phone)
      return phone
    }
  }

  return input
}

export async function participantHasJid(participant, jid, client, groupChatId) {
  const aliases = [
    participant?.phoneNumber,
    participant?.jid,
    participant?.id,
    participant?.lid,
  ].filter(Boolean)

  if (aliases.some(alias => areSameJid(alias, jid))) return true

  for (const alias of aliases) {
    if (!/@(?:hosted\.)?lid$/.test(String(alias))) continue
    const resolved = await resolveLidToRealJid(alias, client, groupChatId)
    if (areSameJid(resolved, jid)) return true
  }

  return false
}

export async function isPrimaryBotForGroup(client, chat, groupChatId) {
  const currentId = client?.user?.id || client?.user?.lid || client?.userId
  const currentJid = await resolveLidToRealJid(currentId, client, groupChatId)
  if (!currentJid) return true

  const connections = [...new Set([...(global.conns || []), global.client, client].filter(Boolean))]
  const activeConnections = connections.filter(sock => sock?.isInit && sock.user)
  if (client?.user && !activeConnections.includes(client)) activeConnections.push(client)

  const candidates = []
  for (const sock of activeConnections) {
    const rawIds = [sock.user?.id, sock.user?.lid, sock.userId].filter(Boolean)
    const jid = await resolveLidToRealJid(rawIds[0], client, groupChatId)
    if (!jid) continue

    const aliases = [...new Set([jid, ...rawIds.map(normalizeJid)].filter(Boolean))]
    candidates.push({ sock, jid, aliases })
  }

  const metadata = await getGroupMetadata(client, groupChatId)
  let presentCandidates = []
  if (Array.isArray(metadata?.participants)) {
    const participantJids = new Set(metadata.participants.flatMap(participant =>
      [participant?.phoneNumber, participant?.jid, participant?.id, participant?.lid]
        .filter(Boolean)
        .map(normalizeJid)
    ))
    presentCandidates = candidates.filter(candidate =>
      candidate.aliases.some(alias => participantJids.has(alias))
    )

    if (!presentCandidates.some(candidate => areSameJid(candidate.jid, currentJid))) {
      const currentAliases = [client.user?.id, client.user?.lid, client.userId]
        .filter(Boolean)
        .map(normalizeJid)
      presentCandidates.push({ sock: client, jid: currentJid, aliases: currentAliases })
    }
  } else {
    presentCandidates = candidates
  }

  const configuredPrimary = chat?.primaryBot
    ? await resolveLidToRealJid(chat.primaryBot, client, groupChatId)
    : null
  const configuredCandidate = presentCandidates.find(candidate =>
    configuredPrimary && areSameJid(candidate.jid, configuredPrimary)
  )

  const mainJid = global.client
    ? await resolveLidToRealJid(
      global.client.user?.id || global.client.user?.lid || global.client.userId,
      client,
      groupChatId
    )
    : null
  const mainCandidate = presentCandidates.find(candidate =>
    mainJid && areSameJid(candidate.jid, mainJid)
  )

  const selected = configuredCandidate
    || mainCandidate
    || [...presentCandidates].sort((a, b) => a.jid.localeCompare(b.jid))[0]

  return selected ? areSameJid(selected.jid, currentJid) : true
}
