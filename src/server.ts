import app from "./app.js";
import { env } from "./configs/env.js";
import { prisma } from "./configs/prisma.js";

const PORT = env.PORT;

try {
  await prisma.$connect();
  console.log("✅ Database connected");

  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
} catch (error) {
  console.error("❌ Database connection failed:", error);
  process.exit(1);
}