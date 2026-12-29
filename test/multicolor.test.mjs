import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRequire } from 'node:module';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, symlinkSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { build, collect } from '../scripts/build.mjs';
import { buildSite } from '../scripts/build-site.mjs';
import { brandSvg } from '../scripts/lib/generators/brand.mjs';
import { resolveColors, resolveBrandDimensions } from '../scripts/lib/brand-runtime.mjs';
import { buildSync } from 'esbuild';
import { SaxesParser } from 'saxes';

const render=(Component,props={})=>renderToStaticMarkup(createElement(Component,props));
let root, brand, esm, cjs, fixtureRequire;
before(async()=>{
  root=mkdtempSync(join(tmpdir(),'multicolor-test-'));
  for(const p of ['avatars','site','package.json','LICENSE','ARTWORK_LICENSE.md','README.md'])cpSync(resolve(p),join(root,p),{recursive:true});
  cpSync(resolve('test/fixtures/brands'),join(root,'brands'),{recursive:true});
  symlinkSync(resolve('node_modules'),join(root,'node_modules'),'dir');
  brand=build(root).find(item=>item.category==='brand');
  fixtureRequire=createRequire(join(root,'consumer.cjs'));
  esm=await import(pathToFileURL(join(root,'dist/esm/index.js')));
  cjs=fixtureRequire('@shaitanishakti/icons');
});
after(()=>{if(root)rmSync(root,{recursive:true,force:true});});
function parseMarkup(svg) {
  const stack=[], paths=[], groups=[];let rootAttrs;
  const parser=new SaxesParser({xmlns:false});
  parser.on('opentag',tag=>{
    if(tag.name==='svg')rootAttrs=tag.attributes;
    if(tag.name==='path')paths.push(tag.attributes);
    if(tag.name==='g')groups.push(tag.attributes);
    stack.push(tag.name);
  });
  parser.on('closetag',()=>stack.pop());
  parser.write(svg).close();
  return {root:rootAttrs,paths,groups};
}

