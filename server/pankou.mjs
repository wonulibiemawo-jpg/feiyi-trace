import { DatabaseSync } from 'node:sqlite'
import { randomBytes, randomUUID, scryptSync, timingSafeEqual, createHash } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { courses, works, questions, seedEvents, seedPosts, postTypes } from '../src/data/pankou.js'

const cookieName = 'pankou_session'
const day = 86400000
const sha = value => createHash('sha256').update(value).digest('hex')
const date = () => new Date().toISOString()
const problem = (status, message) => Object.assign(new Error(message), { status })

export function makeApi(folder = resolve('.pankou-data')) {
  mkdirSync(folder, { recursive: true })
  const db = new DatabaseSync(resolve(folder, 'pankou.sqlite'))
  db.exec(`
    PRAGMA journal_mode=WAL;
    PRAGMA busy_timeout=4000;
    CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY, name TEXT UNIQUE NOT NULL, password TEXT NOT NULL, role TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS records(id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL);
  `)
  db.prepare('INSERT OR IGNORE INTO records VALUES (1, ?)').run(JSON.stringify({
    favorites: {}, progress: {}, attempts: [], posts: seedPosts, comments: [], events: seedEvents, registrations: [],
  }))
  const configuredPassword = process.env.PANKOU_ADMIN_PASSWORD
  if (configuredPassword?.length >= 10) {
    db.prepare("INSERT INTO accounts VALUES (?, '站点管理员', ?, 'admin') ON CONFLICT(name) DO UPDATE SET password=excluded.password WHERE accounts.role='admin'")
      .run(randomUUID(), hashPassword(configuredPassword))
  }

  function snapshot(state, user) {
    const id = user?.id
    const isAdmin = user?.role === 'admin'
    const posts = state.posts.filter(post => isAdmin || post.status === 'approved' || post.owner === id)
    const postIds = new Set(posts.map(post => post.id))
    return {
      currentId: id || '',
      profiles: isAdmin ? db.prepare('SELECT id,name FROM accounts').all() : user ? [publicUser(user)] : [],
      isAdmin,
      favorites: id ? { [id]: state.favorites[id] || [] } : {},
      progress: id ? { [id]: state.progress[id] || {} } : {},
      attempts: state.attempts.filter(attempt => attempt.owner === id),
      posts,
      comments: state.comments.filter(comment => postIds.has(comment.postId)),
      events: state.events,
      registrations: state.registrations.filter(item => isAdmin || item.owner === id),
      counts: Object.fromEntries(state.events.map(event => [event.id, count(state, event.id)])),
    }
  }

  function identify(req) {
    const token = req.headers.cookie?.split(/;\s*/).find(pair => pair.startsWith(cookieName + '='))?.split('=')[1]
    if (!token) return {}
    const digest = sha(token)
    const user = db.prepare('SELECT accounts.* FROM accounts JOIN sessions ON accounts.id=sessions.user_id WHERE token=? AND expires>?').get(digest, Date.now())
    return { digest, user }
  }

  function authenticate(action, input, res) {
    const name = string(input.name, 2, 16)
    const password = input.password
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) throw problem(400, '请输入 8–128 个字符的密码。')
    let user = db.prepare('SELECT * FROM accounts WHERE name=?').get(name)
    if (action === 'signup') {
      if (user || name === '站点管理员') throw problem(409, '该昵称已被使用。')
      user = { id: randomUUID(), name, role: 'member' }
      db.prepare('INSERT INTO accounts VALUES (?,?,?,?)').run(user.id, user.name, hashPassword(password), user.role)
    } else if (!user || !checkPassword(password, user.password)) {
      throw problem(401, '昵称或密码不正确。')
    }
    const token = randomBytes(32).toString('hex')
    db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now())
    db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(sha(token), user.id, Date.now() + 7 * day)
    res.setHeader('Set-Cookie', `${cookieName}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800`)
    return user
  }

  return async (req, res, next) => {
    if (req.url?.split('?')[0] !== '/api/pankou') return next()
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    try {
      if (!['GET', 'POST'].includes(req.method)) throw problem(405, '请求方法不受支持。')
      const command = req.method === 'POST' ? await readCommand(req) : { action: 'state' }
      const { action, input = {} } = command
      const session = identify(req)
      let user = session.user
      let result
      db.exec('BEGIN IMMEDIATE')
      try {
        const state = JSON.parse(db.prepare('SELECT data FROM records WHERE id=1').get().data)
        if (action === 'signup' || action === 'login') {
          user = authenticate(action, input, res)
          if (session.digest) db.prepare('DELETE FROM sessions WHERE token=?').run(session.digest)
        } else if (action === 'logout') {
          if (session.digest) db.prepare('DELETE FROM sessions WHERE token=?').run(session.digest)
          res.setHeader('Set-Cookie', `${cookieName}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`)
          user = undefined
        } else if (action !== 'state') {
          if (!user) throw problem(401, '请先登录。')
          result = mutate(action, input, state, user)
          db.prepare('UPDATE records SET data=? WHERE id=1').run(JSON.stringify(state))
        }
        const response = JSON.stringify({ state: snapshot(state, user), result })
        db.exec('COMMIT')
        res.end(response)
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
    } catch (error) {
      res.statusCode = error.status || 500
      if (res.statusCode === 500) console.error(error)
      res.end(JSON.stringify({ message: error.status ? error.message : '服务暂时无法保存，请稍后重试。' }))
    }
  }
}

