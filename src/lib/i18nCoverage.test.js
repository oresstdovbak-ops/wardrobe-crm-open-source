import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { ACTIVITY_ACTION_LABEL, CLIENT_TAGS } from "./domain.js";

// Ключ словника — буквальний укр. текст (src/i18n.jsx). Якщо для фрази немає запису в `en`,
// в англійській версії вона мовчки показується українською — саме так 2026-10-03 знайшлись
// 310 неперекладених фраз. Тест читає всі t("…") у src/ і вимагає запис у `en` для кожної.
// (Для `ru` запис не обов'язковий: частина слів пишеться однаково.)
const require = createRequire(import.meta.url);
const espree = require("espree");
const { KEYS } = require("eslint-visitor-keys");

const SRC = path.resolve(import.meta.dirname, "..");
const parse = (file) =>
  espree.parse(fs.readFileSync(file, "utf8"), { ecmaVersion: "latest", sourceType: "module", ecmaFeatures: { jsx: true } });
const walk = (node, visit) => {
  if (!node || typeof node.type !== "string") return;
  visit(node);
  for (const key of KEYS[node.type] || []) {
    const child = node[key];
    if (Array.isArray(child)) child.forEach((c) => walk(c, visit));
    else walk(child, visit);
  }
};

const dictionary = (lang) => {
  const keys = new Set();
  walk(parse(path.join(SRC, "i18n.jsx")), (n) => {
    if (n.type === "VariableDeclarator" && n.id.name === "translations") {
      for (const p of n.init.properties.find((x) => x.key.name === lang).value.properties) keys.add(p.key.value);
    }
  });
  return keys;
};

const sourceFiles = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return sourceFiles(full);
    return /\.jsx?$/.test(e.name) && !/\.test\./.test(e.name) && e.name !== "i18n.jsx" ? [full] : [];
  });

const CYRILLIC = /[А-Яа-яІіЇїЄєҐґ]/;

test("кожна фраза t(\"…\") має англійський переклад", () => {
  const en = dictionary("en");
  const missing = [];
  for (const file of sourceFiles(SRC)) {
    walk(parse(file), (n) => {
      const arg = n.type === "CallExpression" && n.callee.type === "Identifier" && n.callee.name === "t" && n.arguments[0];
      if (arg && arg.type === "Literal" && typeof arg.value === "string" && CYRILLIC.test(arg.value) && !en.has(arg.value)) {
        missing.push(`${path.relative(SRC, file)}: ${arg.value}`);
      }
    });
  }
  assert.deepEqual(missing, []);
});

test("підписи, що йдуть у t() змінною (теги чатів, журнал дій), теж перекладені", () => {
  const en = dictionary("en");
  const dynamic = [...CLIENT_TAGS, ...Object.values(ACTIVITY_ACTION_LABEL)];
  assert.deepEqual(dynamic.filter((k) => !en.has(k)), []);
});
