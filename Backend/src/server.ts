import app from "./app.js";
import { env } from "./configs/env.config.js";
import { prisma } from "./configs/prisma.client.js";


async function main() {

  await prisma.$queryRaw`SELECT 1`; 
  console.log("\nDatabase connected");

  const server=app.listen(env.PORT,()=>{
    console.log(`Server listening on port http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown=(single:string)=>{
    
    console.log(`\nReceived ${single}. Shutting down...`);
    
    server.close(async ()=>{
      await prisma.$disconnect();
      process.exit(0);
    });

  }

  process.on("SIGINT",()=>shutdown("SIGINT"));
  process.on("SIGTERM",()=>shutdown("SIGTERM"));

}

main().catch(async (err)=>{
  
  console.error("Error starting server:", err);
  await prisma.$disconnect();
  process.exit(1);
  
})