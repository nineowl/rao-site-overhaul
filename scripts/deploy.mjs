import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const outputDir = path.join(root, "_site");
const workDir = path.join(root, "work");
const dryRun = process.argv.includes("--dry-run");
const skipBuild = process.argv.includes("--skip-build");

function readEnvFile(filePath) {
  if (!existsSync(filePath)) return {};
  return Object.fromEntries(
    readFileSync(filePath, "utf8")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#"))
      .map((line) => {
        const separator = line.indexOf("=");
        if (separator === -1) return [line, ""];
        const key = line.slice(0, separator).trim();
        const value = line.slice(separator + 1).trim().replace(/^["']|["']$/g, "");
        return [key, value];
      })
  );
}

const fileEnv = readEnvFile(path.join(root, ".env"));

function env(name, fallback = "") {
  return process.env[name] || fileEnv[name] || fallback;
}

function posixPath(value) {
  return value.replace(/\\/g, "/");
}

async function collectFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...await collectFiles(fullPath));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
}

function quoteSftp(value) {
  return `"${value.replace(/"/g, '\\"')}"`;
}

if (!skipBuild) {
  console.log("Building site...");
  const eleventyCli = path.join(root, "node_modules", "@11ty", "eleventy", "cmd.cjs");
  const build = spawnSync(process.execPath, [eleventyCli], { cwd: root, stdio: "inherit", shell: false });
  if (build.error) console.error(build.error.message);
  if (build.status !== 0) process.exit(build.status || 1);
}

const host = env("DREAMHOST_HOST");
const user = env("DREAMHOST_USER");
const remotePath = env("DREAMHOST_REMOTE_PATH").replace(/\/+$/, "");
const keyPath = env("DREAMHOST_KEY_PATH");
const port = env("DREAMHOST_PORT", "22");

if (!existsSync(outputDir)) {
  console.error("No build output found. Run npm.cmd run build first.");
  process.exit(1);
}

const files = await collectFiles(outputDir);

if (dryRun) {
  console.log(`Build output: ${outputDir}`);
  console.log(`Files ready to upload: ${files.length}`);
  console.log("First few files:");
  for (const file of files.slice(0, 12)) {
    console.log(`- ${path.relative(outputDir, file)}`);
  }
  console.log("");
  console.log("DreamHost config:");
  console.log(`- DREAMHOST_HOST: ${host || "(missing)"}`);
  console.log(`- DREAMHOST_USER: ${user || "(missing)"}`);
  console.log(`- DREAMHOST_REMOTE_PATH: ${remotePath || "(missing)"}`);
  console.log(`- DREAMHOST_KEY_PATH: ${keyPath || "(default ssh key/agent)"}`);
  process.exit(0);
}

const missing = [
  ["DREAMHOST_HOST", host],
  ["DREAMHOST_USER", user],
  ["DREAMHOST_REMOTE_PATH", remotePath]
].filter(([, value]) => !value);

if (missing.length) {
  console.error("Missing deploy settings in .env:");
  for (const [name] of missing) console.error(`- ${name}`);
  console.error("Copy .env.example to .env and fill in the DreamHost values.");
  process.exit(1);
}

mkdirSync(workDir, { recursive: true });

const directories = new Set([remotePath]);
for (const file of files) {
  const relative = posixPath(path.relative(outputDir, file));
  const remoteDir = path.posix.dirname(`${remotePath}/${relative}`);
  const parts = remoteDir.split("/").filter(Boolean);
  let current = remoteDir.startsWith("/") ? "" : ".";
  for (const part of parts) {
    current = current ? `${current}/${part}` : `/${part}`;
    directories.add(current);
  }
}

const batchPath = path.join(workDir, "deploy.sftp");
const commands = [];
for (const dir of directories) {
  commands.push(`-mkdir ${quoteSftp(dir)}`);
}

for (const file of files) {
  const relative = posixPath(path.relative(outputDir, file));
  const localFile = posixPath(file);
  const remoteFile = `${remotePath}/${relative}`;
  commands.push(`put ${quoteSftp(localFile)} ${quoteSftp(remoteFile)}`);
}

commands.push("bye");
writeFileSync(batchPath, `${commands.join("\n")}\n`);

const args = ["-P", port, "-b", batchPath];
if (keyPath) args.push("-i", keyPath);
args.push(`${user}@${host}`);

console.log(`Uploading ${files.length} files to ${user}@${host}:${remotePath}`);
const result = spawnSync("sftp", args, { stdio: "inherit", shell: false });
rmSync(batchPath, { force: true });

if (result.status !== 0) process.exit(result.status || 1);

console.log("Deploy complete.");
