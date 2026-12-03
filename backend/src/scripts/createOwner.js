// Creates (or resets) the dashboard Owner account. Owners are never created from the dashboard, only with this script.
//
// On the VPS (inside the running backend container):
//   docker compose -f docker-compose.prod.yml exec server node src/scripts/createOwner.js --name "Full Name" --email owner@example.com
//
// The password comes from the OWNER_PASSWORD environment variable when set; otherwise a strong one is
// generated and printed once in this terminal. Running it again for the same email resets that account to Owner
// with a new password.
import crypto from "node:crypto";
import { connectDatabase, closeDatabase } from "../database/index.js";
import { UserModel } from "../models/user.model.js";
import { hashPassword } from "../utils/password.js";

// Reads "--key value" pairs from the command line
const readArgs = (argv) => {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith("--")) out[argv[i].slice(2)] = argv[i + 1];
  }
  return out;
};

const main = async () => {
  const args = readArgs(process.argv.slice(2));
  const name = String(args.name || "").trim();
  const email = String(args.email || "").toLowerCase().trim();
  // --twofa off creates/leaves the Owner without two-factor login (default: on)
  const twoFactorEnabled = String(args.twofa || "on").toLowerCase() !== "off";

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error('Usage: node src/scripts/createOwner.js --name "Full Name" --email owner@example.com [--twofa off]');
    process.exit(1);
  }

  const given = process.env.OWNER_PASSWORD || "";
  if (given && given.length < 8) {
    console.error("OWNER_PASSWORD must be at least 8 characters.");
    process.exit(1);
  }
  const password = given || crypto.randomBytes(12).toString("base64url");

  await connectDatabase();
  const passwordHash = await hashPassword(password);
  const existing = await UserModel.findOne({ email });

  if (existing) {
    existing.name = name;
    existing.role = "Owner";
    existing.passwordHash = passwordHash;
    existing.isActive = true;
    existing.twoFactorEnabled = twoFactorEnabled;
    if (!twoFactorEnabled) existing.twoFactorSecret = undefined;
    await existing.save();
    console.log(`✓ Existing account ${email} is now Owner and its password was reset.`);
  } else {
    await UserModel.create({ name, email, passwordHash, role: "Owner", isActive: true, twoFactorEnabled });
    console.log(`✓ Owner account created for ${email}.`);
  }

  if (!given) console.log(`  Password (shown once, change it after first login): ${password}`);
  await closeDatabase();
};

main().catch(async (err) => {
  console.error("✗ Could not create the Owner:", err?.message || err);
  await closeDatabase().catch(() => {});
  process.exit(1);
});
