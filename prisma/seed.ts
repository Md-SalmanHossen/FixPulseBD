import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaClient } from "../src/generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";

const prisma=new PrismaClient({
   adapter:new PrismaPg({connectionString:process.env["DATABASE_URL"]}),
});

const categories = [
  { name: "Mobile Phone", description: "Smartphones and feature phones" },
  { name: "Laptop", description: "Laptops and notebooks" },
  { name: "Desktop", description: "Desktop computers" },
  { name: "Television", description: "LED, LCD and smart TVs" },
  { name: "Tablet", description: "Tablets and iPads" },
  { name: "Home Appliance", description: "Microwave, refrigerator, washing machine" },
];

type StaffRole = "ADMIN" | "TECHNICIAN" | "STAFF";


async function upsertUser(name: string, email: string, password: string, role: StaffRole) {
  const passwordHash = await bcrypt.hash(password, 10);
  return prisma.user.upsert({
    where: { email },
    update: {},
    create: { name, email, passwordHash, role, phone: "01700000000" },
  });
}

async function main() {

  for (const c of categories) {
    await prisma.deviceCategory.upsert({ 
      where: { name: c.name }, 
      update: {}, create: c 
   });
  }

  await upsertUser(
    "System Admin",
    process.env["SEED_ADMIN_EMAIL"] ?? "hossainsalman873@gmail.com",
    process.env["SEED_ADMIN_PASSWORD"] ?? "Admin@12345",
    "ADMIN",
  );

  await upsertUser("Raju Technician", "tech@fixpulse.com", "Tech@12345", "TECHNICIAN");
  await upsertUser("Rana Staff", "staff@fixpulse.com", "Staff@12345", "STAFF");

  console.log("Seed finished: categories, admin, technician, staff");
}

main().catch((e) => {
   console.error(e);
   process.exit(1);
}).finally(() => prisma.$disconnect());