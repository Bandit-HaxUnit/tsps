"use strict";
/**
 * The texts of the message boxes of an area, out of its sources: what stands in ["box", ...] and box(player, ...), and in the tables those
 * are taken from. `missed` are the places where it can't tell what is shown: they are listed by hand in talk.cjs.
 */
const fs = require("fs"), path = require("path"), ts = require("../../server/node_modules/typescript");
const FOLDER = path.join(__dirname, "../../server/plugins/areas");
/** A sentence, not a label or a name. */
const sentence = (text) => / /.test(text) && /[.!?…)*'"]$/.test(text.trim());
const isText = (n) => ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n);

function boxes(area, tables = {}) {
  const texts = new Set(), missed = [];
  const plugin = `../${area === "gildedclaw" ? "GildedClaw" : area[0].toUpperCase() + area.slice(1)}.plugin.js`;
  for (const file of [plugin, ...fs.readdirSync(path.join(FOLDER, area)).filter((f) => f.endsWith(".js") && !/^(Tour|Shared)/.test(f))]) {
    const tree = ts.createSourceFile(file, fs.readFileSync(path.join(FOLDER, area, file), "utf8"), ts.ScriptTarget.Latest, true), named = new Map(), seen = new Set();
    const declare = (n) => { if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer) named.set(n.name.text, [...(named.get(n.name.text) ?? []), n.initializer]); ts.forEachChild(n, declare); }; declare(tree);
    /** Everything written in a table. */
    const all = (n) => { if (isText(n)) { if (sentence(n.text)) texts.add(n.text); return; } if (ts.isTemplateExpression(n)) missed.push(`${area}/${file}: ${n.getText()}`); ts.forEachChild(n, all); };
    const table = (name) => { if (seen.has(name)) return true; const found = named.get(name); if (!found) return false; seen.add(name); found.forEach(all); return true; };
    /** What an expression can come to. */
    const value = (n) => {
      if (isText(n)) { if (/[a-z]/i.test(n.text)) texts.add(n.text); return; }
      if (ts.isParenthesizedExpression(n) || ts.isSpreadElement(n)) return value(n.expression);
      if (ts.isConditionalExpression(n)) { value(n.whenTrue); value(n.whenFalse); return; }
      if (ts.isArrayLiteralExpression(n)) { n.elements.forEach(value); return; }
      if (ts.isBinaryExpression(n)) { value(n.left); value(n.right); return; }
      if (ts.isCallExpression(n) && /\.pick$/.test(n.expression.getText())) { n.arguments.forEach(value); return; }
      let base = n; while (ts.isElementAccessExpression(base) || ts.isPropertyAccessExpression(base)) base = base.expression;
      if (ts.isIdentifier(base) && table(base.text)) return;
      missed.push(`${area}/${file}: ${n.getText()}`);
    };
    const visit = (n) => {
      if (ts.isArrayLiteralExpression(n) && n.elements.length === 2 && isText(n.elements[0]) && n.elements[0].text === "box") value(n.elements[1]);
      if (ts.isCallExpression(n) && n.expression.getText() === "box" && /player$/.test(n.arguments[0]?.getText() ?? "")) n.arguments.slice(1).forEach(value);
      ts.forEachChild(n, visit);
    };
    visit(tree); for (const name of tables[file.split(".")[0]] ?? []) if (!table(name)) throw new Error(`${area}/${file}: no ${name}`);
  }
  return { texts: [...texts], missed: [...new Set(missed)] };
}
module.exports = { boxes };
