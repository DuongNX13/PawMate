import fs from 'node:fs';import test from 'node:test';import assert from 'node:assert/strict';
import {loadPublicPack,validatePublicPack} from './validate-day137-public-r8.mjs';
import {validatePublicPackSql} from './day137-public-sql-r8b.mjs';
const root=process.cwd(),relative='output-evidence/security/day137/d137-local-public-20261002-r8',schema=fs.readFileSync('backend/prisma/schema.prisma','utf8');
test('real positive pack retains full schema association',()=>assert.equal(validatePublicPackSql(loadPublicPack(root,relative),schema).verdict,'PASS_PUBLIC_SLICE'));
test('counterfactual coherent SQL prefix bypass: old accepts, exact contract rejects',()=>{
  const s=loadPublicPack(root,relative),base=s.loadReference;s.loadReference=ref=>{const v=base(ref);if(v.query){v.query='SELECT jsonb_object_agg(name,value) FROM wrong_relation;';v.command[v.command.length-1]=v.query;}return v;};
  assert.equal(validatePublicPack(s).verdict,'PASS_PUBLIC_SLICE');
  assert.equal(validatePublicPackSql(s,schema).verdict,'PARTIAL');
});
test('same-sized wrong table set rejected without rewriting raw evidence',()=>{
  const s=loadPublicPack(root,relative),base=s.loadReference;s.loadReference=ref=>{const v=base(ref);if(v.query)for(const x of [v.before,v.after]){x.unapproved_table=x.users;delete x.users;}return v;};
  assert.equal(validatePublicPack(s).verdict,'PASS_PUBLIC_SLICE');assert.equal(validatePublicPackSql(s,schema).verdict,'PARTIAL');
});
