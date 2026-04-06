#!/usr/bin/env npx tsx

import { readFile } from 'fs/promises'
import { readdir } from 'fs/promises'
import path from 'path'

type AuditItem = {
  route: string
  expectedAuth: boolean
  middlewareProtected: boolean
  routeGuarded: boolean
  status: 'ok' | 'risk'
  note: string
}

const REPO_ROOT = process.cwd()
const API_DIR = path.join(REPO_ROOT, 'app', 'api')
const MIDDLEWARE_PATH = path.join(REPO_ROOT, 'middleware.ts')

const PROTECTED_ROUTE_PREFIXES = [
  '/api/auto-video-jobs',
  '/api/usage',
  '/api/generate-video',
  '/api/download-video',
  '/api/text-assist',
  '/api/test-config',
]

const PUBLIC_ROUTE_PREFIXES = ['/api/auth/login', '/api/auth/logout', '/api/auth/register', '/api/auth/me', '/api/hello']

function toRoutePath(routeFile: string) {
  const relative = routeFile.replace(API_DIR + path.sep, '').replace(/\\/g, '/')
  return '/api/' + relative.replace(/\/route\.ts$/, '')
}

function isExpectedAuthRoute(routePath: string) {
  if (PUBLIC_ROUTE_PREFIXES.some((prefix) => routePath.startsWith(prefix))) return false
  return PROTECTED_ROUTE_PREFIXES.some((prefix) => routePath.startsWith(prefix))
}

function hasRouteGuard(fileContent: string) {
  return fileContent.includes('getCurrentUserFromRequest(')
}

function middlewareCoversRoute(middlewareContent: string, routePath: string) {
  return PROTECTED_ROUTE_PREFIXES.some((prefix) => routePath.startsWith(prefix) && middlewareContent.includes(`'${prefix}'`))
}

async function main() {
  const strict = process.argv.includes('--strict')
  const routeFiles: string[] = []
  const walk = async (dir: string) => {
    const entries = await readdir(dir, { withFileTypes: true })
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        await walk(fullPath)
      } else if (entry.isFile() && entry.name === 'route.ts') {
        routeFiles.push(fullPath)
      }
    }
  }
  await walk(API_DIR)
  const middlewareContent = await readFile(MIDDLEWARE_PATH, 'utf-8')

  const rows: AuditItem[] = []

  for (const file of routeFiles.sort()) {
    const routePath = toRoutePath(file)
    const fileContent = await readFile(file, 'utf-8')
    const expectedAuth = isExpectedAuthRoute(routePath)
    const routeGuarded = hasRouteGuard(fileContent)
    const middlewareProtected = middlewareCoversRoute(middlewareContent, routePath)

    let status: 'ok' | 'risk' = 'ok'
    let note = 'public route'

    if (expectedAuth) {
      if (!routeGuarded && !middlewareProtected) {
        status = 'risk'
        note = 'missing middleware + route guard'
      } else if (!routeGuarded) {
        status = 'risk'
        note = 'missing route-level guard'
      } else if (!middlewareProtected) {
        status = 'risk'
        note = 'missing middleware prefix'
      } else {
        note = 'protected by middleware + route guard'
      }
    }

    rows.push({
      route: routePath,
      expectedAuth,
      middlewareProtected,
      routeGuarded,
      status,
      note,
    })
  }

  const risks = rows.filter((row) => row.status === 'risk')

  console.log('\nAuth Route Audit\n')
  for (const row of rows) {
    const mark = row.status === 'ok' ? 'OK  ' : 'RISK'
    console.log(
      `${mark} ${row.route} | expectedAuth=${row.expectedAuth} | middleware=${row.middlewareProtected} | guard=${row.routeGuarded} | ${row.note}`
    )
  }

  if (risks.length) {
    console.log(`\nFound ${risks.length} risk route(s).`)
    if (strict) process.exit(1)
  } else {
    console.log('\nNo auth risk detected for configured protected routes.')
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
