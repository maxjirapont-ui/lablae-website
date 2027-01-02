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
  assert.equal(entries.length,60);
  assert.equal(Object.keys(translatedDescriptions).length,57);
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
test("The two rice rolls and both platter options match the current menu", () => {
  const {translator} = load("restaurant-labels");
  for (const lang of ["en", "zh"]) {
    const t = translator(lang);
    assert.match(t("ข้าวพันไข่ม้วน (2 อัน)"), /2/);
    assert.doesNotMatch(t("ข้าวพันไข่ม้วน (2 อัน)") + t(menuTranslations[160][1]), /[ก-๙]/);
    assert.match(t(menuTranslations[140][1]), /10.*179.*49.*218/);
    assert.match(t(menuTranslations[35][1]), /10.*209.*49.*248/);
  }
});

test("Live legacy settings resolve to the same 659 house and a read-only reviews link", () => {
  const {restaurantAddress, restaurantReviewsUrl, HOUSE_ADDRESS, GOOGLE_REVIEWS_URL} = load("restaurant-location");
  const {translator} = load("restaurant-labels");
  assert.equal(restaurantAddress("ถนนสายของกินเมืองลับแล, ต.ศรีพนมมาศ, อ.ลับแล, จ.อุตรดิตถ์"), HOUSE_ADDRESS);
  assert.equal(restaurantAddress(""), HOUSE_ADDRESS);
  assert.equal(restaurantAddress("ที่อยู่ใหม่"), "ที่อยู่ใหม่");
  for (const lang of ["th", "en", "zh"]) {
    const label = translator(lang)(HOUSE_ADDRESS);
    assert.match(label, /659.*53130/);
    if (lang !== "th") assert.doesNotMatch(label, /[ก-๙]/);
  }
  for (const old of ["", "https://maps.app.goo.gl/HQpRWVM8qFobGHxL6?g_st=ic", "https://maps.google.com/?saddr=1,2&daddr=3,4", "https://www.google.com/maps/dir/"]) {
    assert.equal(restaurantReviewsUrl(old), GOOGLE_REVIEWS_URL);
  }
  assert.match(GOOGLE_REVIEWS_URL, /0x30df2e54274d8879:0x8a39c25532d25159!9m1!1b1$/);
});
test("The family platter describes the pork dishes, and the sausage offer is not clothing", () => {
  const [, ,en,zh] = menuTranslations[125];
  assert.match(en,/fermented pork with egg/i);
  assert.match(zh,/酸猪肉烤蛋/);
  assert.doesNotMatch(en+zh,/secret pork|gin som|猪油|杜松子酒/i);
  assert.equal(require("../src/lib/en.json")["เลือก 3 แพ็ก"],"Choose 3 packs");
  assert.equal(require("../src/lib/zh-CN.json")["เลือก 3 แพ็ก"],"选择3包");
});
