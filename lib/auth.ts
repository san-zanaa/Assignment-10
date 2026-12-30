import { betterAuth } from "better-auth"
import { MongoClient, ObjectId } from "mongodb"
import { randomUUID } from "node:crypto"
import { mongodbAdapter } from "@better-auth/mongo-adapter"
import { jwt } from "better-auth/plugins"
import { admin } from "better-auth/plugins/admin"
import { defaultAc } from "better-auth/plugins/admin/access"
import { after } from "next/server"
import {
  APIError,
  createAuthMiddleware,
  getAuthoritativeSessionFromCtx,
} from "better-auth/api"
import { readRole } from "@/lib/roles"
import {
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  PASSWORD_POLICY_MESSAGE,
  isValidPassword,
} from "@/lib/password-policy"
import { sendAuthEmail } from "@/lib/auth-email"
import { authRequestContext } from "@/lib/auth-request-context"
import { resolveAuthMongoUri } from "@/scripts/mongo-uri-validation.mjs"
import { localAuthDatabase } from "@/scripts/local-auth-database.mjs"
import { logAuthFailure } from "@/scripts/auth-error-log.mjs"

type AuthMongoClientState = {
  uri: string
  client: MongoClient
  connectionState: "connecting" | "connected" | "recovering" | "disconnected"
  connectionPromise?: Promise<void>
}
type AuthMongoGlobal = typeof globalThis & {
  __ecocycleAuthMongo?: AuthMongoClientState
}

const globalForAuthMongo = globalThis as AuthMongoGlobal
function getAuthMongo() {
  let mongoUri: string
  try {
    mongoUri = resolveAuthMongoUri(process.env)
  } catch (error) {
    // The resolver only emits fixed configuration messages, never connection details.
    if (error instanceof Error) console.error(error.message)
    throw error
  }
  const cachedMongo = globalForAuthMongo.__ecocycleAuthMongo
  if (cachedMongo && cachedMongo.uri !== mongoUri) {
    if (process.env.NODE_ENV !== "development") {
      throw new Error(
        "MongoDB configuration changed while the auth server was running."
      )
    }
    // Next.js reloads local environment files without restarting the process.
    // Recreate both the client and adapter instead of retaining the old URI.
    auth = undefined
    delete globalForAuthMongo.__ecocycleAuthMongo
    void cachedMongo.client.close().catch(() => {})
  } else if (cachedMongo) {
    return cachedMongo
  }

  const client = new MongoClient(mongoUri, {
    maxPoolSize: 10,
    minPoolSize: 0,
    serverSelectionTimeoutMS: 10_000,
    connectTimeoutMS: 10_000,
    waitQueueTimeoutMS: 10_000,
  })
  const state: AuthMongoClientState = {
    uri: mongoUri,
    client,
    connectionState: "disconnected",
  }
  client.on("topologyDescriptionChanged", ({ newDescription }) => {
    state.connectionState =
      newDescription.type === "Unknown" ||
      newDescription.type === "ReplicaSetNoPrimary"
        ? "disconnected"
        : "connected"
  })
  client.on("connectionPoolCleared", () => {
    state.connectionState = "recovering"
  })
  client.on("connectionPoolReady", () => {
    state.connectionState = "connected"
  })
  client.on("close", () => {
    state.connectionState = "disconnected"
    state.connectionPromise = undefined
  })
  globalForAuthMongo.__ecocycleAuthMongo = state
  return state
}

function isLocalDemoDatabase() {
  return process.env.DEMO_DATABASE_NAME === "ecocycle_local_demo"
}

export function ensureAuthDatabaseConnection() {
  const authMongo = getAuthMongo()
  const { client } = authMongo
  if (!authMongo.connectionPromise) {
    authMongo.connectionState = "connecting"
    const connection = client
      .connect()
      .then(() => {
        authMongo.connectionState = "connected"
      })
      .catch((error: unknown) => {
        authMongo.connectionState = "disconnected"
        if (authMongo.connectionPromise === connection)
          authMongo.connectionPromise = undefined
        throw error
      })
    authMongo.connectionPromise = connection
  }
  return authMongo.connectionPromise
}

function authErrorCategory(error: unknown) {
  if (error instanceof APIError) {
    const status =
      typeof error.status === "string"
        ? error.status.toLowerCase().replaceAll("_", "-")
        : String(error.statusCode)
    return `better-auth-${status}`
  }
  const name = error instanceof Error ? error.name : ""
  if (error instanceof Error && error.message === "MongoDB configuration changed while the auth server was running.") return "mongo-configuration-changed"
  if (name === "MongoServerSelectionError") return "mongo-server-selection"
  if (name === "MongoNetworkError") return "mongo-network"
  if (name === "MongoWaitQueueTimeoutError") return "mongo-pool-wait-timeout"
  if (name === "MongoClientClosedError") return "mongo-client-closed"
  if (name === "MongoPoolClearedError") return "mongo-pool-cleared"
  return error instanceof Error ? "unexpected-auth-error" : "unknown-auth-error"
}

