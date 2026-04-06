#!/usr/bin/env npx tsx
/**
 * 用户账号管理 CLI（仅允许通过此脚本注册/重置，系统已关闭网页注册）
 * 用法: yarn auth 或 npx tsx scripts/auth-cli.ts
 */

import * as readline from 'readline'
import { createUser, findUserByEmail, updateUser, listUsers } from '../lib/auth/store'
import { hashPassword } from '../lib/auth/password'
import {
  getUserQuota,
  getUserRemaining,
  resetUserQuota,
  setDefaultDailyLimit,
  setUserQuota,
} from '../lib/auto-video/cost'

const rl = readline.createInterface({ input: process.stdin, output: process.stdout })

function question(prompt: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(prompt, (answer) => resolve((answer || '').trim()))
  })
}

function print(msg: string) {
  console.log(msg)
}

const EMAIL_RE = /^\S+@\S+\.\S+$/

function toUsd(input: string) {
  const value = Number(input)
  if (!Number.isFinite(value) || value < 0) {
    throw new Error('额度必须是大于等于 0 的数字')
  }
  return Number(value.toFixed(4))
}

async function printQuotaByUser(userId: string, email: string) {
  const [quota, remaining] = await Promise.all([getUserQuota(userId), getUserRemaining(userId)])
  print(
    `  ${email} | limit=$${quota.dailyLimitUsd.toFixed(2)} | used=$${remaining.usedCostUsd.toFixed(4)} | remaining=$${remaining.remainingUsd.toFixed(4)} | hardBlock=${quota.hardBlock ? 'on' : 'off'}${quota.hasOverride ? ' | override' : ''}`
  )
}

async function cmdRegister() {
  print('\n--- 新建账号 ---')
  const email = await question('邮箱: ')
  if (!email || !EMAIL_RE.test(email)) {
    print('错误: 请输入有效邮箱')
    return
  }
  const displayName = await question('昵称（可选，回车则用邮箱前缀）: ')
  let password = await question('密码（至少 8 位）: ')
  if (password.length < 8) {
    print('错误: 密码至少 8 位')
    return
  }
  const confirm = await question('再次输入密码: ')
  if (password !== confirm) {
    print('错误: 两次密码不一致')
    return
  }
  try {
    const user = await createUser({
      email: email.toLowerCase(),
      displayName: displayName || undefined,
      passwordHash: hashPassword(password),
    })
    print(`成功创建用户: ${user.email} (${user.displayName})`)
  } catch (e: any) {
    print('错误: ' + (e?.message || String(e)))
  }
}

async function cmdReset() {
  print('\n--- 重置用户信息（密码/昵称）---')
  const email = await question('要重置的邮箱: ')
  if (!email || !EMAIL_RE.test(email)) {
    print('错误: 请输入有效邮箱')
    return
  }
  const user = await findUserByEmail(email)
  if (!user) {
    print('错误: 未找到该邮箱对应的用户')
    return
  }
  print(`找到用户: ${user.email} (${user.displayName})`)
  const newPassword = await question('新密码（留空则不修改）: ')
  const newDisplayName = await question('新昵称（留空则不修改）: ')
  if (!newPassword && newDisplayName === '') {
    print('未做任何修改')
    return
  }
  const updates: { passwordHash?: string; displayName?: string } = {}
  if (newPassword.length >= 8) {
    updates.passwordHash = hashPassword(newPassword)
  } else if (newPassword.length > 0) {
    print('错误: 密码至少 8 位，未更新密码')
  }
  if (newDisplayName !== '') updates.displayName = newDisplayName
  try {
    const updated = await updateUser(user.id, updates)
    if (updated) print('更新成功: ' + updated.email)
    else print('更新失败')
  } catch (e: any) {
    print('错误: ' + (e?.message || String(e)))
  }
}

async function cmdList() {
  print('\n--- 用户列表 ---')
  const users = await listUsers()
  if (users.length === 0) {
    print('暂无用户')
    return
  }
  for (const u of users) {
    print(`  ${u.email}  |  昵称: ${u.displayName || '-'}  |  id: ${u.id}`)
  }
  print(`共 ${users.length} 个用户`)
}

async function cmdQuotaList() {
  print('\n--- 用户额度列表（今日）---')
  const users = await listUsers()
  if (users.length === 0) {
    print('暂无用户')
    return
  }
  for (const u of users) {
    await printQuotaByUser(u.id, u.email)
  }
}

