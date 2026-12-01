export function validateCleanup(x){
 const errors=[];
 if(x?.device_online_at_validation!==true)errors.push('device not online for restore readback');
 for(const k of ['settings_restored','network_restored','permissions_restored','collector_removed','serial_stopped','original_avd_unchanged','protected_unchanged','p_alias_absent'])if(x?.[k]!==true)errors.push(`${k} not proven`);
 const o=x?.owner;
 for(const k of ['pid','start_time','command_line','serial','clone_path'])if(o?.[k]===undefined||o[k]===null||String(o[k]).trim()==='')errors.push(`owner ${k} missing`);
 if(x?.settings_null_policy!=='delete')errors.push('null setting policy not proven');
 return {status:errors.length?'FAIL':'PASS',errors};
}
