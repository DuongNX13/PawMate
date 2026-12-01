// Local inert process fixture only: no imports, network, listeners or files.
console.log(JSON.stringify({ pid: process.pid, ppid: process.ppid, fixture: 'day137-inert-process-r26' }));
setTimeout(() => process.exit(0), 15000);
