import { createCipheriv, randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { appendFile, mkdir, realpath, rename, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pipeline } from "node:stream/promises";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const directory = process.env.BACKUP_DIRECTORY;
const database = process.env.BACKUP_DATABASE_URL;
const key = Buffer.from(process.env.BACKUP_ENCRYPTION_KEY || "", "base64");
function outsideProject(base, target) {
  const relative = path.relative(base, target);
  return relative === ".." || relative.startsWith(".." + path.sep) || path.isAbsolute(relative);
}

async function main() {
  if (!directory || !path.isAbsolute(directory) || !database || key.length !== 32) {
    throw new Error("Set BACKUP_DIRECTORY, BACKUP_DATABASE_URL and a base64-encoded 32-byte BACKUP_ENCRYPTION_KEY.");
  }
  if (!outsideProject(root, path.resolve(directory))) throw new Error("Backup directory must be outside the project.");
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const resolved = await realpath(directory);
  if (!outsideProject(await realpath(root), resolved)) throw new Error("Backup directory resolves inside the project.");
  const name = `porunai-${new Date().toISOString().replace(/[:.]/g, "-")}-${randomBytes(4).toString("hex")}.dump.enc`;
  const finalPath = path.join(resolved, name);
  const partial = finalPath + ".partial";
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const child = spawn("pg_dump", ["--format=custom", "--no-owner", "--no-acl"], {
    env: { ...process.env, PGDATABASE: database },
    stdio: ["ignore", "pipe", "ignore"],
  });
  const exit = new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("close", (code) => code === 0 ? resolve() : reject(new Error("pg_dump failed.")));
  });
  try {
    const output = createWriteStream(partial, { flags: "wx", mode: 0o600 });
    output.write(Buffer.concat([Buffer.from("PORUNAI1"), iv]));
    await Promise.all([pipeline(child.stdout, cipher, output), exit]);
    await appendFile(partial, cipher.getAuthTag());
    await rename(partial, finalPath);
    console.log("Encrypted database backup completed.");
  } catch (error) {
    child.kill();
    await rm(partial, { force: true });
    throw error;
  }
}
main().catch(() => {
  console.error("Backup failed. Check backup configuration, directory permissions and pg_dump availability.");
  process.exitCode = 1;
});
