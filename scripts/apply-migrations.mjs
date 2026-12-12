// Applies pending supabase/migrations/*.sql to the hosted database (SUPABASE_DB_URL in .env.local).
// Tracks applied files in kaizen_meta.applied_migrations so each runs exactly once, in a transaction.
// Usage: npm run db:status | npm run db:migrate | node scripts/apply-migrations.mjs --mark-applied <file...>
import fs from "fs";
import path from "path";
import pg from "pg";

for (const line of fs.readFileSync(".env.local", "utf8").split("\n")) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}
const url = process.env.SUPABASE_DB_URL;
if (!url) { console.error("SUPABASE_DB_URL missing in .env.local"); process.exit(1); }

const dir = "supabase/migrations";
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();
await client.query(`create schema if not exists kaizen_meta;
  create table if not exists kaizen_meta.applied_migrations (name text primary key, applied_at timestamptz not null default now());
  revoke all on schema kaizen_meta from anon, authenticated;`);
const applied = new Set((await client.query("select name from kaizen_meta.applied_migrations")).rows.map((r) => r.name));
const [mode, ...rest] = process.argv.slice(2);

if (mode === "--mark-applied") {
  for (const f of rest) { await client.query("insert into kaizen_meta.applied_migrations(name) values ($1) on conflict do nothing", [f]); console.log("marked", f); }
} else {
  const pending = files.filter((f) => !applied.has(f));
  for (const f of files) console.log(applied.has(f) ? "applied " : "PENDING ", f);
  if (mode === "--apply") {
    for (const f of pending) {
      try {
        await client.query("begin");
        await client.query(fs.readFileSync(path.join(dir, f), "utf8"));
        await client.query("insert into kaizen_meta.applied_migrations(name) values ($1)", [f]);
        await client.query("commit");
        console.log("APPLIED ", f);
      } catch (e) {
        await client.query("rollback");
        console.error("FAILED  ", f, "-", e.message, "(rolled back; nothing changed)");
        process.exitCode = 1;
        break;
      }
    }
    if (!pending.length) console.log("Nothing to apply.");
  }
}
await client.end();
