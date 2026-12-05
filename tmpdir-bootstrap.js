import fs from 'node:fs'
import path from 'node:path'
import './nucleo/system/env.js'

const tmpDir = path.join(process.cwd(), 'tmp')
fs.mkdirSync(tmpDir, { recursive: true })

process.env.FORCE_BOT_TMPDIR = 'true'
process.env.TMPDIR = tmpDir
process.env.TMP = tmpDir
process.env.TEMP = tmpDir
