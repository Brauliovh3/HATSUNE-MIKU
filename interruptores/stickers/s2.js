import fs from 'fs'
import path from 'path'
import { randomUUID } from 'crypto'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { lookup } from 'node:dns/promises'
import { get as httpGet } from 'node:http'
import { get as httpsGet } from 'node:https'
import { isIP } from 'node:net'
import exif from '../../nucleo/exif.js'

const { writeExif } = exif
const run = promisify(execFile)
const TMP_DIR = path.join(process.cwd(), 'tmp')
const MAX_VIDEO_SECONDS = 16
const MAX_AUDIO_SECONDS = 16
const MAX_DOWNLOAD_BYTES = 50 * 1024 * 1024

const MAX_WEBP_BYTES = 1000 * 1024
const FFPROBE_TIMEOUT_MS = 15_000
const FFMPEG_TIMEOUT_MS = 60_000
const DOWNLOAD_TIMEOUT_MS = 30_000
const MAX_CONCURRENT_JOBS = 1

let activeJobs = 0
const waitingJobs = []

function acquireSlot() {
  if (activeJobs < MAX_CONCURRENT_JOBS) {
    activeJobs++
    return Promise.resolve()
  }
  return new Promise((resolve) => waitingJobs.push(resolve))
}

function releaseSlot() {
  const next = waitingJobs.shift()
  if (next) next()
  else activeJobs--
}

async function withTimeout(value, ms, message) {
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms)
  })
  try {
    return await Promise.race([Promise.resolve(value), timeout])
  } finally {
    clearTimeout(timer)
  }
}

const execOptions = (timeout = FFMPEG_TIMEOUT_MS) => ({ timeout, maxBuffer: 1024 * 1024 })


const F_AUDIO_STICKER = 134 
const F_MSG_STICKER = 26 
const F_STICKER_AUDIO = 26 

const mikuTag = () => {
  const g = globalThis.miku
  if (typeof g === 'string' && g.trim()) return g
  if (g && typeof g === 'object') return g.name || g.nombre || g.title || '💙 HATSUNE MIKU 💙'
  return '💙 HATSUNE MIKU 💙'
}

const mikuMsg = (body) => `${mikuTag()}\n\n${body}`

async function hasAudio(file) {
  try {
    const { stdout } = await run('ffprobe', [
      '-v', 'error',
      '-select_streams', 'a',
      '-show_entries', 'stream=codec_type',
      '-of', 'csv=p=0',
      file,
    ], execOptions(FFPROBE_TIMEOUT_MS))
    return stdout.trim().length > 0
  } catch {
    return false
  }
}

async function getDuration(file) {
  try {
    const { stdout } = await run('ffprobe', [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'csv=p=0',
      file,
    ], execOptions(FFPROBE_TIMEOUT_MS))
    const d = parseFloat(stdout)
    return Number.isFinite(d) ? d : 0
  } catch {
    return 0
  }
}


async function extractAudio(videoPath, outPath, seconds = MAX_AUDIO_SECONDS) {
  await run('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-nostdin',
    '-y', '-threads', '2',
    '-i', videoPath,
    '-vn',
    '-t', String(seconds),
    '-c:a', 'libopus',
    '-b:a', '64k',
    '-vbr', 'on',
    '-compression_level', '6',
    '-frame_duration', '20',
    '-avoid_negative_ts', 'make_zero',
    outPath,
  ], execOptions())
}


async function encodeWebp(input, output, seconds, t) {
  await run('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-nostdin',
    '-y', '-threads', '2',
    '-i', input,
    '-t', Math.max(1, seconds).toFixed(2),
    '-an',
    '-vf', `fps=${t.fps},scale=${t.size}:${t.size}:force_original_aspect_ratio=increase,crop=${t.size}:${t.size}`,
    '-loop', '0',
    '-c:v', 'libwebp',
    '-quality', String(t.q),
    '-compression_level', '6',
    output,
  ], execOptions())
  const { size } = await fs.promises.stat(output)
  return size
}

