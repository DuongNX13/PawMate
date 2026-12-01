import {validatePublicPack} from './validate-day137-public-r8.mjs';
export function snapshotContract(schema){
  const tables=[...schema.matchAll(/@@map\("([a-z_]+)"\)/g)].map(m=>m[1]);
  if(tables.length<20||new Set(tables).size!==tables.length)throw new Error('SCHEMA_TABLE_CONTRACT');
  return {tables,query:`SELECT jsonb_object_agg(name,value) FROM (${tables.map(t=>`SELECT '${t}' name,jsonb_build_object('count',count(*),'contentHash',md5(coalesce(string_agg(row_to_json(t)::text,'' ORDER BY row_to_json(t)::text),''))) value FROM "${t}" t`).join(' UNION ALL ')}) s;`};
}
export function validatePublicPackSql(pack,schema){
  const base=validatePublicPack(pack),errors=[...base.errors],contract=snapshotContract(schema);
  for(const c of pack.results.cases){
    try{
      const s=pack.loadReference(c.sqlRef);
      if(s.query!==contract.query||s.command?.at(-1)!==contract.query)errors.push(c.id+':FULL_SCHEMA_QUERY_BINDING');
      for(const state of [s.before,s.after])if(JSON.stringify(Object.keys(state).sort())!==JSON.stringify([...contract.tables].sort()))errors.push(c.id+':FULL_SCHEMA_TABLE_SET');
    }catch(e){errors.push(c.id+':SQL_BINDING:'+e.message);}
  }
  return {...base,errors,verdict:errors.length?'PARTIAL':'PASS_PUBLIC_SLICE',schemaTables:contract.tables.length};
}
