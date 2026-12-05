import fetch from 'node-fetch'
import { alyaCoreUrl, sanitizeAlyaCoreError } from '../../nucleo/system/alyacore.js'

async function getBoobsImage(category) {
  try {
    const response = await fetch(alyaCoreUrl('/nsfw/image', { cat: category }), {
      headers: {
        'User-Agent': 'Mozilla/5.0',
        'Accept': 'image/*,text/plain'
      }
    })
    
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    
    const contentType = response.headers.get('content-type') || ''
    

    if (contentType.includes('image')) {
      const buffer = Buffer.from(await response.arrayBuffer())
      if (buffer.length < 1000) throw new Error('Imagen vacía')
      return { type: 'buffer', data: buffer }
    }
    
   
    const text = await response.text()
    if (text.startsWith('http')) {
      return { type: 'url', data: text.trim() }
    }
    
    throw new Error('Formato de respuesta no válido')
  } catch (error) {
    console.error(`[AlyaBoobs] Error:`, sanitizeAlyaCoreError(error))
    return null
  }
}

export default {
  command: ['boobs', 'tetas', 'bigboobs', 'bigtetas'],
  category: 'nsfw',
  nsfw: true,
  run: async (client, m, args, usedPrefix, command) => {
    try {
      const categoryMap = {
        'boobs': 'boobs',
        'tetas': 'boobs',
        'bigboobs': 'bigboobs',
        'bigtetas': 'bigboobs'
      }
      
      const category = categoryMap[command]
      const displayName = category === 'boobs' ? 'BOOBS' : 'BIG BOOBS'
      
      await m.react('🔞')
      
      const image = await getBoobsImage(category)
      
      if (!image) {
        await m.react('❌')
        return m.reply(`❌ No se pudo obtener la imagen de *${displayName}*\n\nInténtalo de nuevo más tarde.`)
      }
      
      await client.sendMessage(m.chat, {
        image: image.type === 'buffer' ? image.data : { url: image.data },
        caption: `🔞 *${displayName}*\n\n💙 Solicitado por: @${m.sender.split('@')[0]}`,
        mentions: [m.sender]
      }, { quoted: m })
      
      await m.react('✅')
      
    } catch (error) {
      const safeError = sanitizeAlyaCoreError(error)
      console.error('[AlyaBoobs] Error:', safeError)
      await m.react('❌')
      m.reply(`❌ Error: ${safeError}`)
    }
  }
}