async function makeStickerWebp(input, output, seconds) {
  const tries = [
    { fps: 18, q: 50, size: 384 },
    { fps: 16, q: 40, size: 384 },
    { fps: 14, q: 32, size: 384 },
    { fps: 12, q: 25, size: 320 },
    { fps: 10, q: 18, size: 320 },
    { fps: 8, q: 15, size: 256 },
  ]
  for (const t of tries) {
    const size = await encodeWebp(input, output, seconds, t)
    if (size <= MAX_WEBP_BYTES) return { size: t.size, seconds }
  }


  const emergency = [
    { fps: 8, q: 12, size: 240 },
    { fps: 6, q: 10, size: 224 },
    { fps: 5, q: 8, size: 192 },
    { fps: 4, q: 6, size: 160 },
  ]
  for (const t of emergency) {
    let dur = seconds
    for (let intento = 0; intento < 4; intento++) {
      const size = await encodeWebp(input, output, dur, t)
      if (size <= MAX_WEBP_BYTES) return { size: t.size, seconds: dur }
      dur = Math.max(2, dur * 0.7)
    }
  }

  const size = await encodeWebp(input, output, 2, { fps: 4, q: 5, size: 128 })
  if (size > MAX_WEBP_BYTES) throw new Error('No pude comprimir el sticker por debajo de 1 MB')
  console.warn(`[S2] WebP de emergencia: ${(size / 1024).toFixed(0)} KB`)
  return { size: 128, seconds: 2 }
}



let baileysMod = null
async function loadBaileys() {
  if (baileysMod) return baileysMod
  for (const name of ['@whiskeysockets/baileys', 'baileys', '@adiwajshing/baileys']) {
    try {
      const mod = await import(name)
      const b = mod.proto ? mod : mod.default || mod
      if (b?.proto && b?.prepareWAMessageMedia) {
        baileysMod = b
        return b
      }
    } catch {}
  }
  return null
}


let encodePatched = false
function patchEncode(proto) {
  if (encodePatched) return
  const orig = proto.Message.encode.bind(proto.Message)
  proto.Message.encode = (msg, writer) => {
    const w = orig(msg, writer)
    if (msg && msg.__raw) {
      for (const [field, buf] of msg.__raw) w.uint32((field << 3) | 2).bytes(buf)
    }
    return w
  }
  encodePatched = true
}


async function brandWebp(webpPath, pack, author) {
  let webp = await fs.promises.readFile(webpPath)
  let exifPath = null
  try {
    exifPath = await writeExif(
      { mimetype: 'webp', data: webp },
      { packname: pack, author, categories: [''] },
    )
    if (exifPath) webp = await fs.promises.readFile(exifPath)
  } catch (e) {
    console.warn('[S2] No se pudo grabar la marca en el WebP:', e?.message || e)
  } finally {
    if (exifPath) {
      try { await fs.promises.unlink(exifPath) } catch {}
    }
  }
  return webp
}

function buildAudioStickerRaw(proto, stickerMessage, audioMessage) {
  
  const audioBytes = proto.Message.AudioMessage.encode(audioMessage).finish()
  const sw = proto.Message.StickerMessage.encode(stickerMessage)
  sw.uint32((F_STICKER_AUDIO << 3) | 2).bytes(audioBytes)
  const stickerBytes = sw.finish()


  const iw = proto.Message.encode({})
  iw.uint32((F_MSG_STICKER << 3) | 2).bytes(stickerBytes)
  const innerBytes = iw.finish()


  const fw = proto.Message.encode({})
  fw.uint32((1 << 3) | 2).bytes(innerBytes)
  const futureBytes = fw.finish()

  return { __raw: [[F_AUDIO_STICKER, futureBytes]] }
}

