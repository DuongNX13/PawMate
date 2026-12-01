import assert from 'node:assert/strict';
import {observedShell} from './observed-shell.mjs';

// One diagnostic boundary for shell, push, install and binary screencap.
// No retry, fallback, timeout extension, or interpretation of partial success.
export function observedAdb({args,options,identity,execute,record,...clock}) {
  assert(Array.isArray(args)&&args.length>0&&args.every(a=>typeof a==='string'));
  assert(options&&Number.isFinite(options.timeout)&&options.timeout>0);
  const command=JSON.stringify(args);
  if(process.env.D122_MUTATE_ADB_OBSERVATION==='1'&&!args.includes('shell')) {
    return execute(args,options); // Counterfactual restores the unobserved path.
  }
  return observedShell({command,identity:{...identity,operation:args[2]??null},
    execute:()=>execute(args,options),record,...clock});
}
