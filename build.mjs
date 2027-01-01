import {cpSync,writeFileSync,rmSync} from 'node:fs';
const url=(process.env.SUPABASE_URL||'').trim().replace(/\/+$/,'');
const key=(process.env.SUPABASE_PUBLISHABLE_KEY||'').trim();
if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)){
  throw new Error('Set SUPABASE_URL to the project HTTPS URL and SUPABASE_PUBLISHABLE_KEY to the sb_publishable_... key. Never use a secret or service_role key.');
}
rmSync('dist',{recursive:true,force:true});cpSync('public','dist',{recursive:true});
writeFileSync('dist/config.js','window.NS_CONFIG = '+JSON.stringify({url,key})+';\n');
console.log('Static website built in dist.');
