import * as YAML from "./node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/index.js";
import fs from "node:fs";

const file = "./lib/api-spec/openapi.yaml";
const backup = file + ".before-appointments-20261121.bak";

if (!fs.existsSync(backup)) throw new Error("Backup missing; stopped.");
const original = YAML.parse(fs.readFileSync(file, "utf8"));
const backend = await (await fetch("http://127.0.0.1:8000/api/openapi.json")).json();

const paths = Object.entries(backend.paths).filter(([p]) => /patient\/doctors|appointments/.test(p));
const refs = new Set();
const visited = new Set();

function collectRefs(obj) {
  if (!obj || typeof obj !== "object") return;
  if (typeof obj.$ref === "string") refs.add(obj.$ref);
  for (const v of Object.values(obj)) collectRefs(v);
}

for (const [path, ops] of paths) {
  const target = path.replace(/^\/api/, "");
  for (const method of Object.keys(ops)) {
    if (original.paths[target]?.[method]) {
      throw new Error("Endpoint collision: " + method + " " + target);
    }
  }
  collectRefs(ops);
}

const queue = [...refs];

while (queue.length) {
  const ref = queue.shift();
  if (visited.has(ref)) continue;
  visited.add(ref);

  const match = ref.match(/^#\/components\/schemas\/(.+)$/);
  if (!match) continue;

  const name = match[1];
  if (original.components?.schemas?.[name]) continue;

  const schema = backend.components?.schemas?.[name];
  if (!schema) throw new Error("Missing schema: " + name);

  const before = new Set(refs);
  collectRefs(schema);

  for (const nested of refs) {
    if (!visited.has(nested) && !before.has(nested)) queue.push(nested);
  }
}

original.components ??= {};
original.components.schemas ??= {};

for (const ref of refs) {
  const match = ref.match(/^#\/components\/schemas\/(.+)$/);
  if (!match) continue;
  const name = match[1];
  if (!original.components.schemas[name]) {
    original.components.schemas[name] = backend.components.schemas[name];
  }
}

for (const [path, ops] of paths) {
  const target = path.replace(/^\/api/, "");
  original.paths[target] = structuredClone(ops);

  for (const operation of Object.values(original.paths[target])) {
    if (!operation.security) continue;
    operation.security = operation.security.map(item => {
      const result = { ...item };
      if (result.HTTPBearer) {
        result.bearerAuth = result.HTTPBearer;
        delete result.HTTPBearer;
      }
      return result;
    });
  }
}

const output = YAML.stringify(original, { lineWidth: 0 });
const verified = YAML.parse(output);

if (Object.keys(verified.paths).length !== 54 + paths.length) {
  throw new Error("Path-count validation failed; file not written.");
}

for (const [path] of paths) {
  if (!verified.paths[path.replace(/^\/api/, "")]) {
    throw new Error("Missing merged path: " + path);
  }
}

fs.writeFileSync(file, output, "utf8");

console.log("MERGE COMPLETE");
console.log("Backup exists:", fs.existsSync(backup));
console.log("Total paths:", Object.keys(verified.paths).length);
console.log("Added paths:", paths.length);
console.log("Added schemas:", [...refs].map(r => r.split("/").pop()).filter(n => verified.components.schemas[n]));
console.log("Auth scheme:", JSON.stringify(verified.paths["/patient/appointments"].get.security));