export function getAuthDatabaseStatus() {
  return (
    globalForAuthMongo.__ecocycleAuthMongo?.connectionState ?? "disconnected"
  )
}

export function isReadOnlyAuthDatabase() {
  return getAuthMongo().client.db().databaseName === "test"
}

export function getAuthErrorCategory(error: unknown) {
  return authErrorCategory(error)
}

export async function getAccountRole(id: string) {
  await ensureAuthDatabaseConnection()
  const ids = ObjectId.isValid(id) ? [id, new ObjectId(id)] : [id]
  const account = await getAuthMongo()
    .client.db()
    .collection<{
      _id: string | ObjectId
      role?: unknown
      active?: boolean
      banned?: boolean
    }>("user")
    .findOne(
      { _id: { $in: ids } },
      { projection: { role: 1, active: 1, banned: 1 } }
    )
  return !account ||
    account.active === false ||
    account.banned === true
    ? null
    : readRole(account)
}

let auth: ReturnType<typeof createAuth> | undefined

export function getAuth() {
  // Refresh the client before returning a cached adapter after a dev env reload.
  getAuthMongo()
  auth ??= createAuth()
  return auth
}

function createAuth() {
  const authMongo = getAuthMongo()
  const { client } = authMongo
  const db = client.db()
  const readOnly = db.databaseName === "test"
  const isLocalDemo = isLocalDemoDatabase()
  return betterAuth({
    baseURL: process.env.BETTER_AUTH_URL,
    database: readOnly
      ? mongodbAdapter(localAuthDatabase(db, () => authRequestContext.getStore()), { client })
      : mongodbAdapter(db, { client }),
    rateLimit: {
      enabled: true,
      storage: readOnly ? "memory" : "database",
      window: 60,
      max: 600,
      customRules: {
        "/sign-in/email": { window: 60, max: 10 },
        "/sign-up/email": { window: 3600, max: 5 },
        "/request-password-reset": { window: 3600, max: 5 },
        "/reset-password": { window: 60, max: 10 },
        "/change-password": { window: 60, max: 5 },
        "/change-email": { window: 3600, max: 3 },
        "/admin/create-user": { window: 60, max: 5 },
      },
    },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      // Better Auth's generic duplicate response requires signup without auto-login.
      autoSignIn: false,
      minPasswordLength: MIN_PASSWORD_LENGTH,
      maxPasswordLength: MAX_PASSWORD_LENGTH,
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        after(() =>
          sendAuthEmail({
            to: user.email,
            subject: "Reset your EcoCycle password",
            text: `Use this one-time link to reset your EcoCycle password. It expires in one hour:\n\n${url}\n\nIf you did not request this, you can ignore this email.`,
          })
        )
      },
    },
    onAPIError: {
      onError: (error) => {
        const context = authRequestContext.getStore()
        const status = error instanceof APIError ? error.statusCode : 500
        if (status < 500) return
        if (context) context.errorLogged = true
        logAuthFailure({
          requestId: context?.requestId ?? randomUUID(),
          stage: context?.stage ?? "untracked-auth-request",
          errorCategory: authErrorCategory(error),
          httpStatus: status,
          databaseStatus: authMongo.connectionState,
        })
      },
    },
    ...(process.env.GOOGLE_CLIENT_ID?.trim() &&
    process.env.GOOGLE_CLIENT_SECRET?.trim()
      ? {
          socialProviders: {
            google: {
              clientId: process.env.GOOGLE_CLIENT_ID.trim(),
              clientSecret: process.env.GOOGLE_CLIENT_SECRET.trim(),
              requireEmailVerification: !isLocalDemo,
            },
          },
        }
      : {}),
    account: {
      accountLinking: {
        enabled: true,
      },
    },
    emailVerification: {
      sendOnSignUp: false,
      sendOnSignIn: false,
      autoSignInAfterVerification: false,
      expiresIn: 60 * 60,
      sendVerificationEmail: async ({ user, url }) => {
        after(() =>
          sendAuthEmail({
            to: user.email,
            subject: "Verify your EcoCycle email address",
            text: `Use this one-time link to verify your EcoCycle email address. It expires in one hour:\n\n${url}\n\nIf you did not create an EcoCycle account, you can ignore this email.`,
          })
        )
      },
    },
    plugins: [
      admin({
        defaultRole: "customer",
        adminRoles: ["admin"],
        roles: {
          admin: defaultAc.newRole({ user: ["create", "set-role"] }),
          customer: defaultAc.newRole({ user: [] }),
          operator: defaultAc.newRole({ user: [] }),
        },
      }),
      jwt({
        disableSettingJwtHeader: true,
        jwks: { keyPairConfig: { alg: "EdDSA", crv: "Ed25519" } },
        jwt: {
          issuer:
            process.env.JWT_ISSUER ||
            (process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(
              /\/+$/,
              ""
            ),
          audience: process.env.JWT_AUDIENCE || "ecocycle-api",
          expirationTime: "5m",
          definePayload: async ({ user, session }) => ({
            role: await getAccountRole(user.id),
            sessionId: session.id,
          }),
        },
      }),
    ],
    user: {
      additionalFields: {
        // Assigned on the backend at sign-up; clients can never set or change it.
        role: {
          type: "string",
          required: false,
          defaultValue: "customer",
          input: false,
        },
        isDemo: {
          type: "boolean",
          required: false,
          defaultValue: false,
          input: false,
        },
        demoKey: {
          type: "string",
          required: false,
          input: false,
          returned: false,
        },
        active: {
          type: "boolean",
          required: false,
          defaultValue: true,
          input: false,
        },
      },
    },
    databaseHooks: {
      session: {
        create: {
          before: async (session) => {
            const userId = String(session.userId)
            const ids = ObjectId.isValid(userId)
              ? [userId, new ObjectId(userId)]
              : [userId]
            const account = await db
              .collection<{
                _id: string | ObjectId
                active?: boolean
                banned?: boolean
              }>("user")
              .findOne(
                { _id: { $in: ids } },
                { projection: { active: 1, banned: 1 } }
              )
            if (
              !account ||
              account.active === false ||
              account.banned === true
            ) {
              throw APIError.fromStatus("UNAUTHORIZED", {
                code: "INVALID_EMAIL_OR_PASSWORD",
                message: "Invalid email or password.",
              })
            }
          },
        },
      },
      user: {
        create: {
          after: async (user) => {
            if (readOnly || user.role !== "customer" || user.isDemo === true) return
            try {
              const administrators = await db
                .collection<{ _id: string | ObjectId }>("user")
                .find(
                  {
                    role: "admin",
                    active: { $ne: false },
                    banned: { $ne: true },
                    isDemo: { $ne: true },
                  },
                  { projection: { _id: 1 } }
                )
                .toArray()
              if (!administrators.length) return
              const createdAt = new Date()
              await db.collection("notifications").insertMany(
                administrators.map((administrator) => ({
                  recipientId: administrator._id,
                  recipientRole: "admin",
                  title: "New customer registered",
                  message: "A new customer joined EcoCycle.",
                  type: "CUSTOMER_REGISTERED",
                  isRead: false,
                  isDemo: false,
                  eventKey: `customer-registered:${user.id}`,
                  createdAt,
                })),
                { ordered: false }
              )
            } catch (error) {
              console.error("Customer registration notification failed", {
                errorType: error instanceof Error ? error.name : "UnknownError",
              })
            }
          },
        },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (context) => {
        const password =
          context.path === "/sign-up/email"
            ? context.body?.password
            : context.path === "/reset-password"
              ? context.body?.newPassword
              : undefined
        if (
          password !== undefined &&
          (typeof password !== "string" || !isValidPassword(password))
        ) {
          throw APIError.fromStatus("BAD_REQUEST", {
            code: "PASSWORD_POLICY",
            message: PASSWORD_POLICY_MESSAGE,
          })
        }
        const address =
          context.path === "/change-email"
            ? context.body?.newEmail
            : context.body?.email
        const email =
          typeof address === "string" ? address.trim().toLowerCase() : ""
        const demoEmail =
          /^demo\.(customer|operator)\.\d{2}@ecocycle\.test$/.exec(email)
        if (
          ["/sign-up/email", "/change-email"].includes(context.path) &&
          demoEmail
        ) {
          throw APIError.fromStatus("FORBIDDEN", {
            message: "This address is reserved for demo accounts.",
          })
        }
        if (context.path === "/update-user") {
          const session = await getAuthoritativeSessionFromCtx(context)
          if (session?.user && readRole(session.user) === "operator") {
            throw APIError.fromStatus("FORBIDDEN", {
              message:
                "Use the Operator profile page to update your account name.",
            })
          }
        }
        const isAdminPath = context.path.includes("/admin/")
        if (!isAdminPath) return
        const data = context.body?.data
        const demoCreation =
          demoEmail &&
          context.body?.role === demoEmail[1] &&
          data?.isDemo === true &&
          data.demoKey === email &&
          typeof data.active === "boolean" &&
          Object.keys(data).length === 3 &&
          typeof context.body?.password === "string" &&
          context.body.password.length >= 16
        const regularOperatorCreation =
          !demoEmail &&
          context.body?.role === "operator" &&
          (!data || Object.keys(data).length === 0)
        if (
          !context.path.endsWith("/admin/create-user") ||
          (!regularOperatorCreation && !demoCreation)
        ) {
          throw APIError.fromStatus("FORBIDDEN", {
            message:
              "Admin account management is limited to creating operators and reserved demo accounts.",
          })
        }
        const session = await getAuthoritativeSessionFromCtx(context)
        if (!session?.user) throw APIError.fromStatus("UNAUTHORIZED")
        if ((await getAccountRole(session.user.id)) !== "admin") {
          throw APIError.fromStatus("FORBIDDEN", {
            message: "Admin access required.",
          })
        }
      }),
    },
  })
}
