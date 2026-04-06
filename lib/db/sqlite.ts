import { existsSync, mkdirSync } from 'fs'
import path from 'path'
import { open, type Database } from 'sqlite'
import sqlite3 from 'sqlite3'

const dataDir = path.join(process.cwd(), '.data')
const dbPath = path.join(dataDir, 'yongtu.sqlite')

let dbPromise: Promise<Database> | null = null

function ensureDbDir() {
  if (!existsSync(dataDir)) {
    mkdirSync(dataDir, { recursive: true })
  }
}

async function initSchema(db: Database) {
  await db.exec('PRAGMA journal_mode = WAL;')
  await db.exec('PRAGMA synchronous = NORMAL;')

  await db.exec(`
    CREATE TABLE IF NOT EXISTS usage_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      billing_key TEXT NOT NULL UNIQUE,
      user_id TEXT,
      job_id TEXT NOT NULL,
      stage TEXT NOT NULL,
      operation TEXT NOT NULL,
      model TEXT NOT NULL,
      estimated INTEGER NOT NULL DEFAULT 1,
      input_tokens INTEGER NOT NULL DEFAULT 0,
      output_tokens INTEGER NOT NULL DEFAULT 0,
      total_tokens INTEGER NOT NULL DEFAULT 0,
      cost_usd REAL NOT NULL DEFAULT 0,
      date_key TEXT NOT NULL,
      metadata_json TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_usage_events_user_date ON usage_events(user_id, date_key);
    CREATE INDEX IF NOT EXISTS idx_usage_events_job ON usage_events(job_id);

    CREATE TABLE IF NOT EXISTS user_usage_daily (
      user_id TEXT NOT NULL,
      date_key TEXT NOT NULL,
      input_tokens INTEGER NOT NULL DEFAULT 0,
      output_tokens INTEGER NOT NULL DEFAULT 0,
      total_tokens INTEGER NOT NULL DEFAULT 0,
      total_cost_usd REAL NOT NULL DEFAULT 0,
      event_count INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, date_key)
    );

    CREATE TABLE IF NOT EXISTS user_quota_daily (
      user_id TEXT PRIMARY KEY,
      daily_limit_usd REAL NOT NULL DEFAULT 20,
      hard_block INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS quota_events (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      operator TEXT NOT NULL,
      action TEXT NOT NULL,
      delta_usd REAL,
      snapshot_limit_usd REAL NOT NULL,
      metadata_json TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_quota_events_user_date ON quota_events(user_id, created_at);

    CREATE TABLE IF NOT EXISTS quota_defaults (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      daily_limit_usd REAL NOT NULL DEFAULT 20,
      updated_at TEXT NOT NULL
    );

    INSERT OR IGNORE INTO quota_defaults (id, daily_limit_usd, updated_at)
    VALUES (1, 20, CURRENT_TIMESTAMP);

    CREATE TABLE IF NOT EXISTS point_ledger (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      action TEXT NOT NULL,
      points INTEGER NOT NULL,
      status TEXT NOT NULL,
      billing_key TEXT,
      metadata_json TEXT,
      created_at TEXT NOT NULL
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_point_ledger_billing_key ON point_ledger(billing_key) WHERE billing_key IS NOT NULL;

    CREATE TABLE IF NOT EXISTS scenario_runs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      project_id TEXT,
      scenario_type TEXT NOT NULL,
      topic TEXT NOT NULL,
      search_query TEXT,
      provider TEXT,
      template_id TEXT,
      template_version_id TEXT,
      status TEXT NOT NULL,
      error_message TEXT,
      metadata_json TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_scenario_runs_user_created ON scenario_runs(user_id, created_at);

    CREATE TABLE IF NOT EXISTS content_items (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      provider TEXT NOT NULL,
      source_id TEXT NOT NULL,
      scenario_run_id TEXT,
      canonical_url TEXT,
      original_url TEXT,
      title TEXT,
      summary TEXT,
      published_at TEXT,
      author TEXT,
      hero_image_url TEXT,
      language TEXT,
      body_excerpt TEXT,
      rank_score REAL NOT NULL DEFAULT 0,
      duplicate_group_id TEXT,
      alternate_source_ids_json TEXT,
      citation_fields_json TEXT,
      raw_json TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_content_items_user_created ON content_items(user_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_content_items_scenario_run ON content_items(scenario_run_id);
    CREATE INDEX IF NOT EXISTS idx_content_items_canonical ON content_items(canonical_url);

    CREATE TABLE IF NOT EXISTS templates (
      id TEXT PRIMARY KEY,
      owner_user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      category TEXT,
      scenario_type TEXT,
      status TEXT NOT NULL,
      latest_version INTEGER NOT NULL DEFAULT 1,
      parent_template_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_templates_owner_updated ON templates(owner_user_id, updated_at);

    CREATE TABLE IF NOT EXISTS template_versions (
      id TEXT PRIMARY KEY,
      template_id TEXT NOT NULL,
      version INTEGER NOT NULL,
      schema_json TEXT,
      prompt_rules_json TEXT,
      frame_rules_json TEXT,
      created_at TEXT NOT NULL,
      UNIQUE(template_id, version)
    );

    CREATE INDEX IF NOT EXISTS idx_template_versions_template ON template_versions(template_id, version);

    CREATE TABLE IF NOT EXISTS template_shares (
      id TEXT PRIMARY KEY,
      template_id TEXT NOT NULL,
      share_token TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_template_shares_template ON template_shares(template_id);

    CREATE TABLE IF NOT EXISTS template_listings (
      id TEXT PRIMARY KEY,
      template_id TEXT NOT NULL,
      creator_id TEXT NOT NULL,
      status TEXT NOT NULL,
      price REAL NOT NULL DEFAULT 0,
      license_type TEXT,
      category TEXT,
      thumbnail TEXT,
      listing_copy TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_template_listings_status_created ON template_listings(status, created_at);
    CREATE INDEX IF NOT EXISTS idx_template_listings_creator ON template_listings(creator_id);

    CREATE TABLE IF NOT EXISTS marketplace_orders (
      id TEXT PRIMARY KEY,
      listing_id TEXT NOT NULL,
      buyer_user_id TEXT NOT NULL,
      price_paid REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_marketplace_orders_buyer_created ON marketplace_orders(buyer_user_id, created_at);

    CREATE TABLE IF NOT EXISTS creator_ledgers (
      id TEXT PRIMARY KEY,
      creator_id TEXT NOT NULL,
      listing_id TEXT NOT NULL,
      gross_usd REAL NOT NULL DEFAULT 0,
      platform_fee_usd REAL NOT NULL DEFAULT 0,
      creator_net_usd REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_creator_ledgers_creator_created ON creator_ledgers(creator_id, created_at);

    CREATE TABLE IF NOT EXISTS marketplace_creator_profiles (
      creator_id TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      bio TEXT,
      payout_email TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `)
}

export async function getSqliteDb() {
  if (!dbPromise) {
    ensureDbDir()
    dbPromise = open({
      filename: dbPath,
      driver: sqlite3.Database,
    }).then(async (db) => {
      await initSchema(db)
      return db
    })
  }
  return dbPromise
}
