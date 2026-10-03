import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { config } from "./config";
import routes from "./routes";
import { errorHandler } from "./middleware";

const app = express();

app.set("trust proxy", config.trustProxy);

app.use(helmet());
app.use(cors({
  origin: config.corsOrigin,
  credentials: true,
}));
app.use(morgan("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// clientIp is the caller's own address as the API resolves it (TRUST_PROXY) — used to verify the proxy setup
const health: express.RequestHandler = (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    clientIp: req.ip,
    // TEMPORARY diagnostics for the proxy setup — remove once TRUST_PROXY is verified
    trustProxy: config.trustProxy,
    forwardedFor: req.headers["x-forwarded-for"] ?? null,
  });
};

// /api/health is the same check reachable through the Vercel /api rewrite
app.get("/health", health);
app.get("/api/health", health);

app.use("/api", routes);

// Unknown API paths answer in the API's JSON format instead of Express's HTML page
app.use("/api", (_req, res) => {
  res.status(404).json({ success: false, message: "Endpoint not found" });
});

app.use(errorHandler);

export default app;
