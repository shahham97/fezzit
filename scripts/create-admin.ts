import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const email = (process.env.ADMIN_SEED_EMAIL ?? "").trim().toLowerCase();
  const name = (process.env.ADMIN_SEED_NAME ?? "Administrator").trim();
  const password = process.env.ADMIN_SEED_PASSWORD ?? "";
  const pin = (process.env.ADMIN_SEED_PIN ?? "").trim();

  if (!email || !password) {
    console.error("Set ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD in your environment before running this script.");
    process.exit(1);
  }
  if (password.length < 12) {
    console.error("ADMIN_SEED_PASSWORD must be at least 12 characters.");
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const pinHash = /^\d{4,8}$/.test(pin) ? await bcrypt.hash(pin, 10) : undefined;
  const user = await db.adminUser.upsert({
    where: { email },
    create: { email, name, passwordHash, pinHash: pinHash ?? null, role: "OWNER", isActive: true },
    update: { name, passwordHash, ...(pinHash ? { pinHash } : {}), isActive: true },
  });
  console.log(`Admin account ready: ${user.email} (${user.role})${pinHash ? " [PIN set]" : ""}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