async function sendNativeSoundSticker(client, m, videoPath, audioPath, webpPath, pack, author) {
  const b = await loadBaileys()
  if (!b) throw new Error('No pude cargar Baileys')
  patchEncode(b.proto)

  let dur = Math.min((await getDuration(videoPath)) || MAX_AUDIO_SECONDS, MAX_AUDIO_SECONDS)
  const sticker = await makeStickerWebp(videoPath, webpPath, dur)
  const stickerSize = sticker.size
  dur = sticker.seconds
  await extractAudio(videoPath, audioPath, dur)

  const webp = await brandWebp(webpPath, pack, author)
  const ogg = await fs.promises.readFile(audioPath)
  if (!ogg.length) throw new Error('Audio vacío')

  const upload = { upload: client.waUploadToServer }
  const st = await b.prepareWAMessageMedia(
    { sticker: webp, isAnimated: true, width: stickerSize, height: stickerSize },
    upload,
  )
  if (st?.stickerMessage) {
    st.stickerMessage.packName = pack
    st.stickerMessage.author = author
  }
  const au = await b.prepareWAMessageMedia(
    { audio: ogg, mimetype: 'audio/ogg; codecs=opus', seconds: Math.ceil(dur) },
    upload,
  )

  const raw = buildAudioStickerRaw(b.proto, st.stickerMessage, au.audioMessage)
  const id = await client.relayMessage(m.chat, raw, {})
  console.log('[S2] Sticker con sonido enviado:', id)
}



const isUrl = (text) =>
  /^https?:\/\/\S+\.(mp4|mov|avi|mkv|webm)(\?\S*)?$/i.test(text)

function isPublicAddress(address) {
  const family = isIP(address)
  if (family === 4) {
    const [a, b, c] = address.split('.').map(Number)
    return !(
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 0 || b === 2 || b === 168 || (b === 88 && c === 99))) ||
      (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
      (a === 203 && b === 0 && c === 113)
    )
  }
  if (family !== 6) return false

  const normalized = address.toLowerCase()
  const firstWord = parseInt(normalized.split(':')[0] || '0', 16)
  return normalized !== '::' && normalized !== '::1' &&
    firstWord >= 0x2000 && firstWord <= 0x3fff &&
    !normalized.startsWith('2001:db8:') && !normalized.startsWith('::ffff:')
}

async function downloadVideoUrl(input, redirects = 0, deadline = Date.now() + DOWNLOAD_TIMEOUT_MS) {
  const target = input instanceof URL ? input : new URL(input)
  if (!['http:', 'https:'].includes(target.protocol) || target.username || target.password) {
    throw new Error('URL no permitida')
  }

  const hostname = target.hostname.replace(/^\[|\]$/g, '')
  const family = isIP(hostname)
  const addresses = family
    ? [{ address: hostname, family }]
    : await withTimeout(lookup(hostname, { all: true, verbatim: true }), Math.max(1, deadline - Date.now()), 'La resolución de la URL tardó demasiado')
  if (!addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) {
    throw new Error('URL no permitida: el servidor debe ser público')
  }

  const address = addresses[0]
  const transport = target.protocol === 'https:' ? httpsGet : httpGet
  const remainingMs = deadline - Date.now()
  if (remainingMs <= 0) throw new Error('La descarga tardó demasiado')

  return new Promise((resolve, reject) => {
    let settled = false
    let receivedBytes = 0
    const chunks = []
    let timer
    const finishError = (error) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      reject(error)
    }

    const request = transport(target, {
      lookup: (_host, options, callback) => {
        if (options?.all) callback(null, [address])
        else callback(null, address.address, address.family)
      },
      headers: { 'user-agent': 'Mikucore sticker converter' },
    }, (response) => {
      const status = response.statusCode || 0
      if ([301, 302, 303, 307, 308].includes(status)) {
        const location = response.headers.location
        response.destroy()
        if (!location || redirects >= 3) {
          finishError(new Error('La URL excedió los redireccionamientos permitidos'))
          return
        }
        settled = true
        clearTimeout(timer)
        downloadVideoUrl(new URL(location, target), redirects + 1, deadline).then(resolve, reject)
        return
      }
      if (status < 200 || status >= 300) {
        response.resume()
        finishError(new Error(`La URL respondió con estado HTTP ${status}`))
        return
      }

      const declaredBytes = Number(response.headers['content-length'] || 0)
      if (declaredBytes > MAX_DOWNLOAD_BYTES) {
        response.destroy()
        finishError(new Error('El video es demasiado grande para procesarlo'))
        return
      }

      response.on('data', (chunk) => {
        receivedBytes += chunk.length
        if (receivedBytes > MAX_DOWNLOAD_BYTES) {
          response.destroy()
          finishError(new Error('El video es demasiado grande para procesarlo'))
          return
        }
        chunks.push(chunk)
      })
      response.on('end', () => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        resolve(Buffer.concat(chunks, receivedBytes))
      })
      response.on('error', finishError)
    })

    timer = setTimeout(() => request.destroy(new Error('La descarga tardó demasiado')), remainingMs)
    request.setTimeout(remainingMs, () => request.destroy(new Error('La descarga tardó demasiado')))
    request.on('error', finishError)
  })
}

