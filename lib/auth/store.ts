import { existsSync } from 'fs'
import { mkdir, readFile, rename, writeFile } from 'fs/promises'
import path from 'path'
import { randomUUID } from 'crypto'

export interface AuthUserRecord {
  id: string
  email: string
  displayName?: string
  passwordHash: string
  createdAt: string
  updatedAt: string
}

const authDir = path.join(process.cwd(), '.data', 'auth')
const usersFile = path.join(authDir, 'users.json')
let userWriteQueue: Promise<void> = Promise.resolve()

function nowISO() {
  return new Date().toISOString()
}

async function ensureAuthDir() {
  if (!existsSync(authDir)) {
    await mkdir(authDir, { recursive: true })
  }
  if (!existsSync(usersFile)) {
    await writeFile(usersFile, JSON.stringify([], null, 2), 'utf-8')
  }
}

async function readUsers() {
  await ensureAuthDir()
  const raw = await readFile(usersFile, 'utf-8')
  const parsed = JSON.parse(raw)
  return Array.isArray(parsed) ? (parsed as AuthUserRecord[]) : []
}

async function writeUsers(users: AuthUserRecord[]) {
  await ensureAuthDir()
  const temp = `${usersFile}.${Date.now()}-${Math.random().toString(36).slice(2, 8)}.tmp`
  await writeFile(temp, JSON.stringify(users, null, 2), 'utf-8')
  await rename(temp, usersFile)
}

async function enqueueWrite<T>(task: () => Promise<T>): Promise<T> {
  const run = userWriteQueue.then(task)
  userWriteQueue = run.then(
    () => undefined,
    () => undefined
  )
  return run
}

export async function findUserByEmail(email: string) {
  const normalized = email.trim().toLowerCase()
  const users = await readUsers()
  return users.find((u) => u.email.toLowerCase() === normalized) || null
}

export async function findUserById(id: string) {
  const users = await readUsers()
  return users.find((u) => u.id === id) || null
}

export async function createUser(input: { email: string; displayName?: string; passwordHash: string }) {
  return enqueueWrite(async () => {
    const users = await readUsers()
    const normalized = input.email.trim().toLowerCase()
    if (users.some((u) => u.email.toLowerCase() === normalized)) {
      throw new Error('该邮箱已注册')
    }
    const now = nowISO()
    const user: AuthUserRecord = {
      id: randomUUID(),
      email: normalized,
      displayName: input.displayName?.trim() || normalized.split('@')[0],
      passwordHash: input.passwordHash,
      createdAt: now,
      updatedAt: now,
    }
    users.push(user)
    await writeUsers(users)
    return user
  })
}

export async function updateUser(
  id: string,
  updates: { passwordHash?: string; displayName?: string }
): Promise<AuthUserRecord | null> {
  return enqueueWrite(async () => {
    const users = await readUsers()
    const index = users.findIndex((u) => u.id === id)
    if (index === -1) return null
    const now = nowISO()
    if (updates.passwordHash !== undefined) users[index].passwordHash = updates.passwordHash
    if (updates.displayName !== undefined) users[index].displayName = updates.displayName.trim() || users[index].email.split('@')[0]
    users[index].updatedAt = now
    await writeUsers(users)
    return users[index]
  })
}

export async function listUsers(): Promise<AuthUserRecord[]> {
  return readUsers()
}
