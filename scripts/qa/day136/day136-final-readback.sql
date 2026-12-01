-- Read-only final metadata and rollback oracle; no application values exported.
WITH app AS (
  SELECT c.oid,c.relname,c.relrowsecurity FROM pg_class c
  JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE n.nspname='public' AND c.relkind IN ('r','p')
    AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.classid='pg_class'::regclass
      AND d.objid=c.oid AND d.deptype='e')
), roles AS (
  SELECT rolname,rolcanlogin,rolinherit,rolsuper,rolcreatedb,rolcreaterole,
    rolreplication,rolbypassrls FROM pg_roles WHERE rolname IN
    ('pawmate_runtime','pawmate_reminder_worker','pawmate_scheduler')
), memberships AS (
  SELECT r.rolname AS role_name,u.rolname AS member_name,
    m.admin_option,m.inherit_option,m.set_option FROM pg_auth_members m
  JOIN pg_roles r ON r.oid=m.roleid JOIN pg_roles u ON u.oid=m.member
  WHERE (u.rolname=session_user AND r.rolname IN ('pawmate_runtime','pawmate_scheduler'))
     OR (u.rolname='pawmate_scheduler' AND r.rolname='pawmate_reminder_worker')
), functions AS (
  SELECT p.oid,p.oid::regprocedure::text AS signature,p.prosecdef,p.proconfig
  FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname='public' AND NOT EXISTS (SELECT 1 FROM pg_depend d
    WHERE d.classid='pg_proc'::regclass AND d.objid=p.oid AND d.deptype='e')
), sequences AS (
  SELECT c.oid,c.relname FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE n.nspname='public' AND c.relkind='S'
), forbidden_functions AS (
  SELECT f.signature,r.role_name FROM functions f CROSS JOIN unnest(ARRAY[
    'anon','authenticated','service_role','pawmate_runtime',
    'pawmate_scheduler','pawmate_reminder_worker']) r(role_name)
  WHERE has_function_privilege(r.role_name,f.oid,'EXECUTE')
), sequence_matrix AS (
  SELECT s.relname,r.role_name,
    has_sequence_privilege(r.role_name,s.oid,'USAGE') AS usage,
    has_sequence_privilege(r.role_name,s.oid,'SELECT') AS select_privilege,
    has_sequence_privilege(r.role_name,s.oid,'UPDATE') AS update_privilege
  FROM sequences s CROSS JOIN unnest(ARRAY['anon','authenticated','service_role',
    'pawmate_runtime','pawmate_scheduler','pawmate_reminder_worker']) r(role_name)
), schema_matrix AS (
  SELECT r.role_name,has_schema_privilege(r.role_name,'public','CREATE') AS can_create
  FROM unnest(ARRAY['pawmate_runtime','pawmate_scheduler','pawmate_reminder_worker']) r(role_name)
), future_function_defaults AS (
  SELECT DISTINCT owner.rolname AS owner_name,
    EXISTS (SELECT 1 FROM aclexplode(COALESCE(d.defaclacl,acldefault('f',owner.oid))) acl
      WHERE acl.grantee=0 AND acl.privilege_type='EXECUTE') AS global_public_execute
  FROM app a JOIN pg_class c ON c.oid=a.oid JOIN pg_roles owner ON owner.oid=c.relowner
  LEFT JOIN pg_default_acl d ON d.defaclrole=owner.oid AND d.defaclnamespace=0 AND d.defaclobjtype='f'
), effective_table_privileges AS (
  SELECT a.relname,r.role_name,operation,
    has_table_privilege(r.role_name,a.oid,operation) AS table_privilege,
    CASE WHEN operation='DELETE' THEN has_table_privilege(r.role_name,a.oid,operation)
      ELSE has_any_column_privilege(r.role_name,a.oid,operation) END AS any_column_privilege
  FROM app a CROSS JOIN unnest(ARRAY['anon','authenticated','service_role',
    'pawmate_runtime','pawmate_scheduler','pawmate_reminder_worker']) r(role_name)
  CROSS JOIN unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE']) operation
)
SELECT jsonb_build_object(
  'marker','DAY136_FINAL_READBACK','captured_at',clock_timestamp(),
  'session_user',session_user,'current_user',current_user,
  'table_count',(SELECT count(*) FROM app),
  'rls_enabled_count',(SELECT count(*) FROM app WHERE relrowsecurity),
  'roles',(SELECT jsonb_agg(to_jsonb(r) ORDER BY rolname) FROM roles r),
  'memberships',(SELECT jsonb_agg(to_jsonb(m) ORDER BY member_name,role_name) FROM memberships m),
  'executor_membership_restored',(SELECT count(*)=2 AND bool_and(admin_option
    AND NOT inherit_option AND NOT set_option) FROM memberships WHERE member_name=session_user),
  'scheduler_inherits_worker',pg_has_role('pawmate_scheduler','pawmate_reminder_worker','USAGE'),
  'scheduler_can_set_worker',pg_has_role('pawmate_scheduler','pawmate_reminder_worker','SET'),
  'function_inventory',(SELECT COALESCE(jsonb_agg(to_jsonb(f) ORDER BY signature),'[]'::jsonb) FROM functions f),
  'forbidden_function_execute',(SELECT COALESCE(jsonb_agg(to_jsonb(f)),'[]'::jsonb) FROM forbidden_functions f),
  'sequence_matrix',(SELECT COALESCE(jsonb_agg(to_jsonb(s) ORDER BY relname,role_name),'[]'::jsonb) FROM sequence_matrix s),
  'schema_matrix',(SELECT jsonb_agg(to_jsonb(s) ORDER BY role_name) FROM schema_matrix s),
  'future_function_defaults',(SELECT jsonb_agg(to_jsonb(f) ORDER BY owner_name) FROM future_function_defaults f),
  'effective_table_privileges',(SELECT jsonb_agg(to_jsonb(e) ORDER BY relname,role_name,operation) FROM effective_table_privileges e),
  'storage_buckets',(SELECT jsonb_agg(jsonb_build_object('id',id,'public',public) ORDER BY id) FROM storage.buckets),
  'storage_policy_count',(SELECT count(*) FROM pg_policies WHERE schemaname='storage' AND tablename='objects'),
  'forbidden_probe_table_absent',to_regclass('public.d136_forbidden_probe') IS NULL
) AS day136_final_readback;
