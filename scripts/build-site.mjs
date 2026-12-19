import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { collect } from './build.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = join(root,'site-dist');
const avatars = collect(root);
rmSync(out,{recursive:true,force:true});
mkdirSync(join(out,'avatars'),{recursive:true});
cpSync(join(root,'site'),out,{recursive:true});
for(const avatar of avatars) cpSync(join(root,'avatars',avatar.slug+'.svg'),join(out,'avatars',avatar.slug+'.svg'));
writeFileSync(join(out,'catalog.json'),JSON.stringify(avatars.map(({metadata,...avatar})=>({...avatar,...metadata})),null,2)+'\n');
writeFileSync(join(out,'.nojekyll'),'');
console.log('Built gallery with '+avatars.length+' avatar(s) in site-dist/.');