function publicUser({ id, name }) { return { id, name } }

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex')
  return salt + ':' + scryptSync(password, salt, 64).toString('hex')
}

function checkPassword(password, stored) {
  const [salt, hash] = stored.split(':')
  return timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(hash, 'hex'))
}

async function readCommand(req) {
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')
    || req.headers['sec-fetch-site'] === 'cross-site') throw problem(415, '请求格式不受支持。')
  const chunks = []
  let size = 0
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length
    if (size > 1024 * 1024) {
      req.resume()
      throw problem(413, '请求过大。')
    }
    chunks.push(chunk)
  }
  try {
    const command = JSON.parse(Buffer.concat(chunks))
    if (!command || typeof command.action !== 'string' || !command.input || typeof command.input !== 'object') throw Error()
    return command
  } catch {
    throw problem(400, '请求参数有误。')
  }
}

function string(value, min, max) {
  const clean = typeof value === 'string' ? value.trim() : ''
  if (clean.length < min || clean.length > max) throw problem(400, `请输入 ${min}–${max} 个字符。`)
  return clean
}

function find(items, id) {
  const entry = items.find(item => item.id === id)
  if (!entry) throw problem(404, '找不到这条记录。')
  return entry
}

function count(state, id) {
  return state.registrations.filter(item => item.eventId === id && item.status === 'active').length
}

function shanghaiTime(value) {
  return /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value || '') ? Date.parse(value + ':00+08:00') : NaN
}

