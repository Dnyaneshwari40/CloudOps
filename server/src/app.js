import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import incidentRoutes from "./routes/incidentRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { notFound } from "./middleware/notFound.js";

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL ?? "http://localhost:5173",
  }),
);
app.use(express.json({ limit: "100kb" }));
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));

app.get("/api/health", (_request, response) => {
  response.json({ success: true, message: "CloudOps API is healthy." });
});

app.use("/api/incidents", incidentRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;
