import { z } from "zod";

import { closeDatabase } from "../db";
import { runMigrations } from "../db/migrate";
import { userRepository } from "../repositories";
import { hashPassword } from "../utils/auth";

const createAdminSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120),
  email: z.string().trim().email("Valid email is required.").toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters long.")
    .max(128),
  phone: z.string().trim().max(20).optional(),
});

function parseArgs(argv: string[]): Record<string, string> {
  const result: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith("--") && i + 1 < argv.length) {
      result[arg.slice(2)] = argv[i + 1];
      i++;
    }
  }
  return result;
}

async function main() {
  runMigrations();

  const existingAdmins = userRepository.findAll({ role: "admin" });
  if (existingAdmins.length > 0) {
    console.error(
      "Error: An Admin account already exists. Duplicate initial Admin creation is blocked."
    );
    process.exitCode = 1;
    return;
  }

  const args = parseArgs(process.argv.slice(2));
  const parsed = createAdminSchema.safeParse({
    name: args.name ?? process.env.ADMIN_NAME,
    email: args.email ?? process.env.ADMIN_EMAIL,
    password: args.password ?? process.env.ADMIN_PASSWORD,
    phone: args.phone ?? process.env.ADMIN_PHONE,
  });

  if (!parsed.success) {
    console.error("Invalid Admin details:");
    for (const issue of parsed.error.issues) {
      console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
    }
    console.error(
      "\nUsage: npm run create-admin -- --name \"Admin Name\" --email \"admin@worksphere.io\" --password \"StrongPass123\""
    );
    process.exitCode = 1;
    return;
  }

  if (userRepository.existsByEmail(parsed.data.email)) {
    console.error("Error: A user with that email already exists.");
    process.exitCode = 1;
    return;
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const id = userRepository.create({
    employee_code: null,
    name: parsed.data.name,
    email: parsed.data.email,
    phone: parsed.data.phone ?? null,
    password_hash: passwordHash,
    role: "admin",
    designation: "Administrator",
    device_id: null,
    profile_photo_path: null,
    temp_password_expires_at: null,
  });

  console.log(`Admin account created successfully (id=${id}, email=${parsed.data.email}).`);
}

main()
  .catch((error) => {
    console.error("Failed to create Admin account:", error);
    process.exitCode = 1;
  })
  .finally(() => {
    closeDatabase();
  });
