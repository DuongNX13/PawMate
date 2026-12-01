import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath}from'node:url';
import {buildCatalog as buildHistorical,validateCatalog as validateHistorical}from'./consolidate-day137-acceptance-r21.mjs';
import {PENDING_STATE_RECIPES,validatePendingStateRecipes}from'./day137-pending-state-recipes-r22.mjs';
export function buildCatalog(root){const catalog=buildHistorical(root);for(const row of catalog.stateObligations){if(row.proposedRecipe)row.proposedRecipe=structuredClone(PENDING_STATE_RECIPES.find(r=>r.id===row.id));}catalog.revision='R22';validateCatalog(root,catalog);return catalog;}
export function validateCatalog(root,catalog){validateHistorical(root,catalog);validatePendingStateRecipes({root,recipes:catalog.stateObligations.filter(r=>r.proposedRecipe).map(r=>r.proposedRecipe)});assert.equal(catalog.revision,'R22');return true;}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const root=path.resolve(import.meta.dirname,'../../..'),out=path.join(root,'output-evidence/security/day137/d137-contract-20261005-r22');assert(!fs.existsSync(out),'IMMUTABLE_RUN');const catalog=buildCatalog(root);fs.mkdirSync(out,{recursive:true});
 const summary={verdict:'PASS_REFERENCE_VALIDATION_NOT_PRODUCT_ACCEPTANCE',revision:'R22',baseline:325,existingBindingsToValidate:catalog.existingBindingsToValidate,pendingBaseline:catalog.pendingBaseline,states:59,existingRecipeBindings:44,concreteRecipesNotExecuted:15,resourceStateContractComplete:false,fullDay137Acceptance:false};
 fs.writeFileSync(path.join(out,'acceptance-contract.json'),JSON.stringify(catalog,null,2)+'\n',{flag:'wx'});fs.writeFileSync(path.join(out,'validation.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(summary));
}
