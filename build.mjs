
import { copyFileSync, mkdirSync, writeFileSync, rmSync } from "node:fs";

const url = (process.env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
const key = (process.env.SUPABASE_PUBLISHABLE_KEY || "").trim();

if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) ||
    !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) {
    throw new Error("Check your Supabase environment variables.");
}

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist");

const files = [
    "index.html",
    "style.css",
    "script.js",
    "admin.html",
    "admin.css",
    "admin.js",
    "api.js"
];

for (const file of files) {
    copyFileSync(file, "dist/" + file);
}

writeFileSync(
    "dist/config.js",
    "window.NS_CONFIG = " + JSON.stringify({ url, key }) + ";"
);

console.log("Website build successful!");
