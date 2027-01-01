import { MongoClient, type Db, type Document, type ClientSession } from 'mongodb'
import { randomUUID } from 'node:crypto'
import definition from './schema.json'

type TableDefinition = { defaults: Record<string, unknown>; refs: Record<string, string>; unique: string[][] }
export const tables: Record<string, TableDefinition> = definition.tables
const name = 'event_sphere'
let connection: Promise<MongoClient> | undefined
let ready: Promise<void> | undefined

export function makeDocument(table: string, data: Document) {
  const spec = tables[table]
  if (!spec) throw new Error('Unsupported collection')
  const doc: Document = {}
  for (const [key, value] of Object.entries(spec.defaults)) {
    doc[key] = value === '@uuid' ? randomUUID() : value === '@now' ? new Date().toISOString() : structuredClone(value)
  }
  return { ...doc, ...Object.fromEntries(Object.entries(data).filter(([k, v]) => k in spec.defaults && v !== undefined)), id: data.id ?? randomUUID() }
}
async function initialize(db: Db) {
  // A versioned, retry-safe initialization. No other Atlas database is accessible to the app.
  if (await db.collection('_migrations').findOne({version: 1})) return
  await db.collection('_migrations').createIndex({version:1},{unique:true})
  for (const [table, spec] of Object.entries(tables)) {
    for (const keys of spec.unique) {
      await db.collection(table).createIndex(Object.fromEntries(keys.map(k => [k, 1])), { unique: true })
    }
    for (const key of Object.keys(spec.refs)) {
      if (!spec.unique.some(u => u[0] === key)) await db.collection(table).createIndex({ [key]: 1 })
    }
  }
  await db.collection('_accounts').createIndex({ email: 1 }, { unique: true })
  await db.collection('_accounts').createIndex({ id: 1 }, { unique: true })
  await db.collection('_sessions').createIndex({ tokenHash: 1 }, { unique: true })
  await db.collection('_sessions').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
  await db.collection('_media').createIndex({id:1},{unique:true})
  await db.collection('_media').createIndex({vendor_id:1})
  await db.collection('_rate_limits').createIndex({ key: 1 }, { unique: true })
  await db.collection('_rate_limits').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
  for (const [table, seeds] of Object.entries(definition.seeds)) {
    for (const seed of seeds) await db.collection(table).updateOne({ name: seed.name }, { $setOnInsert: makeDocument(table, seed) }, { upsert: true })
  }
  await db.collection('_migrations').updateOne({version: 1}, {$setOnInsert:{appliedAt:new Date()}},{upsert:true})
}
export async function mongoClient() {
  if (!connection) {
    const uri = process.env.MONGODB_URI
    if (!uri) throw new Error('Missing database configuration')
    // Low-volume recruiter demo on serverless Vercel: a small per-instance pool, no pre-warmed sockets.
    connection = new MongoClient(uri, { maxPoolSize: 5, minPoolSize: 0, maxIdleTimeMS: 20000, serverSelectionTimeoutMS: 8000, connectTimeoutMS: 8000, socketTimeoutMS: 15000 }).connect()
    connection.catch(() => { connection = undefined })
  }
  return connection
}
export async function database() {
  const client = await mongoClient()
  const db = client.db(name)
  if (!ready) {
    ready = initialize(db)
    ready.catch(() => { ready = undefined })
  }
  await ready
  return db
}
export async function transaction<T>(fn: (db: Db, session: ClientSession) => Promise<T>) {
  const db = await database()
  const client = await mongoClient()
  return client.withSession(session => session.withTransaction(() => fn(db, session)))
}
