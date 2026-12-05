import fs from 'node:fs'
import path from 'node:path'

const envFile = path.join(process.cwd(), '.env')
if (fs.existsSync(envFile)) process.loadEnvFile(envFile)