export default {
  command: ['sticker2', 's2'],
  category: 'stickers',
  run: async (client, m, args, usedPrefix, command) => {
    const tmpFiles = []
    let slotHeld = false
    const react = (emoji) => {
      try { m.react?.(emoji)?.catch?.(() => {}) } catch {}
    }
    const fail = (text) => {
      react('❌')
      return client.reply(m.chat, mikuMsg(text), m)
    }
    try {
      await fs.promises.mkdir(TMP_DIR, { recursive: true })

      if (args[0] === '-help') {
        return client.reply(
          m.chat,
          mikuMsg(
            `🎤 *${usedPrefix + command}* • Sticker con audio\n\n` +
              `🎬 Responde a un video con el comando y Miku crea tu sticker animado.\n` +
              `⚡ El sticker animado usa la duración completa del video (hasta ${MAX_VIDEO_SECONDS}s) con fluidez moderada.\n` +
              `🎧 El audio va incrustado en el sticker de WhatsApp, sin audio aparte.\n` +
              `📱 Si tu WhatsApp no reproduce el sonido, usa *${usedPrefix + command} -sep* para recibir sticker + audio suelto.\n\n` +
              `💠 *Ejemplo:* ${usedPrefix + command} Pack • Autor\n` +
              `🔗 También funciona con una URL directa a un video (mp4, mov, webm...)`,
          ),
          m,
        )
      }

      react('⏳')
      const quoted = m.quoted ? m.quoted : m
      const quotedMsg = quoted.msg || quoted
      const mime =
        quotedMsg.mimetype ||
        quoted.mimetype ||
        quotedMsg.videoMessage?.mimetype ||
        quoted.message?.videoMessage?.mimetype ||
        ''

      const user = globalThis.db.data.users[m.sender] || {}
      const name = user.name || m.pushName || m.sender.split('@')[0]
      const texto1 = user.metadatos || `🩵HATSUNE MIKU🩵`
      const texto2 = user.metadatos2 || `@${name}`

      
      const sendSeparateAudio = args.some((a) => ['-sep', '-audio', '-split'].includes(a))

      let urlArg = null
      const argsWithoutUrl = []
      for (const arg of args) {
        if (isUrl(arg)) urlArg = arg
        else argsWithoutUrl.push(arg)
      }
      const filteredText = argsWithoutUrl.join(' ').replace(/-\w+/g, '').trim()
      const marca = filteredText.split(/[\u2022|]/).map((p) => p.trim())
      const pack = marca[0] || texto1
      const author = marca.length > 1 ? marca[1] : texto2

  
      await acquireSlot()
      slotHeld = true

      let buffer
      if (/video/.test(mime)) {
        const declaredSize = Number(quotedMsg.fileLength || quoted.fileLength || 0)
        if (declaredSize > MAX_DOWNLOAD_BYTES) {
          return fail('📦 El video es demasiado grande para procesarlo. Envía uno más ligero.')
        }
        buffer = await withTimeout(quoted.download(), DOWNLOAD_TIMEOUT_MS, 'La descarga tardó demasiado')
      } else if (urlArg) {
        try {
          buffer = await downloadVideoUrl(urlArg)
        } catch (error) {
          if (/URL no permitida/i.test(error.message)) {
            return fail('🔒 Solo puedo descargar videos desde URLs públicas y seguras.')
          }
          if (/demasiado grande/i.test(error.message)) {
            return fail('📦 El video es demasiado grande para procesarlo. Envía uno más ligero.')
          }
          throw error
        }
      } else {
        return fail(
          `🩵 Responde a un *video* con *${usedPrefix + command}* para crear un sticker con audio.\n` +
            `⏱️ Máximo ${MAX_VIDEO_SECONDS} segundos (recomendado: menos de 1 MB).\n` +
            `> Usa *${usedPrefix + command} -help* para ver cómo funciona`,
        )
      }

      if (!buffer?.length) {
        return fail('💔 No pude descargar el video. Vuelve a enviarlo, por favor.')
      }
      if (buffer.length >= MAX_DOWNLOAD_BYTES) {
        return fail('📦 El video es demasiado grande para procesarlo. Envía uno más ligero.')
      }

      const stamp = `${Date.now()}-${randomUUID()}`
      const videoPath = path.join(TMP_DIR, `s2-${stamp}.mp4`)
      const audioPath = path.join(TMP_DIR, `s2-${stamp}.ogg`)
      const webpPath = path.join(TMP_DIR, `s2-${stamp}.webp`)
      tmpFiles.push(videoPath, audioPath, webpPath)
      await fs.promises.writeFile(videoPath, buffer)

  
      const realSize = (await fs.promises.stat(videoPath)).size
      const realSeconds = await getDuration(videoPath)
      if (realSeconds > 0 && realSeconds > MAX_VIDEO_SECONDS + 0.5) {
        return fail(
          `⏳ Video detectado: *${realSeconds.toFixed(1)}s* (${(realSize / 1024 / 1024).toFixed(2)} MB).\n` +
            `Miku acepta hasta *${MAX_VIDEO_SECONDS} segundos*.`,
        )
      }

      react('🔄')
      const audioOk = await hasAudio(videoPath)

      
      if (audioOk) {
        try {
          await sendNativeSoundSticker(client, m, videoPath, audioPath, webpPath, pack, author)
          if (sendSeparateAudio) {
            try {
              const audioBuffer = await fs.promises.readFile(audioPath)
              if (audioBuffer.length > 0) {
                await client.sendMessage(
                  m.chat,
                  { audio: audioBuffer, mimetype: 'audio/ogg; codecs=opus', ptt: false },
                  { quoted: m },
                )
              }
            } catch (e) {
              console.warn('[S2] No se pudo enviar el audio suelto:', e?.message || e)
            }
          }
          react('✅')
          return
        } catch (e) {
          console.warn('[S2] Sticker con sonido nativo falló, uso respaldo:', e?.message || e)
        }
      }

     
      let webpSeconds = Math.min(realSeconds || MAX_AUDIO_SECONDS, MAX_AUDIO_SECONDS)
      const webpTooBig = fs.existsSync(webpPath) &&
        (await fs.promises.stat(webpPath)).size > MAX_WEBP_BYTES
      if (!fs.existsSync(webpPath) || webpTooBig) {
        const sticker = await makeStickerWebp(videoPath, webpPath, webpSeconds)
        webpSeconds = sticker.seconds
      }
      const stickerBuffer = await brandWebp(webpPath, pack, author)
      const sentSticker = await client.sendMessage(
        m.chat,
        { sticker: stickerBuffer, packname: pack, author },
        { quoted: m },
      )

      if (audioOk) {
        try {
          await extractAudio(videoPath, audioPath, webpSeconds)
          const audioBuffer = await fs.promises.readFile(audioPath)
          if (audioBuffer.length > 0) {
            await client.sendMessage(
              m.chat,
              { audio: audioBuffer, mimetype: 'audio/ogg; codecs=opus', ptt: false },
              { quoted: sentSticker?.key ? sentSticker : m },
            )
          }
        } catch (e) {
          console.warn('[S2] No se pudo extraer/enviar el audio:', e?.message || e)
          await client.reply(
            m.chat,
            mikuMsg('🎧 Tu sticker está listo, pero no pude extraer el audio del video.'),
            m,
          )
        }
      } else {
        await client.reply(
          m.chat,
          mikuMsg('🔇 Ese video no tiene sonido, así que solo creé el sticker.'),
          m,
        )
      }
      react('✅')
} catch (e) {
        react('❌')
        console.error('[S2] Error:', e)
        return m.reply(globalThis.msgglobal || mikuMsg('💔 Ocurrió un error al crear el sticker.'))
      } finally {
        if (slotHeld) releaseSlot()
       
        setTimeout(() => {
          for (const f of tmpFiles) {
            fs.promises.unlink(f).catch(() => {})
          }
        }, 2000)
      }
    },
  }