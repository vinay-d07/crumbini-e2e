// Deletes every order. This cannot be undone.
//   npm run orders:clear                                 shows what would be deleted
//   npm run orders:clear -- --confirm=<database name>    deletes it
import { closeDb, getDb } from '../src'
import { collections } from '../src/collections'
import { explain, loadEnv } from './env'

loadEnv()
try {
  const { databaseName } = await getDb()
  const { orders } = await collections()
  console.log(`Database: ${databaseName}`)

  const groups = await orders
    .aggregate<{ _id: string; count: number }>([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ])
    .toArray()
  for (const { _id, count } of groups) console.log(`  ${_id}: ${count}`)
  console.log(`Orders: ${groups.reduce((sum, group) => sum + group.count, 0)}`)

  // The name must match, so a command meant for one database cannot empty another.
  const confirm = process.argv.find((arg) => arg.startsWith('--confirm='))?.slice('--confirm='.length)
  if (confirm === undefined) {
    console.log(`Nothing was deleted. To delete: npm run orders:clear -- --confirm=${databaseName}`)
  } else if (confirm !== databaseName) {
    throw new Error(`--confirm=${confirm} does not match the database "${databaseName}". Nothing was deleted.`)
  } else {
    const { deletedCount } = await orders.deleteMany({})
    console.log(`Deleted ${deletedCount} orders.`)
  }
} catch (error) {
  console.error(explain(error))
  process.exitCode = 1
} finally {
  await closeDb().catch(() => {})
}