test('React brand ESM and CJS preserve default geometry, transforms and fixed details',()=>{
  const html=render(esm.SyntheticMark);
  assert.equal(html,render(cjs.SyntheticMark));
  const actual=parseMarkup(html), source=parseMarkup(readFileSync(join(root,'brands/synthetic-mark.svg'),'utf8'));
  assert.equal(actual.root.viewBox,'-2 0 80.5 24');
  assert.equal(actual.root.width,'161');assert.equal(actual.root.height,'48');
  assert.equal(actual.root.role,'img');assert.equal(actual.root['aria-label'],'Synthetic mark');
  assert.deepEqual(actual.paths.map(p=>p.d),source.paths.map(p=>p.d));
  assert.deepEqual(actual.groups.map(p=>p.transform),source.groups.map(p=>p.transform));
  assert.equal(actual.groups[0].fill,'#336699');assert.equal(actual.paths[1].opacity,'0.49');assert.equal(actual.paths[1].fill,'#001932');
  assert.equal(actual.paths[2].stroke,'#ff7722');assert.equal(actual.paths[2]['stroke-width'],'2');
  assert.equal(actual.paths[5].fill,'#fff');assert.equal(actual.paths[5]['fill-opacity'],'.24');
  assert.doesNotMatch(html,/data-(?:fill|stroke)-slot/);
  assert.equal(render(esm.SyntheticMark,{className:'custom',role:'presentation','aria-hidden':true}).includes('aria-label='),false);
  assert.match(render(esm.SyntheticMark,{'aria-labelledby':'my-label'}),/aria-labelledby="my-label"/);
  assert.doesNotMatch(render(esm.SyntheticMark,{'aria-labelledby':'my-label'}),/aria-label="/);
  for(const item of collect()){
    const old=render(esm[item.component],{size:42,color:'red','aria-label':'Avatar'});
    assert.equal(old,render(cjs[item.component],{size:42,color:'red','aria-label':'Avatar'}));
    assert.match(old,/color="red"/);
  }
});
test('grouped overrides win over named slots and generic colors; fixed paints remain unchanged',()=>{
  const props={colors:{primary:'#123456',accent:'#010203',first:'#abcdef'},accentColor:'#ff0000',firstColor:'#111111',secondColor:'#222222',textColor:'#ffffff'};
  const markup=render(esm.SyntheticMark,props), result=parseMarkup(markup);
  assert.equal(result.groups[0].fill,'#123456');
  assert.equal(result.paths[2].stroke,'#ff0000');
  assert.equal(result.paths[3].fill,'#ffffff');assert.equal(result.paths[4].fill,'#ffffff');
  assert.equal(result.paths[1].fill,'#001932');assert.equal(result.paths[5].fill,'#fff');
  for(const prop of ['colors','primaryColor','accentColor','textColor','firstColor','secondColor'])assert.ok(!Object.hasOwn(result.root,prop));
  assert.throws(()=>render(esm.SyntheticMark,{colors:{unknown:'#fff'}}),/Unknown color slot/);
  for(const value of ['url(https://example.com/a)','var(--unsafe)','#ff00xx',null,'#fff\n'])assert.throws(()=>resolveColors(brand.metadata,{primaryColor:value}),/hex color/);
});
test('brand dimensions and native SVG properties preserve aspect ratio and lock viewBox',()=>{
  const spec={...brand,...brand.metadata};
  assert.deepEqual(resolveBrandDimensions(spec,{width:161}),{width:161,height:48});
  assert.deepEqual(resolveBrandDimensions(spec,{height:24}),{width:80.5,height:24});
  assert.deepEqual(resolveBrandDimensions(spec,{size:161}),{width:161,height:48});
  assert.deepEqual(resolveBrandDimensions(spec,{width:'100%'}),{width:'100%',height:'auto'});
  assert.deepEqual(resolveBrandDimensions(spec,{height:'2rem'}),{width:'auto',height:'2rem'});
  const rootAttrs=parseMarkup(render(esm.SyntheticMark,{width:100,height:100,size:200,viewBox:'0 0 1 1',preserveAspectRatio:'none',id:'brand',children:'unsafe'})).root;
  assert.equal(rootAttrs.width,'100');assert.equal(rootAttrs.height,'100');assert.equal(rootAttrs.viewBox,brand.viewBox);assert.equal(rootAttrs.preserveAspectRatio,'xMidYMid meet');assert.equal(rootAttrs.id,'brand');
  for(const width of [0,-1,Infinity,'url(https://x)','-2px'])assert.throws(()=>resolveBrandDimensions(spec,{width}),/positive|length/);
});
test('standalone SVG uses safe grouped CSS variables; categorized exports resolve',()=>{
  const standalone=readFileSync(fixtureRequire.resolve('@shaitanishakti/icons/brands/synthetic-mark.svg'),'utf8');
  assert.match(standalone,/fill:var\(--shaitanishakti-synthetic-mark-text-color, var\(--shaitanishakti-synthetic-mark-first-color, #334455\)\)/);
  assert.match(standalone,/stroke:var\(--shaitanishakti-synthetic-mark-accent-color, #ff7722\)/);
  assert.match(standalone,/License\/permission: TEST-FIXTURE/);
  const fixed=brandSvg(brand,{textColor:'#ffffff'},{cssVariables:false});
  assert.doesNotMatch(fixed,/var\(/);assert.equal(parseMarkup(fixed).paths[3].fill,'#ffffff');
  assert.equal(render(fixtureRequire('@shaitanishakti/icons/brands/synthetic-mark').SyntheticMark),render(esm.SyntheticMark));
  assert.equal(render(fixtureRequire('@shaitanishakti/icons/avatars/mohit').Mohit),render(esm.Mohit));
  assert.equal(fixtureRequire.resolve('@shaitanishakti/icons/avatars/mohit.svg'),fixtureRequire.resolve('@shaitanishakti/icons/mohit.svg'));
  const catalog=fixtureRequire('@shaitanishakti/icons/catalog.json');
  assert.equal(catalog.schemaVersion,1);
  const brandEntry=catalog.items.find(a=>a.category==='brand');assert.equal(brandEntry.artworkLicense.identifier,'TEST-FIXTURE');
  assert.equal(brandEntry.ownership.brandOwner,'Synthetic test artwork');assert.equal(brandEntry.svgPath,'brands/synthetic-mark.svg');
  assert.ok(!Object.hasOwn(brandEntry,'tree'));
  assert.ok(fixtureRequire('@shaitanishakti/icons/metadata.json').every(a=>a.license==='CC-BY-4.0'&&!Object.hasOwn(a,'category')));
  assert.match(readFileSync(fixtureRequire.resolve('@shaitanishakti/icons/artwork-attributions.md'),'utf8'),/TEST-FIXTURE/);
});
test('generated component typings cover both TS module formats and reject unknown props',()=>{
  writeFileSync(join(root,'usage.tsx'),`import {createRef} from 'react';
import {SyntheticMark, type SyntheticMarkProps, Mohit} from '@shaitanishakti/icons';
import {SyntheticMark as Direct} from '@shaitanishakti/icons/brands/synthetic-mark';
const props:SyntheticMarkProps={primaryColor:'#123',colors:{accent:'#222'},textColor:'#fff',width:100};
const icon=<SyntheticMark {...props} ref={createRef<SVGSVGElement>()}/>;
const direct=<Direct size="2rem" />;
const avatar=<Mohit size={24} color="red"/>;
// @ts-expect-error invalid color property
const invalid=<SyntheticMark unknownColor="#fff"/>;
// @ts-expect-error invalid slot
const invalidMap=<SyntheticMark colors={{unknown:'#fff'}}/>;
void [icon,direct,avatar,invalid,invalidMap];`);
  writeFileSync(join(root,'usage.cts'),`import icons = require('@shaitanishakti/icons');
import direct = require('@shaitanishakti/icons/brands/synthetic-mark');
const props: icons.SyntheticMarkProps={textColor:'#fff'};
const component=direct.SyntheticMark;
void [props,component];`);
  execFileSync(process.execPath,[resolve('node_modules/typescript/bin/tsc'),'--strict','--noEmit','--jsx','react-jsx','--module','nodenext','usage.tsx','usage.cts'],{cwd:root,stdio:'pipe'});
});
test('tree-shaking removes unused brand and avatar geometry from ESM bundles',()=>{
  function bundle(component){
    const result=buildSync({stdin:{contents:"import { "+component+" } from '@shaitanishakti/icons'; console.log("+component+");",resolveDir:root,sourcefile:'entry.mjs'},bundle:true,format:'esm',platform:'browser',external:['react'],minify:true,treeShaking:true,metafile:true,write:false});
    return Object.values(result.metafile.outputs)[0].inputs;
  }
  const avatar=bundle('Mohit'), logo=bundle('SyntheticMark');
  const included=(inputs,suffix)=>Object.entries(inputs).some(([name,value])=>name.endsWith(suffix)&&value.bytesInOutput>0);
  assert.ok(included(avatar,'mohit.js'));assert.ok(!included(avatar,'synthetic-mark.js'));
  assert.ok(included(logo,'synthetic-mark.js'));assert.ok(!included(logo,'mohit.js'));assert.ok(!included(logo,'pradeep.js'));
});
test('site build includes brand assets, geometry and shared runtime with no source CSS',()=>{
  buildSite(root);
  const data=JSON.parse(readFileSync(join(root,'site-dist/catalog.json'),'utf8'));
  assert.ok(data.items.some(a=>a.category==='brand'&&a.tree.children.length===2));
  assert.ok(data.items.some(a=>a.category==='avatar'&&a.paths.length));
  assert.equal(readFileSync(join(root,'site-dist/brands/synthetic-mark.svg'),'utf8'),readFileSync(join(root,'dist/svg/brands/synthetic-mark.svg'),'utf8'));
  assert.match(readFileSync(join(root,'site-dist/brand-runtime.mjs'),'utf8'),/resolveColors/);
});
test('synthetic package tarball installs in a clean consumer and exposes genuine brand exports',()=>{
  const packdir=join(root,'packed');mkdirSync(packdir);
  const npm=process.platform==='win32'?'npm.cmd':'npm';
  const result=JSON.parse(execFileSync(npm,['pack','--ignore-scripts','--json','--pack-destination',packdir],{cwd:root,encoding:'utf8'}))[0];
  const files=result.files.map(f=>f.path);
  assert.ok(files.includes('dist/svg/brands/synthetic-mark.svg'));
  assert.ok(files.includes('dist/esm/brands/synthetic-mark.js'));
  assert.ok(files.includes('dist/types/brands/synthetic-mark.d.cts'));
  assert.ok(files.every(p=>!p.startsWith('test/')&&!p.startsWith('brands/')&&!p.startsWith('scripts/')&&!p.startsWith('site/')));
  const consumer=join(root,'consumer');mkdirSync(consumer);
  writeFileSync(join(consumer,'package.json'),JSON.stringify({private:true,type:'module'}));
  // The package is actually extracted by npm in a fresh consumer; React is a
  // local file dependency to make the test deterministic and network-free.
  execFileSync(npm,['install','--ignore-scripts','--offline','--no-audit','--no-fund','--package-lock=false','--legacy-peer-deps',join(packdir,result.filename),resolve('node_modules/react')],{cwd:consumer,stdio:'pipe'});
  writeFileSync(join(consumer,'verify.mjs'),`import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import { SyntheticMark, Mohit } from '@shaitanishakti/icons';
import { SyntheticMark as Direct } from '@shaitanishakti/icons/brands/synthetic-mark';
const require=createRequire(import.meta.url);
assert.equal(SyntheticMark,Direct);
assert.ok(Mohit);
assert.ok(require('@shaitanishakti/icons').SyntheticMark);
assert.ok(require.resolve('@shaitanishakti/icons/brands/synthetic-mark.svg'));
assert.ok(require.resolve('@shaitanishakti/icons/mohit.svg'));
assert.equal(require('@shaitanishakti/icons/catalog.json').schemaVersion,1);
`);
  execFileSync(process.execPath,['verify.mjs'],{cwd:consumer,stdio:'pipe'});
});
