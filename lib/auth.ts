import { betterAuth } from "better-auth"
import { MongoClient } from "mongodb"
import { mongodbAdapter } from "@better-auth/mongo-adapter"
import { jwt } from "better-auth/plugins"
import { readRole } from "@/lib/roles"

const mongoUri = process.env.MONGODB_URL || "mongodb://localhost:27017/database"
const client = new MongoClient(mongoUri)
const db = client.db()

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client,
  }),
  emailAndPassword: {
    enabled: true,
  },
  plugins: [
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
        definePayload: ({ user, session }) => ({
          role: readRole(user),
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
})
