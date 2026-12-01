import fs from 'node:fs';
import assert from 'node:assert/strict';
const old='backend/scripts/day137-vet-decimal-diagnostic-r11.ts';
const text=fs.readFileSync(old,'utf8');
assert(text.includes("assert.equal(cases[0].constructor, 'Decimal');"));
const next=text.replace("inputType: typeof value,", "inputType: typeof value,\n      isPrismaDecimal: Prisma.Decimal.isDecimal(value),")
 .replace("assert.equal(cases[0].constructor, 'Decimal');", "assert.equal(cases[0].isPrismaDecimal, true);");
fs.writeFileSync('backend/scripts/day137-vet-decimal-diagnostic-r11b.ts',next,{flag:'wx'});
console.log('Diagnostic identity correction only: use Decimal.isDecimal rather than minified constructor.name; original retained.');
