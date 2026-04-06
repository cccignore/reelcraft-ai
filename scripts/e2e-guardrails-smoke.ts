#!/usr/bin/env npx tsx

type ScenarioResult = {
  name: string
  ok: boolean
  detail: string
}

const baseUrl = process.env.E2E_BASE_URL || 'http://127.0.0.1:3000'
const email = process.env.E2E_USER_EMAIL || ''
const password = process.env.E2E_USER_PASSWORD || ''

async function run() {
  const results: ScenarioResult[] = []

  const unauth = await fetch(`${baseUrl}/api/usage/me`)
  results.push({
    name: '未登录访问受保护接口返回 401',
    ok: unauth.status === 401,
    detail: `status=${unauth.status}`,
  })

  if (!email || !password) {
    results.push({
      name: '登录与任务链路测试',
      ok: false,
      detail: '跳过（请设置 E2E_USER_EMAIL / E2E_USER_PASSWORD）',
    })
    print(results)
    process.exit(results.some((r) => !r.ok && !r.detail.includes('跳过')) ? 1 : 0)
  }

  const jar = new Map<string, string>()
  const login = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  const setCookie = login.headers.get('set-cookie') || ''
  const token = setCookie.split(';')[0]
  if (token.includes('=')) {
    const [k, v] = token.split('=')
    jar.set(k, v)
  }

  results.push({ name: '登录成功', ok: login.status === 200, detail: `status=${login.status}` })

  const cookieHeader = Array.from(jar.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join('; ')

  const dryCreate = await fetch(`${baseUrl}/api/auto-video-jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', cookie: cookieHeader },
    body: JSON.stringify({
      theme: 'e2e dry run smoke',
      shotCount: 1,
      targetDurationSeconds: 8,
      videoModel: 'veo-2.0-generate-001',
      runMode: 'dry_run',
    }),
  })
  const dryData = await dryCreate.json().catch(() => ({}))
  results.push({
    name: 'DRY RUN 任务创建',
    ok: dryCreate.status === 200 && Boolean(dryData?.jobId),
    detail: `status=${dryCreate.status}`,
  })

  const usage = await fetch(`${baseUrl}/api/usage/me`, { headers: { cookie: cookieHeader } })
  const usageData = await usage.json().catch(() => ({}))
  const hasQuota = Boolean(usageData?.quota?.dailyLimitUsd !== undefined && usageData?.quota?.remainingUsd !== undefined)
  results.push({
    name: 'usage 接口返回额度字段',
    ok: usage.status === 200 && hasQuota,
    detail: `status=${usage.status}`,
  })

  print(results)
  process.exit(results.some((r) => !r.ok && !r.detail.includes('跳过')) ? 1 : 0)
}

function print(results: ScenarioResult[]) {
  console.log('\nE2E Guardrails Smoke')
  for (const row of results) {
    console.log(`${row.ok ? 'OK  ' : 'FAIL'} ${row.name} | ${row.detail}`)
  }
}

run().catch((error) => {
  console.error(error)
  process.exit(1)
})
