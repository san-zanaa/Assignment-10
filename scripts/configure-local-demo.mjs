import fs from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { fileURLToPath } from "node:url"

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const backendRoot = path.resolve(projectRoot, "..", "assignment-10-server")
const backendRequire = createRequire(path.join(backendRoot, "package.json"))
const dotenv = backendRequire("dotenv")
const outputPath = path.join(projectRoot, ".env.local-demo")
const frontend = dotenv.parse(fs.readFileSync(path.join(projectRoot, ".env"), "utf8"))
const backend = dotenv.parse(fs.readFileSync(path.join(backendRoot, ".env"), "utf8"))
const demo = dotenv.parse(fs.readFileSync(path.join(backendRoot, ".env.demo"), "utf8"))

if (fs.existsSync(outputPath)) {
  throw new Error(".env.local-demo already exists. Inspect it before replacing or reconfiguring it.")
}

const sourceUri = frontend.MONGODB_URL || frontend.MONGODB_URI || backend.MONGODB_URI || backend.MONGODB_URL
if (!sourceUri) throw new Error("A MongoDB URI is missing from the existing local configuration.")

function withDatabase(uri, databaseName) {
  const queryIndex = uri.indexOf("?")
  const base = queryIndex < 0 ? uri : uri.slice(0, queryIndex)
  const query = queryIndex < 0 ? "" : uri.slice(queryIndex)
  const schemeIndex = base.indexOf("://")
  if (schemeIndex < 0) throw new Error("The MongoDB URI format is unsupported.")
  const slashIndex = base.indexOf("/", schemeIndex + 3)
  const authority = slashIndex < 0 ? base : base.slice(0, slashIndex)
  return `${authority}/${databaseName}${query}`
}

const mongoUri = withDatabase(sourceUri.trim(), "ecocycle_local_demo")
const values = {
  MONGODB_URI: mongoUri,
  MONGODB_URL: mongoUri,
  DEMO_DATABASE_NAME: "ecocycle_local_demo",
  BETTER_AUTH_SECRET: frontend.BETTER_AUTH_SECRET,
  BETTER_AUTH_URL: "http://localhost:3000",
  JWT_ISSUER: "http://localhost:3000",
  JWT_AUDIENCE: demo.JWT_AUDIENCE || "ecocycle-api",
  CLIENT_URL: "http://localhost:3000",
  FRONTEND_URL: "http://localhost:3000",
  BACKEND_URL: "http://localhost:5000",
  API_URL: "http://localhost:5000",
  NEXT_PUBLIC_API_URL: "http://localhost:5000",
  PORT: "5000",
  ADMIN_EMAIL: demo.ADMIN_EMAIL,
  ADMIN_PASSWORD: demo.ADMIN_PASSWORD,
  ADMIN_NAME: demo.ADMIN_NAME || "EcoCycle Demo Administrator",
  ADMIN_ROLE: "ADMIN",
  DEMO_CUSTOMER_PASSWORD: demo.DEMO_CUSTOMER_PASSWORD,
  DEMO_OPERATOR_PASSWORD: demo.DEMO_OPERATOR_PASSWORD,
  STRIPE_MODE: "test",
  STRIPE_SECRET_KEY: "",
  STRIPE_WEBHOOK_SECRET: "",
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: "",
  GOOGLE_CLIENT_ID: "",
  GOOGLE_CLIENT_SECRET: "",
  RESEND_API_KEY: "",
  EMAIL_FROM: "",
  ADMIN_DEFAULT_DATASET: "demo",
  NEXT_DIST_DIR: ".next-local-demo",
  NEXT_TELEMETRY_DISABLED: "1",
}

for (const key of [
  "BETTER_AUTH_SECRET",
  "ADMIN_EMAIL",
  "ADMIN_PASSWORD",
  "DEMO_CUSTOMER_PASSWORD",
  "DEMO_OPERATOR_PASSWORD",
]) {
  if (!values[key]) throw new Error(`Required local demo configuration is missing: ${key}.`)
}

const content = Object.entries(values)
  .map(([key, value]) => `${key}=${JSON.stringify(String(value))}`)
  .join("\n")
  .concat("\n")
fs.writeFileSync(outputPath, content, { flag: "wx", mode: 0o600 })
console.log("Created ignored local configuration for ecocycle_local_demo on ports 3000/5000.")
