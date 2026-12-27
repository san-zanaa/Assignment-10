import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { MongoClient } from 'mongodb'
const env = parseEnv(readFileSync('../assignment-10-server/.env', 'utf8'))
let client
try {
  client = new MongoClient(env.MONGODB_URI || env.MONGODB_URL, {serverSelectionTimeoutMS:5000})
  const db = client.db()
  const names = await db.listCollections({}, {nameOnly:true}).toArray()
  for (const name of ['collectionRequests', 'payments']) {
    if (!names.some(collection=>collection.name===name)) { console.log(name, 'not created'); continue }
    const collection=db.collection(name)
    const record=await collection.findOne({}, {projection:{_id:0}})
    console.log(name, 'count', await collection.countDocuments(), 'fields', record?Object.keys(record).join(', '):'none')
    console.log(name, 'indexes', (await collection.indexes()).map(index=>index.name).join(', '))
  }
} catch(error){console.log('Read-only database inspection unavailable:',error.name);process.exitCode=1}
finally{await client?.close()}
