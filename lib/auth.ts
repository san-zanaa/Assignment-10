import { betterAuth } from "better-auth"
import { MongoClient, ObjectId } from "mongodb"
import { mongodbAdapter } from "@better-auth/mongo-adapter"
import { jwt } from "better-auth/plugins"
import { admin } from "better-auth/plugins/admin"
import { defaultAc } from "better-auth/plugins/admin/access"
import {
  APIError,
  createAuthMiddleware,
  getAuthoritativeSessionFromCtx,
} from "better-auth/api"
import { readRole } from "@/lib/roles"

const mongoUri = process.env.MONGODB_URI || process.env.MONGODB_URL
if (!mongoUri) throw new Error("Configure MONGODB_URI or MONGODB_URL for Better Auth.")
const client = new MongoClient(mongoUri)
const db = client.db()

export async function getAccountRole(id: string) {
  const ids = ObjectId.isValid(id) ? [id, new ObjectId(id)] : [id]
  const account = await db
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
  return account?.active === false || account?.banned === true
    ? null
    : readRole(account)
}

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client,
  }),
  emailAndPassword: {
    enabled: true,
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
    },
  },
  hooks: {
    before: createAuthMiddleware(async (context) => {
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
      const isOperatorCreation =
        context.path.endsWith("/admin/create-user") &&
        context.body?.role === "operator"
      if (!isOperatorCreation) {
        throw APIError.fromStatus("FORBIDDEN", {
          message:
            "Admin account management is limited to creating operator accounts.",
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
