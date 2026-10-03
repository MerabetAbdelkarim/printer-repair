import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

// Known placeholder values that have been published in docs or examples
const PLACEHOLDER_SECRETS = [
  "your-super-secret-jwt-key-change-in-production",
  "fallback-secret-do-not-use-in-production",
  "change-me",
  "secret",
];

function requireJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  const fix = `Generate one with: node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`;

  if (!secret) {
    throw new Error(`JWT_SECRET is not set in backend/.env. ${fix}`);
  }
  if (PLACEHOLDER_SECRETS.includes(secret)) {
    throw new Error(`JWT_SECRET is a public placeholder value; anyone could forge login tokens. ${fix}`);
  }
  if (secret.length < 32) {
    throw new Error(`JWT_SECRET must be at least 32 characters long. ${fix}`);
  }
  return secret;
}

// Number of reverse proxies in front of the API (e.g. Vercel rewrite + Render = 2), so req.ip is the client.
// Never "true": that would trust any X-Forwarded-For header a client sends and defeat rate limiting.
function parseTrustProxy(): number | false {
  const value = process.env.TRUST_PROXY?.trim();
  if (!value || value === "false" || value === "0") return false;
  const hops = parseInt(value, 10);
  if (isNaN(hops) || hops < 0) {
    throw new Error("TRUST_PROXY must be the number of proxies in front of the API (e.g. 1 or 2)");
  }
  return hops;
}

export const config = {
  trustProxy: parseTrustProxy(),
  port: parseInt(process.env.PORT || "3001", 10),
  jwtSecret: requireJwtSecret(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "8h",
  databaseUrl: process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/printer_repair",
  nodeEnv: process.env.NODE_ENV || "development",
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
};
