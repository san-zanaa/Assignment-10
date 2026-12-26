import { betterAuth } from "better-auth"
import { MongoClient, ObjectId } from "mongodb"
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
  PASSWORD_POLICY_MESSAGE,
  isStrongPassword,
} from "@/lib/password-policy"
import { sendAuthEmail } from "@/lib/auth-email"

const mongoUri = [process.env.MONGODB_URI, process.env.MONGODB_URL]
  .map((value) => value?.trim())
  .find((value): value is string => Boolean(value))
if (!mongoUri)
  throw new Error("Configure MONGODB_URI or MONGODB_URL for Better Auth.")

type AuthMongoClientState = { uri: string; client: MongoClient }
type AuthMongoGlobal = typeof globalThis & {
  __ecocycleAuthMongo?: AuthMongoClientState
}

const globalForAuthMongo = globalThis as AuthMongoGlobal
const cachedMongo = globalForAuthMongo.__ecocycleAuthMongo
if (cachedMongo && cachedMongo.uri !== mongoUri) {
  throw new Error(
    "MongoDB configuration changed while the auth server was running."
  )
}

const client =
  cachedMongo?.client ??
  new MongoClient(mongoUri, {
    maxPoolSize: 10,
    minPoolSize: 0,
  })
if (!cachedMongo) {
  globalForAuthMongo.__ecocycleAuthMongo = { uri: mongoUri, client }
}
const db = client.db()

export async function getAccountRole(id: string) {
  const ids = ObjectId.isValid(id) ? [id, new ObjectId(id)] : [id]
  const account = await db
    .collection<{
      _id: string | ObjectId
      role?: unknown
      emailVerified?: boolean
      active?: boolean
      banned?: boolean
    }>("user")
    .findOne(
      { _id: { $in: ids } },
      { projection: { role: 1, emailVerified: 1, active: 1, banned: 1 } }
    )
  return account?.emailVerified !== true ||
    account.active === false ||
    account.banned === true
    ? null
    : readRole(account)
}

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  database: mongodbAdapter(db, {
    client,
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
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
  ...(process.env.GOOGLE_CLIENT_ID?.trim() &&
  process.env.GOOGLE_CLIENT_SECRET?.trim()
    ? {
        socialProviders: {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID.trim(),
            clientSecret: process.env.GOOGLE_CLIENT_SECRET.trim(),
            requireEmailVerification: true,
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
    sendOnSignUp: true,
    sendOnSignIn: true,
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
    user: {
      create: {
        after: async (user) => {
          if (user.role !== "customer" || user.isDemo === true) return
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
        (typeof password !== "string" || !isStrongPassword(password))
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
