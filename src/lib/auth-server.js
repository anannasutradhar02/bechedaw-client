import { betterAuth } from "better-auth";
import { jwt } from "better-auth/plugins";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { MongoClient } from "mongodb";

const mongoUri = process.env.MONGODB_URI;
if (!mongoUri) {
  throw new Error("MONGODB_URI is missing in .env.local");
}

const globalForMongo = globalThis;
const mongoClient =
  globalForMongo.__bechedawAuthMongoClient || new MongoClient(mongoUri);

if (!globalForMongo.__bechedawAuthMongoClient) {
  globalForMongo.__bechedawAuthMongoClient = mongoClient;
}

const db = mongoClient.db(process.env.MONGODB_DB_NAME || "bechedaw");

export const authServer = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  secret: process.env.BETTER_AUTH_SECRET,
  database: mongodbAdapter(db),
  emailAndPassword: {
    enabled: true,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    },
  },
  plugins: [jwt()],
});