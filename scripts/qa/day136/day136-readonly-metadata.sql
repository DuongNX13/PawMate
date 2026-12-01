-- Day 136 entry preflight: metadata only.
-- This statement does not read application rows and performs no mutation.
WITH public_relations AS (
  SELECT
    n.nspname AS schema_name,
    c.relname AS relation_name,
    CASE c.relkind
      WHEN 'r' THEN 'table'
      WHEN 'p' THEN 'partitioned_table'
      WHEN 'v' THEN 'view'
      WHEN 'm' THEN 'materialized_view'
    END AS relation_type,
    pg_get_userbyid(c.relowner) AS owner_name,
    c.relrowsecurity AS rls_enabled,
    c.relforcerowsecurity AS rls_forced,
    COALESCE(c.reloptions, ARRAY[]::text[]) AS relation_options
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind IN ('r', 'p', 'v', 'm')
    AND NOT EXISTS (
      SELECT 1
      FROM pg_depend d
      JOIN pg_extension e ON e.oid = d.refobjid
      WHERE d.classid = 'pg_class'::regclass
        AND d.objid = c.oid
        AND d.deptype = 'e'
    )
),
policies AS (
  SELECT
    schemaname AS schema_name,
    tablename AS table_name,
    policyname AS policy_name,
    permissive,
    roles,
    cmd,
    qual,
    with_check
  FROM pg_policies
  WHERE schemaname IN ('public', 'storage')
),
role_grant_rows AS (
  SELECT
    table_schema AS schema_name,
    table_name,
    grantee,
    privilege_type,
    is_grantable
  FROM information_schema.role_table_grants
  WHERE (
      table_schema = 'storage'
      OR (
        table_schema = 'public'
        AND EXISTS (
          SELECT 1
          FROM public_relations t
          WHERE t.schema_name = role_table_grants.table_schema
            AND t.relation_name = role_table_grants.table_name
        )
      )
    )
    AND grantee IN ('anon', 'authenticated', 'service_role')
),
role_grants AS (
  SELECT
    schema_name,
    table_name,
    grantee,
    jsonb_agg(privilege_type ORDER BY privilege_type) AS privileges,
    bool_or(is_grantable = 'YES') AS any_grantable
  FROM role_grant_rows
  GROUP BY schema_name, table_name, grantee
),
public_functions AS (
  SELECT
    n.nspname AS schema_name,
    p.proname AS function_name,
    pg_get_function_identity_arguments(p.oid) AS identity_arguments,
    pg_get_userbyid(p.proowner) AS owner_name,
    p.prosecdef AS security_definer,
    COALESCE(array_to_string(p.proconfig, ','), '') AS function_config
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND NOT EXISTS (
      SELECT 1
      FROM pg_depend d
      JOIN pg_extension e ON e.oid = d.refobjid
      WHERE d.classid = 'pg_proc'::regclass
        AND d.objid = p.oid
        AND d.deptype = 'e'
    )
),
function_grants AS (
  SELECT
    g.routine_schema AS schema_name,
    g.routine_name AS function_name,
    g.grantee,
    g.privilege_type,
    g.is_grantable
  FROM information_schema.role_routine_grants g
  JOIN public_functions f
    ON f.schema_name = g.routine_schema
   AND f.function_name = g.routine_name
  WHERE g.grantee IN ('anon', 'authenticated', 'service_role')
),
public_sequences AS (
  SELECT
    n.nspname AS schema_name,
    c.relname AS sequence_name,
    pg_get_userbyid(c.relowner) AS owner_name,
    jsonb_build_object(
      'anon_usage', has_sequence_privilege('anon', c.oid, 'USAGE'),
      'anon_select', has_sequence_privilege('anon', c.oid, 'SELECT'),
      'anon_update', has_sequence_privilege('anon', c.oid, 'UPDATE'),
      'authenticated_usage', has_sequence_privilege('authenticated', c.oid, 'USAGE'),
      'authenticated_select', has_sequence_privilege('authenticated', c.oid, 'SELECT'),
      'authenticated_update', has_sequence_privilege('authenticated', c.oid, 'UPDATE'),
      'service_role_usage', has_sequence_privilege('service_role', c.oid, 'USAGE'),
      'service_role_select', has_sequence_privilege('service_role', c.oid, 'SELECT'),
      'service_role_update', has_sequence_privilege('service_role', c.oid, 'UPDATE')
    ) AS privileges
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind = 'S'
),
role_attributes AS (
  SELECT
    rolname,
    rolsuper,
    rolinherit,
    rolcreaterole,
    rolcreatedb,
    rolcanlogin,
    rolreplication,
    rolbypassrls
  FROM pg_roles
  WHERE rolname IN ('postgres', 'anon', 'authenticated', 'service_role', 'authenticator')
),
pawmate_roles AS (
  SELECT
    rolname,
    rolsuper,
    rolinherit,
    rolcreaterole,
    rolcreatedb,
    rolcanlogin,
    rolreplication,
    rolbypassrls,
    rolconnlimit
  FROM pg_roles
  WHERE rolname LIKE 'pawmate\_%' ESCAPE '\\'
),
pawmate_memberships AS (
  SELECT
    granted.rolname AS granted_role,
    member.rolname AS member_role,
    grantor.rolname AS grantor_role,
    membership.admin_option
  FROM pg_auth_members membership
  JOIN pg_roles granted ON granted.oid = membership.roleid
  JOIN pg_roles member ON member.oid = membership.member
  JOIN pg_roles grantor ON grantor.oid = membership.grantor
  WHERE granted.rolname LIKE 'pawmate\_%' ESCAPE '\\'
     OR member.rolname LIKE 'pawmate\_%' ESCAPE '\\'
),
pawmate_role_grant_rows AS (
  SELECT
    g.table_schema AS schema_name,
    g.table_name,
    g.grantee,
    g.privilege_type,
    g.is_grantable
  FROM information_schema.role_table_grants g
  WHERE g.table_schema = 'public'
    AND g.grantee LIKE 'pawmate\_%' ESCAPE '\\'
    AND EXISTS (
      SELECT 1
      FROM public_relations relation
      WHERE relation.schema_name = g.table_schema
        AND relation.relation_name = g.table_name
    )
),
pawmate_role_grants AS (
  SELECT
    schema_name,
    table_name,
    grantee,
    jsonb_agg(privilege_type ORDER BY privilege_type) AS privileges,
    bool_or(is_grantable = 'YES') AS any_grantable
  FROM pawmate_role_grant_rows
  GROUP BY schema_name, table_name, grantee
),
pawmate_function_grants AS (
  SELECT
    g.routine_schema AS schema_name,
    g.routine_name AS function_name,
    g.grantee,
    g.privilege_type,
    g.is_grantable
  FROM information_schema.role_routine_grants g
  JOIN public_functions f
    ON f.schema_name = g.routine_schema
   AND f.function_name = g.routine_name
  WHERE g.grantee LIKE 'pawmate\_%' ESCAPE '\\'
),
pawmate_sequence_privileges AS (
  SELECT
    sequence.sequence_name,
    role.rolname AS role_name,
    has_sequence_privilege(role.rolname, format('public.%I', sequence.sequence_name), 'USAGE') AS has_usage,
    has_sequence_privilege(role.rolname, format('public.%I', sequence.sequence_name), 'SELECT') AS has_select,
    has_sequence_privilege(role.rolname, format('public.%I', sequence.sequence_name), 'UPDATE') AS has_update
  FROM public_sequences sequence
  CROSS JOIN pawmate_roles role
),
default_acl_rows AS (
  SELECT
    owner.rolname AS owner_name,
    namespace.nspname AS schema_name,
    acl.defaclobjtype AS object_type,
    CASE
      WHEN expanded.grantee = 0 THEN 'PUBLIC'
      ELSE pg_get_userbyid(expanded.grantee)
    END AS grantee,
    expanded.privilege_type,
    expanded.is_grantable
  FROM pg_default_acl acl
  JOIN pg_roles owner ON owner.oid = acl.defaclrole
  JOIN pg_namespace namespace ON namespace.oid = acl.defaclnamespace
  CROSS JOIN LATERAL aclexplode(acl.defaclacl) expanded
  WHERE namespace.nspname = 'public'
),
schema_privileges AS (
  SELECT
    role_name,
    schema_name,
    has_schema_privilege(role_name, schema_name, 'USAGE') AS has_usage,
    has_schema_privilege(role_name, schema_name, 'CREATE') AS has_create
  FROM unnest(ARRAY['anon', 'authenticated', 'service_role']) AS role_name
  CROSS JOIN unnest(ARRAY['public', 'storage']) AS schema_name
),
publications AS (
  SELECT
    p.pubname AS publication_name,
    p.puballtables AS all_tables,
    COALESCE(
      (
        SELECT jsonb_agg(
          jsonb_build_object('schema_name', pt.schemaname, 'table_name', pt.tablename)
          ORDER BY pt.schemaname, pt.tablename
        )
        FROM pg_publication_tables pt
        WHERE pt.pubname = p.pubname
      ),
      '[]'::jsonb
    ) AS tables
  FROM pg_publication p
),
event_triggers AS (
  SELECT
    evtname AS trigger_name,
    evtevent AS event_name,
    evtenabled AS enabled_mode,
    evtfoid::regprocedure::text AS function_name,
    evttags AS tags
  FROM pg_event_trigger
),
storage_buckets AS (
  SELECT
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
  FROM storage.buckets
)
SELECT jsonb_build_object(
  'captured_at', now(),
  'database', current_database(),
  'current_user', current_user,
  'public_relations', COALESCE((SELECT jsonb_agg(to_jsonb(t) ORDER BY relation_type, relation_name) FROM public_relations t), '[]'::jsonb),
  'policies', COALESCE((SELECT jsonb_agg(to_jsonb(p) ORDER BY schema_name, table_name, policy_name) FROM policies p), '[]'::jsonb),
  'role_grants', COALESCE((SELECT jsonb_agg(to_jsonb(g) ORDER BY schema_name, table_name, grantee) FROM role_grants g), '[]'::jsonb),
  'public_functions', COALESCE((SELECT jsonb_agg(to_jsonb(f) ORDER BY function_name, identity_arguments) FROM public_functions f), '[]'::jsonb),
  'function_grants', COALESCE((SELECT jsonb_agg(to_jsonb(g) ORDER BY schema_name, function_name, grantee) FROM function_grants g), '[]'::jsonb),
  'public_sequences', COALESCE((SELECT jsonb_agg(to_jsonb(s) ORDER BY sequence_name) FROM public_sequences s), '[]'::jsonb),
  'role_attributes', COALESCE((SELECT jsonb_agg(to_jsonb(r) ORDER BY rolname) FROM role_attributes r), '[]'::jsonb),
  'pawmate_roles', COALESCE((SELECT jsonb_agg(to_jsonb(r) ORDER BY rolname) FROM pawmate_roles r), '[]'::jsonb),
  'pawmate_memberships', COALESCE((SELECT jsonb_agg(to_jsonb(m) ORDER BY granted_role, member_role) FROM pawmate_memberships m), '[]'::jsonb),
  'pawmate_role_grants', COALESCE((SELECT jsonb_agg(to_jsonb(g) ORDER BY schema_name, table_name, grantee) FROM pawmate_role_grants g), '[]'::jsonb),
  'pawmate_function_grants', COALESCE((SELECT jsonb_agg(to_jsonb(g) ORDER BY schema_name, function_name, grantee) FROM pawmate_function_grants g), '[]'::jsonb),
  'pawmate_sequence_privileges', COALESCE((SELECT jsonb_agg(to_jsonb(s) ORDER BY sequence_name, role_name) FROM pawmate_sequence_privileges s), '[]'::jsonb),
  'default_acl_rows', COALESCE((SELECT jsonb_agg(to_jsonb(a) ORDER BY owner_name, schema_name, object_type, grantee, privilege_type) FROM default_acl_rows a), '[]'::jsonb),
  'schema_privileges', COALESCE((SELECT jsonb_agg(to_jsonb(s) ORDER BY schema_name, role_name) FROM schema_privileges s), '[]'::jsonb),
  'publications', COALESCE((SELECT jsonb_agg(to_jsonb(p) ORDER BY publication_name) FROM publications p), '[]'::jsonb),
  'event_triggers', COALESCE((SELECT jsonb_agg(to_jsonb(e) ORDER BY trigger_name) FROM event_triggers e), '[]'::jsonb),
  'storage_buckets', COALESCE((SELECT jsonb_agg(to_jsonb(b) ORDER BY name) FROM storage_buckets b), '[]'::jsonb)
) AS day136_metadata;
