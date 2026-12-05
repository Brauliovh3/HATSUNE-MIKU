import fs from 'node:fs'
import path from 'node:path'

const tmpDir = path.join(process.cwd(), 'tmp')
fs.mkdirSync(tmpDir, { recursive: true })
const envFile = path.join(process.cwd(), '.env')
if (fs.existsSync(envFile)) process.loadEnvFile(envFile)

process.env.FORCE_BOT_TMPDIR = 'true'
process.env.TMPDIR = tmpDir
process.env.TMP = tmpDir
process.env.TEMP = tmpDir
