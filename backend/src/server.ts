import fs from "fs";
import path from "path";

import app from "./app";
import { env } from "./config/env";
import { closeDatabase } from "./db";
import { runMigrations } from "./db/migrate";

function start() {
  fs.mkdirSync(path.resolve(env.UPLOAD_DIR), { recursive: true });
  runMigrations();

  const server = app.listen(env.PORT, "0.0.0.0", () => {
    console.log(`WorkSphere API listening on http://0.0.0.0:${env.PORT}`);
  });

  const shutdown = () => {
    server.close();
    closeDatabase();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

start();
