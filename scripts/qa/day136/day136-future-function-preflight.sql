-- Metadata only. Capture exact GLOBAL default ACL before the proposed delta.
WITH owners AS (
  SELECT DISTINCT r.oid,r.rolname FROM pg_class c
  JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_roles r ON r.oid=c.relowner
  WHERE n.nspname='public' AND c.relkind IN ('r','p')
    AND NOT EXISTS (SELECT 1 FROM pg_depend dep WHERE dep.classid='pg_class'::regclass
      AND dep.objid=c.oid AND dep.deptype='e')
), baseline AS (
  SELECT o.rolname AS owner_name,d.defaclacl IS NOT NULL AS explicit_global_acl,
    COALESCE(d.defaclacl,acldefault('f',o.oid))::text AS effective_acl,
    (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC'
      ELSE pg_get_userbyid(a.grantee) END,'privilege',a.privilege_type,
      'grantable',a.is_grantable) ORDER BY a.grantee,a.privilege_type)
      FROM aclexplode(COALESCE(d.defaclacl,acldefault('f',o.oid))) a) AS grants
  FROM owners o LEFT JOIN pg_default_acl d ON d.defaclrole=o.oid
    AND d.defaclnamespace=0 AND d.defaclobjtype='f'
)
SELECT jsonb_build_object('marker','DAY136_FUTURE_DEFAULT_PREFLIGHT',
  'captured_at',clock_timestamp(),'current_user',current_user,
  'status',CASE WHEN EXISTS (SELECT 1 FROM baseline b,jsonb_array_elements(b.grants) g
    WHERE g->>'grantee'='PUBLIC' AND g->>'privilege'='EXECUTE')
    THEN 'BLOCKED_FUTURE_FUNCTION_DEFAULT' ELSE 'SAFE_DEFAULT' END,
  'baseline',(SELECT jsonb_agg(to_jsonb(b) ORDER BY owner_name) FROM baseline b),
  'baseline_fingerprint',(SELECT md5(jsonb_agg(to_jsonb(b) ORDER BY owner_name)::text) FROM baseline b),
  'application_rows_exported',0,'cloud_mutations',0) AS day136_future_default_preflight;