async function cmdQuotaSet(emailArg?: string, limitArg?: string) {
  const email = (emailArg || (await question('用户邮箱: '))).trim().toLowerCase()
  if (!EMAIL_RE.test(email)) {
    print('错误: 请输入有效邮箱')
    return
  }
  const user = await findUserByEmail(email)
  if (!user) {
    print('错误: 未找到该邮箱对应的用户')
    return
  }

  const limitInput = limitArg || (await question('每日额度 USD: '))
  let limit: number
  try {
    limit = toUsd(limitInput)
  } catch (e: any) {
    print(`错误: ${e?.message || '额度格式错误'}`)
    return
  }

  const before = await getUserQuota(user.id)
  const updated = await setUserQuota({
    userId: user.id,
    dailyLimitUsd: limit,
    operator: 'auth-cli',
    action: 'set_limit',
    deltaUsd: Number((limit - before.dailyLimitUsd).toFixed(4)),
    metadata: { email: user.email },
  })

  print(`成功: ${user.email} 每日额度已设置为 $${updated.dailyLimitUsd.toFixed(2)}`)
  await printQuotaByUser(user.id, user.email)
}

async function cmdQuotaAdd(emailArg?: string, addArg?: string) {
  const email = (emailArg || (await question('用户邮箱: '))).trim().toLowerCase()
  if (!EMAIL_RE.test(email)) {
    print('错误: 请输入有效邮箱')
    return
  }
  const user = await findUserByEmail(email)
  if (!user) {
    print('错误: 未找到该邮箱对应的用户')
    return
  }

  const addInput = addArg || (await question('增加额度 USD: '))
  let delta: number
  try {
    delta = toUsd(addInput)
  } catch (e: any) {
    print(`错误: ${e?.message || '额度格式错误'}`)
    return
  }

  const before = await getUserQuota(user.id)
  const nextLimit = Number((before.dailyLimitUsd + delta).toFixed(4))
  await setUserQuota({
    userId: user.id,
    dailyLimitUsd: nextLimit,
    operator: 'auth-cli',
    action: 'add_limit',
    deltaUsd: delta,
    metadata: { email: user.email },
  })

  print(`成功: ${user.email} 每日额度 +$${delta.toFixed(2)} => $${nextLimit.toFixed(2)}`)
  await printQuotaByUser(user.id, user.email)
}

async function cmdQuotaReset(emailArg?: string) {
  const email = (emailArg || (await question('用户邮箱: '))).trim().toLowerCase()
  if (!EMAIL_RE.test(email)) {
    print('错误: 请输入有效邮箱')
    return
  }
  const user = await findUserByEmail(email)
  if (!user) {
    print('错误: 未找到该邮箱对应的用户')
    return
  }

  const quota = await resetUserQuota(user.id, 'auth-cli')
  print(`成功: ${user.email} 已恢复默认每日额度 $${quota.dailyLimitUsd.toFixed(2)}`)
  await printQuotaByUser(user.id, user.email)
}

async function cmdQuotaDefault(limitArg?: string) {
  const limitInput = limitArg || (await question('默认每日额度 USD: '))
  let limit: number
  try {
    limit = toUsd(limitInput)
  } catch (e: any) {
    print(`错误: ${e?.message || '额度格式错误'}`)
    return
  }

  const updated = await setDefaultDailyLimit(limit, 'auth-cli')
  print(`成功: 系统默认每日额度已更新为 $${updated.toFixed(2)}`)
}

async function main() {
  const args = process.argv.slice(2)
  const cmd = args[0]?.toLowerCase()
  const subcmd = args[1]?.toLowerCase()

  if (cmd === 'register' || cmd === 'add') {
    await cmdRegister()
    rl.close()
    return
  }
  if (cmd === 'reset' || cmd === 'update') {
    await cmdReset()
    rl.close()
    return
  }
  if (cmd === 'list' || cmd === 'ls') {
    await cmdList()
    rl.close()
    return
  }
  if (cmd === 'quota') {
    if (subcmd === 'list' || subcmd === 'ls') {
      await cmdQuotaList()
      rl.close()
      return
    }
    if (subcmd === 'set') {
      await cmdQuotaSet(args[2], args[3])
      rl.close()
      return
    }
    if (subcmd === 'add') {
      await cmdQuotaAdd(args[2], args[3])
      rl.close()
      return
    }
    if (subcmd === 'reset') {
      await cmdQuotaReset(args[2])
      rl.close()
      return
    }
    if (subcmd === 'default') {
      await cmdQuotaDefault(args[2])
      rl.close()
      return
    }
    print('额度命令: quota list | quota set <email> <usd> | quota add <email> <usd> | quota reset <email> | quota default <usd>')
    rl.close()
    return
  }

  // 交互式菜单
  print('用图说 - 用户账号管理（系统已关闭网页注册）')
  print('  1) 新建账号 (register)')
  print('  2) 重置用户信息 (reset)')
  print('  3) 查看用户列表 (list)')
  print('  4) 查看额度列表 (quota list)')
  print('  q) 退出')
  print('也可直接运行: yarn auth quota list | yarn auth quota set <email> <usd>')
  const choice = await question('\n请选择 [1/2/3/4/q]: ')
  if (choice === '1') await cmdRegister()
  else if (choice === '2') await cmdReset()
  else if (choice === '3') await cmdList()
  else if (choice === '4') await cmdQuotaList()
  else if (choice.toLowerCase() !== 'q') print('无效选择')
  rl.close()
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
