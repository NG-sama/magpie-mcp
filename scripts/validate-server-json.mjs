// Checks server.json against the schema that its $schema field names. It downloads the schema and sends nothing.
import { readFile } from "node:fs/promises";
import { Ajv } from "ajv";
import formats from "ajv-formats";

const server = JSON.parse(await readFile(new URL("../server.json", import.meta.url), "utf8"));
const res = await fetch(server.$schema);
if (!res.ok) throw new Error(`Schema download failed: HTTP ${res.status}`);

// strict: false, because the schema uses "example", which is not a JSON Schema keyword.
const ajv = new Ajv({ allErrors: true, strict: false });
formats.default(ajv);
const validate = ajv.compile(await res.json());
if (!validate(server)) {
  console.error(validate.errors);
  process.exit(1);
}
console.log(`server.json is valid against ${server.$schema}`);
