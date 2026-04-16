import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const blocklistPath = path.join(__dirname, "../../data/blocklist.json");

let blocklist = [];
try {
  const data = fs.readFileSync(blocklistPath, "utf-8");
  blocklist = JSON.parse(data);
} catch (error) {
  console.error("Gagal membaca blocklist.json:", error);
}

export function isBlocked(number) {
  return blocklist.includes(number);
}
