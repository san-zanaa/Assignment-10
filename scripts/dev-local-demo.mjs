import net from "node:net"
import path from "node:path"
import { spawn } from "node:child_process"
import { MongoClient } from "mongodb"
import { fileURLToPath } from "node:url"

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const backendRoot = path.resolve(projectRoot, "..", "assignment-10-server")
const uri = process.env.MONGODB_URI || process.env.MONGODB_URL
if (!uri) throw new Error("Configure MONGODB_URI in .env.development.local first.")

const database = new MongoClient(uri).db().databaseName
if (database !== "waste" || (process.env.DEMO_DATABASE_NAME && process.env.DEMO_DATABASE_NAME !== database)) {
  throw new Error("Refusing to start: the consolidated local runtime must target exactly waste.")
}

function portAvailable(port) {
  return new Promise((resolve) => {
    const server = net.createServer()
    server.once("error", () => resolve(false))
    server.listen(port, "127.0.0.1", () => server.close(() => resolve(true)))
  })
}

for (const port of [3000, 5000]) {
  if (!(await portAvailable(port))) {
    throw new Error(`Port ${port} is already in use. Stop the existing EcoCycle process before starting the consolidated runtime.`)
  }
}

const env = {
  ...process.env,
  PORT: "5000",
  CLIENT_URL: "http://localhost:3000",
  BETTER_AUTH_URL: "http://localhost:3000",
  JWT_ISSUER: "http://localhost:3000",
  API_URL: "http://localhost:5000",
  NEXT_PUBLIC_API_URL: "http://localhost:5000",
  STRIPE_MODE: "test",
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY || "",
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET || "",
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "",
  GOOGLE_CLIENT_ID: "",
  GOOGLE_CLIENT_SECRET: "",
  RESEND_API_KEY: process.env.RESEND_API_KEY || "",
  EMAIL_FROM: process.env.EMAIL_FROM || "",
  ADMIN_DEFAULT_DATASET: "demo",
  NEXT_DIST_DIR: ".next-local-demo",
  NEXT_TELEMETRY_DISABLED: "1",
  NODE_OPTIONS: `${process.env.NODE_OPTIONS || ""} --max-old-space-size=2048`.trim(),
}

const children = []
let stopping = false
function stop(code = 0) {
  if (stopping) return
  stopping = true
  for (const child of children) child.kill()
  process.exitCode = code
}

function start(cwd, args, label) {
  const child = spawn(process.execPath, args, {
    cwd,
    env,
    stdio: "inherit",
    windowsHide: true,
  })
  children.push(child)
  child.once("error", (error) => {
    console.error(`${label} failed to start (${error.name}).`)
    stop(1)
  })
  child.once("exit", (code) => {
    if (!stopping) stop(code ?? 1)
  })
}

console.log("Starting EcoCycle on localhost:3000 and localhost:5000 with waste.")
start(backendRoot, ["--watch", "index.js"], "Backend")
start(projectRoot, ["node_modules/next/dist/bin/next", "dev", "--webpack", "--port", "3000"], "Frontend")

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => stop(0))
}
