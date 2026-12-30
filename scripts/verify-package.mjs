import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { collectArtwork } from './build.mjs';
import { catalog } from './lib/generators/catalog.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=name=>JSON.parse(readFileSync(new URL('../'+name,import.meta.url),'utf8'));
const manifest=read('package.json'),lock=read('package-lock.json');
assert.equal(manifest.name,'@shaitanishakti/icons');
assert.equal(lock.name,manifest.name);assert.equal(lock.version,manifest.version);
assert.equal(lock.packages[''].version,manifest.version);assert.equal(lock.packages[''].name,manifest.name);
assert.equal(manifest.license,'SEE LICENSE IN ARTWORK_LICENSE.md');
assert.equal(lock.packages[''].license,manifest.license);
assert.equal(Object.keys(manifest.dependencies??{}).length,0);
const items=collectArtwork(root);
assert.deepEqual(read('dist/catalog.json'),catalog(items));
for(const item of items.filter(i=>i.category==='brand')){
  assert.ok(item.metadata.ownership.distributionApproved&&item.metadata.ownership.recoloringApproved,'Brand permission declarations required');
  assert.notEqual(item.metadata.artworkLicense.identifier,'TEST-FIXTURE','Synthetic validation fixture cannot be shipped');
}
const npm=process.platform==='win32'?'npm.cmd':'npm';
const [pack]=JSON.parse(execFileSync(npm,['pack','--dry-run','--ignore-scripts','--json'],{cwd:root,encoding:'utf8'}));
assert.equal(pack.name,manifest.name);assert.equal(pack.version,manifest.version);
const paths=new Set(pack.files.map(f=>f.path));
const expected=new Set(['package.json','README.md','LICENSE','ARTWORK_LICENSE.md','dist/esm/index.js','dist/cjs/index.cjs','dist/types/index.d.ts','dist/types/index.d.cts','dist/metadata.json','dist/ATTRIBUTIONS.md','dist/catalog.json','dist/ARTWORK_ATTRIBUTIONS.md']);
for(const item of items){
  const {slug,category}=item;
  const brand=category==='brand';
  const prefix=brand?'brands/':'';
  expected.add('dist/esm/'+prefix+slug+'.js');
  expected.add('dist/cjs/'+prefix+slug+'.cjs');
  expected.add('dist/types/'+item.directory+'/'+slug+'.d.ts');
  expected.add('dist/types/'+item.directory+'/'+slug+'.d.cts');
  if(brand)expected.add('dist/svg/brands/'+slug+'.svg');
  else{expected.add('avatars/'+slug+'.svg');expected.add('avatars/'+slug+'.json');}
}
if(items.some(i=>i.category==='brand')){expected.add('dist/esm/_brand-runtime.js');expected.add('dist/cjs/_brand-runtime.cjs');}
assert.deepEqual([...paths].sort(),[...expected].sort(),'Unexpected or missing npm package files');
console.log(JSON.stringify({package:pack.name,version:pack.version,files:paths.size,compressedBytes:pack.size,unpackedBytes:pack.unpackedSize,avatars:items.filter(i=>i.category==='avatar').length,brands:items.filter(i=>i.category==='brand').length},null,2));
