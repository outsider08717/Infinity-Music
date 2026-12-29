// Generates a private key outside this project. Never print it or store it in the client.
const path=require('node:path');
const fs=require('node:fs');
const crypto=require('node:crypto');
const file=path.resolve(process.argv[2]||'.');
const relative=path.relative(path.resolve(__dirname,'..'),file);
if(!path.isAbsolute(process.argv[2]||'')||(!relative.startsWith('..'+path.sep)&&!path.isAbsolute(relative)))throw Error('Use an absolute path outside the repository');
const pair=crypto.generateKeyPairSync('ed25519');
fs.writeFileSync(file,pair.privateKey.export({type:'pkcs8',format:'pem'}),{flag:'wx',mode:0o600});
console.log('Public key (JSON string):',JSON.stringify(pair.publicKey.export({type:'spki',format:'pem'})));