function mutate(action, input, state, user) {
  const owner = user.id
  const admin = user.role === 'admin'
  const ownedPost = id => {
    const post = find(state.posts, id)
    if (post.owner !== owner) throw problem(403, '只能修改自己的帖子。')
    return post
  }
  if (['review', 'removeComment', 'saveEvent', 'cancelEvent'].includes(action) && !admin) {
    throw problem(403, '请使用管理员账户。')
  }
  switch (action) {
    case 'favorite': {
      find(works, input.id)
      const saved = state.favorites[owner] ||= []
      state.favorites[owner] = input.saved ? [...new Set([...saved, input.id])] : saved.filter(id => id !== input.id)
      return
    }
    case 'step': {
      const course = find(courses, input.id)
      if (!Number.isInteger(input.index) || !course.steps[input.index]) throw problem(400, '找不到这一步。')
      const progress = state.progress[owner] ||= {}
      progress[course.id] = [...new Set([...(progress[course.id] || []), input.index])]
      return
    }
    case 'quiz': {
      const previous = input.retry ? find(state.attempts.filter(item => item.owner === owner), input.retry) : null
      const course = input.course ? find(courses, input.course) : null
      const set = questions.filter(item => previous ? previous.wrong.includes(item.id) : !course || item.course === course.id)
      const answers = input.answers || {}
      if (!set.length || set.some(item => !Number.isInteger(answers[item.id]) || !item.options[answers[item.id]])) throw problem(400, '请完成所有题目再提交。')
      const id = randomUUID()
      state.attempts.unshift({
        id, owner, title: previous ? '错题重答' : course?.name || '盘扣综合练习', date: date(),
        total: set.length, wrong: set.filter(item => answers[item.id] !== item.answer).map(item => item.id),
        answers: Object.fromEntries(set.map(item => [item.id, answers[item.id]])),
      })
      return { id }
    }
    case 'savePost': {
      const post = input.id ? ownedPost(input.id) : { id: randomUUID(), owner, author: user.name }
      if (!postTypes.includes(input.type)) throw problem(400, '请选择帖子类型。')
      const images = input.images
      if (!Array.isArray(images) || images.length > 2 || images.some(img => !validImage(img))) throw problem(400, '请上传合规的 JPG、PNG 或 WebP 图片。')
      Object.assign(post, { type: input.type, title: string(input.title, 4, 60), body: string(input.body, 10, 1500), images, status: 'pending', reason: '', date: date() })
      if (!input.id) state.posts.unshift(post)
      return { id: post.id }
    }
    case 'removePost':
      ownedPost(input.id)
      state.posts = state.posts.filter(item => item.id !== input.id)
      state.comments = state.comments.filter(item => item.postId !== input.id)
      return
    case 'comment': {
      const post = find(state.posts, input.id)
      if (post.status !== 'approved') throw problem(403, '帖子尚未开放评论。')
      if (input.parentId) find(state.comments.filter(item => item.postId === post.id), input.parentId)
      state.comments.push({ id: randomUUID(), postId: post.id, owner, author: user.name, parentId: input.parentId || '', body: string(input.body, 1, 500) })
      return
    }
    case 'review': {
      const post = find(state.posts, input.id)
      if (!['approved', 'rejected'].includes(input.status)) throw problem(400, '请选择审核结果。')
      post.reason = input.status === 'rejected' ? string(input.reason, 1, 120) : ''
      post.status = input.status
      return
    }
    case 'removeComment':
      state.comments = state.comments.filter(item => item.id !== input.id)
      return
    case 'register':
    case 'cancelRegistration': {
      const event = find(state.events, input.id)
      if (event.status !== 'open' || Date.now() >= shanghaiTime(event.deadline)) throw problem(409, '活动已取消或报名已截止。')
      const registration = state.registrations.find(item => item.eventId === event.id && item.owner === owner)
      if (action === 'cancelRegistration') {
        if (registration?.status === 'active') registration.status = 'cancelled'
      } else if (registration?.status !== 'active') {
        if (count(state, event.id) >= event.capacity) throw problem(409, '活动名额已满。')
        if (registration) registration.status = 'active'
        else state.registrations.push({ eventId: event.id, owner, status: 'active' })
      }
      return
    }
    case 'saveEvent': {
      const event = input.id ? find(state.events, input.id) : { id: randomUUID(), status: 'open' }
      const { mode, time, deadline, capacity } = input
      if (event.status !== 'open' || !['线下体验', '线上分享'].includes(mode) || !Number.isFinite(shanghaiTime(deadline))
        || !Number.isFinite(shanghaiTime(time)) || shanghaiTime(deadline) > shanghaiTime(time)
        || !Number.isInteger(capacity) || capacity < Math.max(count(state, event.id), 1) || capacity > 10000) {
        throw problem(400, '请检查活动形式、时间或可用名额。')
      }
      Object.assign(event, { title: string(input.title, 1, 60), location: string(input.location, 1, 120),
        description: string(input.description, 1, 500), mode, time, deadline, capacity })
      if (!input.id) state.events.unshift(event)
      return
    }
    case 'cancelEvent':
      find(state.events, input.id).status = 'cancelled'
      for (const item of state.registrations) if (item.eventId === input.id && item.status === 'active') item.status = 'event-cancelled'
      return
    default:
      throw problem(400, '操作不受支持。')
  }
}

function validImage(input) {
  if (typeof input !== 'string' || input.length > 480000) return false
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(input)
  if (!match) return false
  const bytes = Buffer.from(match[2], 'base64')
  if (bytes.length > 350 * 1024) return false
  if (match[1] === 'jpeg') return bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))
  if (match[1] === 'png') return bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))
  return bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP'
}
