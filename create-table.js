import { db } from './db.js'
 
await db.query(`
  CREATE TABLE IF NOT EXISTS tasks (
    id SERIAL PRIMARY KEY,
    text TEXT NOT NULL,
    done BOOLEAN DEFAULT false
  )
`)

// one list per Telegram user
await db.query('ALTER TABLE tasks ADD COLUMN IF NOT EXISTS user_id BIGINT')
 
console.log('הטבלה tasks מוכנה ✅')
await db.end()