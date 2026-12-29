import { spawn } from "node:child_process"
import { MongoClient } from "mongodb"

const databaseUri = process.env.MONGODB_URI || process.env.MONGODB_URL
if (!databaseUri) {
  throw new Error("Configure an isolated demo MongoDB URI in the backend .env.demo file.")
}

const database = new MongoClient(databaseUri).db().databaseName
if (!database.startsWith("ecocycle_demo_")) {
  throw new Error("Refusing to start the demo frontend against a database outside the ecocycle_demo_ namespace.")
}

const env = {
  ...process.env,
  DEMO_DATABASE_NAME: database,
  BETTER_AUTH_URL: "http://localhost:3001",
  CLIENT_URL: "http://localhost:3001",
  NEXT_PUBLIC_API_URL: "http://localhost:5001",
  API_URL: "http://localhost:5001",
  PORT: "3001",
  ADMIN_DEFAULT_DATASET: "demo",
  NEXT_DIST_DIR: ".next-demo",
  NEXT_TELEMETRY_DISABLED: "1",
}

console.log(`Starting isolated demo frontend at http://localhost:3001 (${database}).`)
const child = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "dev", "--webpack", "--port", "3001"],
  { cwd: process.cwd(), env, stdio: "inherit", windowsHide: true }
)

child.on("error", (error) => {
  console.error("Could not start the demo frontend:", error.name)
  process.exitCode = 1
})
child.on("exit", (code) => {
  process.exitCode = code ?? 1
})

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal))
}
