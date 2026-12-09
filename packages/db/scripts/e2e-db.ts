// Used by scripts/e2e.mjs: a temporary database with the sample menu and a test
// owner. It ignores the .env file on purpose and stops when its input closes.
import { randomBytes } from 'node:crypto'
import { MongoMemoryReplSet } from 'mongodb-memory-server-core'
import { closeDb, ensureIndexes, saveOwner, seedCatalog } from '../src'

const server = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
process.env.MONGODB_URI = server.getUri()
process.env.MONGODB_DB = 'crumbini_e2e'

const owner = {
  email: 'owner@e2e.example',
  password: randomBytes(18).toString('base64url'),
}
await ensureIndexes()
await seedCatalog()
await saveOwner(owner.email, owner.password)
await closeDb()
const { MONGODB_URI: uri, MONGODB_DB: db } = process.env
console.log(`E2E ${JSON.stringify({ uri, db, owner })}`)

const stop = () => void server.stop().finally(() => process.exit(0))
process.stdin.on('end', stop).on('close', stop).resume()
process.once('SIGINT', stop)
process.once('SIGTERM', stop)
