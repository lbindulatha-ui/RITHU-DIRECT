const path = require('node:path')
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') })

const bcrypt = require('bcrypt')
const pool = require('../config/db')

function prompt(question, { hidden = false } = {}) {
  const input = process.stdin
  const output = process.stdout

  if (!input.isTTY || typeof input.setRawMode !== 'function') {
    return Promise.reject(new Error('Admin provisioning must run in an interactive terminal.'))
  }

  return new Promise((resolve, reject) => {
    let value = ''
    let finished = false
    const previousRawMode = Boolean(input.isRaw)

    function finish(error) {
      if (finished) return
      finished = true
      input.removeListener('data', onData)
      input.setRawMode(previousRawMode)
      output.write('\n')
      if (error) reject(error)
      else resolve(value)
    }

    function onData(chunk) {
      for (const character of chunk.toString()) {
        if (character === '\u0003') {
          finish(new Error('Provisioning cancelled; no account was created.'))
          return
        }
        if (character === '\r' || character === '\n') {
          finish()
          return
        }
        if (character === '\u007f' || character === '\b') {
          if (value.length) {
            value = value.slice(0, -1)
            if (!hidden) output.write('\b \b')
          }
          continue
        }
        if (character >= ' ' && character !== '\u007f') {
          value += character
          if (!hidden) output.write(character)
        }
      }
    }

    output.write(question)
    input.setRawMode(true)
    input.setEncoding('utf8')
    input.on('data', onData)
    input.resume()
  })
}

function validateConfiguration() {
  if (process.env.DATABASE_URL) {
    if (/^(replace-with|your_)/i.test(process.env.DATABASE_URL)) {
      throw new Error('Replace the DATABASE_URL placeholder before provisioning an admin.')
    }
    return
  }
  const hasPasswordSetting = Object.prototype.hasOwnProperty.call(process.env, 'DB_PASSWORD')
  if (
    !process.env.DB_NAME
    || !process.env.DB_USER
    || !hasPasswordSetting
    || /^your_/i.test(process.env.DB_NAME)
    || /^your_/i.test(process.env.DB_USER)
    || /^replace-with/i.test(process.env.DB_PASSWORD || '')
  ) {
    throw new Error('Configure DATABASE_URL or DB_NAME, DB_USER, and DB_PASSWORD in the root .env file.')
  }
}

async function main() {
  validateConfiguration()
  const name = (await prompt('Admin full name: ')).trim()
  const phone = (await prompt('Admin mobile number: ')).trim()
  const emailInput = (await prompt('Admin email (optional): ')).trim()
  let password = await prompt('New admin password (hidden): ', { hidden: true })
  const confirmation = await prompt('Confirm admin password (hidden): ', { hidden: true })

  if (!name || name.length > 150) throw new Error('Name must be between 1 and 150 characters.')
  if (!/^[6-9]\d{9}$/.test(phone)) throw new Error('Enter a valid 10-digit Indian mobile number.')

  const email = emailInput.toLowerCase() || null
  if (email && (email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    throw new Error('Enter a valid email address of 150 characters or fewer.')
  }
  if (Buffer.byteLength(password, 'utf8') < 12 || Buffer.byteLength(password, 'utf8') > 72) {
    password = ''
    throw new Error('Admin password must be between 12 and 72 bytes.')
  }
  if (password !== confirmation) {
    password = ''
    throw new Error('Passwords do not match.')
  }
  const approval = await prompt(
    `This will create one admin account in the configured PostgreSQL database for ${phone}. Type CREATE ADMIN to continue: `
  )
  if (approval !== 'CREATE ADMIN') {
    password = ''
    throw new Error('Provisioning cancelled; no account was created.')
  }

  const passwordHash = await bcrypt.hash(password, 12)
  password = ''
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const duplicate = await client.query(
      `SELECT id FROM users
       WHERE phone = $1 OR ($2::varchar IS NOT NULL AND lower(email) = $2)
       LIMIT 1`,
      [phone, email]
    )
    if (duplicate.rows.length) {
      const error = new Error('An account with that mobile number or email already exists.')
      error.code = 'ACCOUNT_EXISTS'
      throw error
    }
    await client.query(
      `INSERT INTO users (name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, 'admin')`,
      [name, email, phone, passwordHash]
    )
    await client.query('COMMIT')
    console.log('Admin account created. The password was not displayed or stored in plaintext.')
  } catch (error) {
    await client.query('ROLLBACK')
    if (error.code === 'ACCOUNT_EXISTS' || error.code === '23505') {
      throw new Error('An account with that mobile number or email already exists.')
    }
    throw new Error(`Provisioning failed (${error.code || 'database error'}); check the database connection and schema.`)
  } finally {
    client.release()
  }
}

if (require.main === module) {
  main()
    .catch((error) => {
      console.error(error.message)
      process.exitCode = 1
    })
    .finally(async () => {
      process.stdin.pause()
      await pool.end()
    })
}
