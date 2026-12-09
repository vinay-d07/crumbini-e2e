// Creates the owner account, or resets its password.
// Run it yourself in a terminal: npm run admin:create
import { createInterface } from 'node:readline'
import { Writable } from 'node:stream'
import {
  MIN_PASSWORD_LENGTH, closeDb, ensureIndexes, findOwner, saveOwner,
} from '../src'
import { explain, loadEnv } from './env'

loadEnv()

if (!process.stdin.isTTY) {
  console.error('Run this in your own terminal, so your password can be typed without being shown.')
  process.exit(1)
}

let hidden = false
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!hidden) process.stdout.write(chunk)
    done()
  },
})
const input = createInterface({ input: process.stdin, output, terminal: true })

function ask(question: string, secret = false): Promise<string> {
  return new Promise((resolve) => {
    process.stdout.write(question)
    hidden = secret
    input.question('', (answer) => {
      hidden = false
      if (secret) process.stdout.write('\n')
      resolve(answer)
    })
  })
}

try {
  await ensureIndexes()
  const email = (await ask('Owner email: ')).trim()
  if (await findOwner(email)) {
    const answer = await ask('This account exists. Reset its password? (yes/no): ')
    if (answer.trim().toLowerCase() !== 'yes') throw new Error('Nothing was changed.')
  }
  const password = await ask(`Password (at least ${MIN_PASSWORD_LENGTH} characters, not shown): `, true)
  if (password.length < MIN_PASSWORD_LENGTH) throw new Error('That password is too short. Nothing was changed.')
  if ((await ask('Type the password again: ', true)) !== password) {
    throw new Error('The passwords differ. Nothing was changed.')
  }

  await saveOwner(email, password)
  console.log('Saved. Clear this terminal, then sign in to the admin app with your email and password.')
} catch (error) {
  console.error(explain(error))
  process.exitCode = 1
} finally {
  input.close()
  await closeDb().catch(() => {})
}
