import { changeJournal } from './journal'
import { computed, ref } from 'vue'
import { works, featured, catalog, courses, questions, seedEvents, seedPosts } from './pankou'

import {targets,mediaTargets} from './media'
import {films} from './films'

function installContent({works:items,courses:lessons,questions:bank}){
  works.splice(0,works.length,...items)
  featured.splice(0,featured.length,...films.map(f=>works.find(w=>w.id===f.id)))
  catalog.splice(0,catalog.length,...featured,...works.filter(w=>!w.film))
  courses.splice(0,courses.length,...lessons)
  questions.splice(0,questions.length,...bank)
  targets.splice(0,targets.length,...mediaTargets())
}
const storageKey = 'pankou.demo.v1'
const initialState = {
  profiles: [{ id: 'visitor-demo', name: '体验学员' }],
  currentId: '', favorites: {}, progress: {}, attempts: [],
  posts: seedPosts, comments: [], events: seedEvents, registrations: [],
}

function loadState() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || structuredClone(initialState)
  } catch {
    return structuredClone(initialState)
  }
}

export const serverMode = import.meta.env.DEV || ['backend','trial'].includes(import.meta.env.MODE) || import.meta.env.VITE_PANKOU_API === '1'
export const demo = ref(serverMode ? { ...structuredClone(initialState), profiles: [] } : loadState())
export const isAdmin = computed(() => Boolean(demo.value.isAdmin))
export const ready = ref(!serverMode)
export const connectionError = ref('')
let queue = Promise.resolve()

function request(action, input = {}) {
  const revision=demo.value.revision
  const pending = queue.then(async () => {
    try {
      const response = await fetch('/api/pankou', action === 'state' ? {} : {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, input:{revision,...input} }),
      })
      const payload = await response.json()
      if (!response.ok) {
        if (response.status === 401 && !['signup', 'login'].includes(action)) {
          questions.splice(0,questions.length,...questions.map(({id,course,prompt,options})=>({id,course,prompt,options})))
          demo.value = { ...structuredClone(initialState), profiles: [] }
          adminMode.value = false
        }
        throw new Error(payload.message)
      }
      if (!payload.state) throw new Error('无法连接盘扣网站服务。')
      if(payload.state.content) installContent(payload.state.content)
      demo.value = payload.state
      if (!isAdmin.value) adminMode.value = false
      return payload
    } catch (error) {
      const message = error instanceof SyntaxError || error instanceof TypeError ? '连接失败，请检查网站服务。' : error.message
      if (action === 'state') connectionError.value = message
      else notify(message)
      return null
    }
  })
  queue = pending.catch(() => {})
  return pending
}

export async function refresh() {
  if (!serverMode) return
  connectionError.value = ''
  await request('state')
  ready.value = true
}

export async function saveChange(action, input, localEdit) {
  return serverMode ? request(action, input) : updateDemo(localEdit)
}
export const viewer = computed(() => demo.value.profiles.find(profile => profile.id === demo.value.currentId))
export const adminMode = ref(false)
export const notice = ref('')
let noticeTimer

export function notify(message) {
  notice.value = message
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => { notice.value = '' }, 4500)
}

export function updateDemo(edit) {
  const draft = JSON.parse(JSON.stringify(demo.value))
  edit(draft)
  try {
    localStorage.setItem(storageKey, JSON.stringify(draft))
    demo.value = draft
    return true
  } catch {
    notify('浏览器无法保存本次操作。请检查存储权限，或减少上传图片。')
    return false
  }
}

export async function signIn(name, password, signup) {
  const cleanName = name.trim()
  if (cleanName.length < 2 || cleanName.length > 16) {
    notify('请输入 2–16 个字符的体验昵称。')
    return false
  }
  adminMode.value = false
  if (serverMode) return request(signup ? 'signup' : 'login', { name: cleanName, password })
  return updateDemo(state => {
    let profile = state.profiles.find(item => item.name === cleanName)
    if (!profile) {
      profile = { id: newId(), name: cleanName }
      state.profiles.push(profile)
    }
    state.currentId = profile.id
  })
}

export async function signOut() {
  adminMode.value = false
  if (serverMode) await request('logout')
  else updateDemo(state => { state.currentId = '' })
}

export function newId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function favoritesFor(userId) {
  return demo.value.favorites[userId] || []
}

export function stepsFor(userId, courseId) {
  return demo.value.progress[userId]?.[courseId] || []
}

export async function toggleFavorite(workId) {
  const userId = viewer.value?.id
  if (!userId) return
  const saved = favoritesFor(userId).includes(workId)
  if (await saveChange('favorite', { id: workId, saved: !saved }, state => {
    const favorites = state.favorites[userId] || []
    state.favorites[userId] = saved ? favorites.filter(id => id !== workId) : [...favorites, workId]
  })) notify(saved ? '已取消收藏' : '已加入收藏')
}

export async function markViewed(courseId, index) {
  const userId = viewer.value?.id
  if (!userId || stepsFor(userId, courseId).includes(index)) return
  if (await saveChange('step', { id: courseId, index }, state => {
    const journals=state.journals ||= {}
    changeJournal(journals[userId] ||= {},{kind:'study',id:courseId,index,seconds:0})
    const progress = state.progress[userId] ||= {}
    progress[courseId] = [...(progress[courseId] || []), index]
  })) notify('已保存浏览进度')
}

export function registrationCount(eventId) {
  if (serverMode) return demo.value.counts?.[eventId] || 0
  return demo.value.registrations.filter(item => item.eventId === eventId && item.status === 'active').length
}

export function eventDeadline(value) {
  return Date.parse(value + ':00+08:00')
}

export function eventStatus(event) {
  if (event.status === 'cancelled') return '活动已取消'
  if (Date.now() >= eventDeadline(event.deadline)) return '报名已截止'
  if (registrationCount(event.id) >= event.capacity) return '名额已满'
  return '开放报名'
}

export function eventTime(value) {
  return value?.replace('T', ' ') || ''
}
