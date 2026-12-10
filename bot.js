import { Bot, InlineKeyboard } from 'grammy'
import { db } from './db.js'
 
const bot = new Bot(process.env.BOT_TOKEN)

// make sure the schema is up to date (Railway only runs `npm start`)
await db.query(`
  CREATE TABLE IF NOT EXISTS tasks (
    id SERIAL PRIMARY KEY,
    text TEXT NOT NULL,
    done BOOLEAN DEFAULT false
  )
`)
await db.query('ALTER TABLE tasks ADD COLUMN IF NOT EXISTS user_id BIGINT')
 
bot.command('add', async (ctx) => {
  const text = ctx.match
  if (!text) {
    return ctx.reply('כתבו משימה אחרי הפקודה, למשל: /add לקנות חלב')
  }
  await db.query('INSERT INTO tasks (text, user_id) VALUES ($1, $2)', [text, ctx.from.id])
  ctx.reply('נשמר ✅ ' + text)
})
 
bot.command('list', async (ctx) => {
  const result = await db.query('SELECT * FROM tasks WHERE user_id = $1 ORDER BY id', [ctx.from.id])
  if (result.rows.length === 0) {
    return ctx.reply('אין משימות 🎉')
  }
  for (const task of result.rows) {
    const icon = task.done ? '✅' : '⬜'
    // a done task only needs the delete button
    const keyboard = new InlineKeyboard()
    if (!task.done) keyboard.text('✅ בוצע', 'done:' + task.id)
    keyboard.text('🗑 מחק', 'delete:' + task.id)
    await ctx.reply(icon + ' ' + task.text, { reply_markup: keyboard })
  }
})
 
bot.command('count', async (ctx) => {
  const result = await db.query('SELECT COUNT(*) FROM tasks WHERE user_id = $1', [ctx.from.id])
  ctx.reply(`יש ${result.rows[0].count} משימות`)
})

bot.command('clear', async (ctx) => {
  const keyboard = new InlineKeyboard().text('🗑 כן, למחוק הכל', 'clear:all')
  ctx.reply('למחוק את כל המשימות?', { reply_markup: keyboard })
})

// a click on any button
bot.on('callback_query:data', async (ctx) => {
  // 'done:2' → ['done', '2']
  const parts = ctx.callbackQuery.data.split(':')
  const action = parts[0]
  const id = parts[1]
  const userId = ctx.from.id
 
  // U = Update: marking a task as done
  if (action === 'done') {
    await db.query('UPDATE tasks SET done = true WHERE id = $1 AND user_id = $2', [id, userId])
    await ctx.editMessageText('✅ המשימה בוצעה')
    ctx.answerCallbackQuery({ text: 'כל הכבוד! 💪' })
  }
  // D = Delete: deleting a task
  if (action === 'delete') {
    await db.query('DELETE FROM tasks WHERE id = $1 AND user_id = $2', [id, userId])
    await ctx.editMessageText('🗑 המשימה נמחקה')
    ctx.answerCallbackQuery({ text: 'נמחק' })
  }
  // clear: clearing all tasks
  if(action === 'clear') {
    await db.query('DELETE FROM tasks WHERE user_id = $1', [userId])
    await ctx.editMessageText('🗑 כל המשימות נמחקו')
    ctx.answerCallbackQuery({ text: 'נמחקו כל המשימות' })
  }
  //count: counting all tasks
  if(action === 'count') {
    const result = await db.query('SELECT COUNT(*) FROM tasks WHERE user_id = $1', [userId])
    const count = result.rows[0].count
    await ctx.answerCallbackQuery({ text: `יש ${count} משימות` })
  }
})

 
// log errors instead of stopping the bot
bot.catch((err) => {
  console.error('שגיאה בטיפול בעדכון:', err.error)
})

bot.start()
console.log('הבוט רץ...')
