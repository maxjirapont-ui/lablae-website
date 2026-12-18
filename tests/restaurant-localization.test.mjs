import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const ts = require("typescript");
const files = new Map();
function load(name) {
  if (!files.has(name)) {
    const source = readFileSync(new URL("../src/lib/" + name + ".ts", import.meta.url), "utf8");
    const js = ts.transpileModule(source, {compilerOptions:{module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2022}}).outputText;
    const output = {};
    Function("exports", "require", js)(output, dependency => load(dependency.replace(/^\.\//, "")));
    files.set(name, output);
  }
  return files.get(name);
}
const {menuTranslations, needsTranslation, translatedDescriptions} = load("menu-translations");

test("Current dishes have English and Chinese names and each supplied description has both translations", () => {
  const entries = Object.entries(menuTranslations);
  assert.equal(entries.length,59);
  assert.equal(Object.keys(translatedDescriptions).length,56);
  for(const [id,[name,description,en,zh]] of entries) {
    assert.ok(!needsTranslation({id:Number(id), name, description}), name);
    if (description) {
      assert.match(en,/[a-z]/i);
      assert.match(zh,/\p{Script=Han}/u);
      assert.doesNotMatch(en + zh,/[ก-๙]/);
      assert.deepEqual(translatedDescriptions[description],[en,zh]);
    }
    assert.ok(needsTranslation({id:Number(id), name, description:description+" ปรับสูตร"}));
  }
});
test("The family platter describes the pork dishes, and the sausage offer is not clothing", () => {
  const [, ,en,zh] = menuTranslations[125];
  assert.match(en,/fermented pork with egg/i);
  assert.match(zh,/酸猪肉烤蛋/);
  assert.doesNotMatch(en+zh,/secret pork|gin som|猪油|杜松子酒/i);
  assert.equal(require("../src/lib/en.json")["เลือก 3 แพ็ก"],"Choose 3 packs");
  assert.equal(require("../src/lib/zh-CN.json")["เลือก 3 แพ็ก"],"选择3包");
});
