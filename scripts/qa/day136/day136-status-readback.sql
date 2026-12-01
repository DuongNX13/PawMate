-- Read-only presentation checkpoint, computed from effective global defaults.
SELECT CASE WHEN EXISTS (
  SELECT 1 FROM aclexplode(COALESCE(
    (SELECT defaclacl FROM pg_default_acl
     WHERE defaclrole='postgres'::regrole AND defaclnamespace=0 AND defaclobjtype='f'),
    acldefault('f','postgres'::regrole))) acl
  WHERE acl.grantee=0 AND acl.privilege_type='EXECUTE'
) THEN 'BLOCKED' ELSE 'PASS' END AS day136_future_default;
