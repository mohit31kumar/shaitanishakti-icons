import { colorProp, isBrandColor, nodeAttributes, resolveColors, resolveBrandDimensions } from './brand-runtime.mjs';

const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
let catalog = [], selected = null, activeTag = '', activeCategory = '', timer, brandState = null;
const size = $('size'), color = $('color');
const defaultColor = value => value === 'dark' ? '#dcecdf' : '#1e3932';
const isBrand = item => item?.category === 'brand';
const github = item => item.contributor.github;
const buttonIds = ['copy-react','copy-svg','download','reset'];
function selectButtons(container, attr, active) {
  for (const button of container.querySelectorAll('button')) {
    const selected = button.dataset[attr] === active;
    button.classList.toggle('active',selected); button.setAttribute('aria-pressed',String(selected));
  }
}
function theme(value) {
  const previous = document.documentElement.dataset.theme || 'light';
  if (color.value === defaultColor(previous)) color.value = defaultColor(value);
  document.documentElement.dataset.theme = value;
  $('theme').textContent = value === 'dark' ? '☀' : '☾';
  $('theme').setAttribute('aria-label','Switch to ' + (value === 'dark' ? 'light' : 'dark') + ' theme');
  try { localStorage.setItem('icons-theme',value); } catch {}
  renderDetail();
}
function elSvg(type, attrs) {
  const el = document.createElementNS(NS,type);
  for (const [k,v] of Object.entries(attrs)) if (v !== undefined) el.setAttribute(k,String(v));
  return el;
}
function avatarSvg(item, extent, hue) {
  const el = elSvg('svg',{xmlns:NS,viewBox:item.viewBox,fill:'currentColor',width:extent,height:extent,'aria-hidden':'true'});
  el.style.color=hue;
  for (const path of item.paths) el.append(elSvg('path',{d:path.d,'fill-rule':path.fillRule}));
  return el;
}
function brandSvg(item, props, preview = true) {
  const colors = resolveColors(item,props), dims = resolveBrandDimensions(item,props);
  function render(node, root = false) {
    const attrs = nodeAttributes(node,colors);
    if (root) Object.assign(attrs,dims,{preserveAspectRatio:'xMidYMid meet',role:'img','aria-label':item.name});
    if (root && preview) { attrs['aria-hidden']='true'; delete attrs['aria-label']; delete attrs.role; }
    const element = elSvg(node.type,attrs);
    for (const child of node.children) element.append(render(child));
    return element;
  }
  return render(item.tree,true);
}
function showToast(message) { $('toast').textContent=message; $('toast').hidden=false; clearTimeout(timer); timer=setTimeout(()=>$('toast').hidden=true,2400); }
async function copy(value) {
  try { await navigator.clipboard.writeText(value); showToast('Copied to clipboard'); }
  catch { const ta=document.createElement('textarea'); ta.value=value; ta.style.position='fixed'; ta.style.opacity='0'; document.body.append(ta); ta.select(); try { showToast(document.execCommand('copy')?'Copied to clipboard':'Copy not available'); } finally { ta.remove(); } }
}
function brandProps() {
  const state = brandState;
  const props = state.locked ? { [state.axis]:state[state.axis] } : { width:state.width,height:state.height };
  for (const [key, value] of Object.entries(state.colors)) if (value !== selected.colorSlots[key].default) props[colorProp(key)]=value;
  for (const [key, group] of Object.entries(state.groups)) if (group.enabled) props[colorProp(key)]=group.value;
  return props;
}
function reactSnippet() {
  if (!selected) return '';
  const start = "import { " + selected.component + " } from '@shaitanishakti/icons';\n\n<" + selected.component;
  if (!isBrand(selected)) return start + " size={" + size.value + "} color=\"" + color.value + "\" />";
  return start + "\n" + Object.entries(brandProps()).map(([key,value])=>'  '+key+'='+ (typeof value==='number'?'{'+value+'}':JSON.stringify(value))).join('\n') + "\n/>";
}
function attributionText(item) {
  const a=item.attribution,l=item.artworkLicense,o=item.ownership;
  return 'Artwork: '+a.credit+' (https://github.com/'+github(item)+'). Source: '+a.source+'. License/permission: '+l.identifier+(l.url?' '+l.url:'')+'. Terms: '+l.terms+
    (o?'. Brand owner: '+o.brandOwner+'. Commercial use: '+o.commercialUse+'. Usage restrictions: '+o.usageRestrictions+'. Trademark policy: '+o.trademarkPolicy:'')+'. Color and dimensions may have been modified.';
}
function exportSvg() {
  const node = isBrand(selected) ? brandSvg(selected,brandProps(),false) : avatarSvg(selected,size.value,color.value);
  if (!isBrand(selected)) { node.removeAttribute('style'); node.setAttribute('fill',color.value); node.removeAttribute('aria-hidden'); }
  const title = document.createElementNS(NS,'title'); title.textContent=selected.name; node.prepend(title);
  const desc = document.createElementNS(NS,'desc'); desc.textContent=attributionText(selected); node.append(desc);
  return new XMLSerializer().serializeToString(node);
}
function initializeBrand(item) {
  const colors = resolveColors(item), groups = Object.fromEntries(Object.entries(item.colorGroups).map(([name,members])=>[name,{enabled:false,value:colors[members[0]]}]));
  brandState={...item.defaultDimensions,axis:'width',locked:true,colors,groups};
  $('ratio-lock').checked=true;
  makeColorControls();
}
function hexPreview(value) {
  const hex=value.slice(1); return '#'+(hex.length===3 || hex.length===4?[...hex.slice(0,3)].map(c=>c+c).join(''):hex.slice(0,6));
}
function colorRow(name,label,value,onColor,group) {
  const row=document.createElement('div'); row.className='slot-row';
  const wrapper=document.createElement('label');
  const id='paint-'+(group?'group-':'slot-')+name;
  wrapper.htmlFor=id;
  if (group) {
    wrapper.className='group-toggle'; const toggle=document.createElement('input'); toggle.type='checkbox'; toggle.id=id;
    toggle.checked=group.enabled; toggle.dataset.group=name; toggle.setAttribute('aria-label','Override '+label);
    toggle.addEventListener('change',()=>{group.enabled=toggle.checked; updateSlotControls(); renderDetail();});
    const span=document.createElement('span');span.textContent='Override '+label; wrapper.append(toggle,span);
  } else wrapper.textContent=label;
  const picker=document.createElement('input'); picker.type='color';picker.id=group?id+'-picker':id;picker.value=hexPreview(value);picker.setAttribute('aria-label',label+' color picker');
  const input=document.createElement('input');input.type='text';input.value=value;input.maxLength=9;input.spellcheck=false;input.setAttribute('aria-label',label+' hex');
  picker.addEventListener('input',()=>{input.value=picker.value;onColor(picker.value);renderDetail();});
  input.addEventListener('change',()=>{if(!isBrandColor(input.value)){showToast('Enter a valid hex color');input.value=group?group.value:brandState.colors[name];return;}picker.value=hexPreview(input.value);onColor(input.value);renderDetail();});
  row.dataset.slot=name; row.dataset.kind=group?'group':'slot';
  row.append(wrapper,picker,input);return row;
}
function makeColorControls() {
  if (!isBrand(selected)) return;
  $('slot-controls').replaceChildren(...Object.entries(selected.colorSlots).map(([name,slot])=>colorRow(name,slot.label,brandState.colors[name],value=>{brandState.colors[name]=value;})));
  $('group-controls').replaceChildren(...Object.entries(selected.colorGroups).map(([name])=>colorRow(name,name+' colors',brandState.groups[name].value,value=>{brandState.groups[name].value=value;},brandState.groups[name])));
  updateSlotControls();
}
function updateSlotControls() {
  const overridden=new Set(Object.entries(selected.colorGroups).filter(([name])=>brandState.groups[name].enabled).flatMap(([,members])=>members));
  for (const row of $('slot-controls').children) for(const input of row.querySelectorAll('input')) input.disabled=overridden.has(row.dataset.slot);
  for (const row of $('group-controls').children) for(const input of row.querySelectorAll('input:not([type=checkbox])')) input.disabled=!brandState.groups[row.dataset.slot].enabled;
}
function displayDimension(n) { return String(Math.round(n*10000)/10000); }
function setBrandDimension(axis,value) {
  const n=Number(value);
  if(!Number.isFinite(n)||n<.01||n>8192){showToast('Dimensions must be between 0.01 and 8192 px');renderDetail();return;}
  const dims=brandState.locked?resolveBrandDimensions(selected,{[axis]:n}):{width:brandState.width,height:brandState.height,[axis]:n};
  if(Object.values(dims).some(x=>x<.01||x>8192)){showToast('Proportional size exceeds the supported range');renderDetail();return;}
  Object.assign(brandState,dims,{axis});renderDetail();
}
function selectItem(item) {
  const changed=selected!==item;
  selected=item;
  if(changed&&isBrand(item)) initializeBrand(item);
  renderDetail();
}
function renderDetail() {
  const brand=isBrand(selected);
  $('avatar-controls').hidden=!selected||brand;
  $('brand-controls').hidden=!brand;
  for(const id of buttonIds)$(id).disabled=!selected;
  if(!selected) {
    $('detail-name').textContent='No matching icon';$('profile-link').hidden=true;$('preview').replaceChildren();
    $('react-code').textContent='';$('credit').textContent='';$('usage').hidden=true;return;
  }
  $('profile-link').hidden=false;
  $('detail-name').textContent=selected.name;
  $('profile-link').href='https://github.com/'+github(selected);
  $('preview').replaceChildren(brand?brandSvg(selected,brandProps()):avatarSvg(selected,size.value,color.value));
  if(brand){
    $('brand-width').value=displayDimension(brandState.width);$('brand-height').value=displayDimension(brandState.height);
    $('ratio-lock').checked=brandState.locked;
  } else {
    $('size-value').textContent=size.value+' px';$('color-value').textContent=color.value;
  }
  $('react-code').textContent=reactSnippet();
  const license=selected.artworkLicense;
  const link=license.url?document.createElement('a'):document.createElement('span');
  if(license.url)link.href=license.url;
  link.textContent=license.identifier;
  $('credit').replaceChildren(document.createTextNode('Artwork by '+selected.attribution.credit+' · '),link,document.createTextNode(selected.attribution.aiAssisted?' · AI-assisted':''));
  $('usage').hidden=!brand;
  if(brand){const o=selected.ownership;$('usage').textContent='Brand owner: '+o.brandOwner+' · Commercial use: '+o.commercialUse+'. '+license.terms+' '+o.usageRestrictions+' '+o.trademarkPolicy;}
}
function categoryItems(){return catalog.filter(item=>!activeCategory||item.category===activeCategory);}
function renderTags() {
  const tags=['',...new Set(categoryItems().flatMap(item=>item.keywords))];
  if(!tags.includes(activeTag))activeTag='';
  $('tags').replaceChildren(...tags.map(tag=>{const b=document.createElement('button'); b.className='tag'+(tag===activeTag?' active':''); b.textContent=tag||'All tags'; b.setAttribute('aria-pressed',String(tag===activeTag)); b.addEventListener('click',()=>{activeTag=tag;renderTags();renderList()}); return b}));
}
function renderList() {
  const query=$('search').value.trim().toLowerCase();
  $('clear').hidden=!query;
  const filtered=categoryItems().filter(a=>(!activeTag||a.keywords.includes(activeTag))&&[a.name,github(a),a.slug,a.category,...a.keywords].join(' ').toLowerCase().includes(query));
  $('catalog-count').textContent=filtered.length+' / '+catalog.length+' icons';
  if (!filtered.length) { const p=document.createElement('p');p.className='empty';p.textContent=activeCategory==='brand'&&!categoryItems().length?'No approved brands yet.':'No matching icons. Try a different search.';$('avatar-list').replaceChildren(p);selectItem(null);return; }
  if (!filtered.includes(selected)) selectItem(filtered[0]);
  $('avatar-list').replaceChildren(...filtered.map(a=>{
    const b=document.createElement('button');b.className='avatar-card'+(a===selected?' active':'');b.setAttribute('aria-pressed',String(a===selected));b.setAttribute('aria-label','Preview '+a.name);
    const thumb=document.createElement('span');thumb.className='avatar-thumb'+(isBrand(a)?' brand-thumb':'');thumb.append(isBrand(a)?brandSvg(a,{width:86,height:86}):avatarSvg(a,86,'inherit'));
    const name=document.createElement('strong');name.textContent=a.name;const user=document.createElement('small');user.textContent='@'+github(a);
    const category=document.createElement('small');category.className='category-text';category.textContent=isBrand(a)?'Brand':'Avatar';
    b.append(thumb,name,user,category);b.addEventListener('click',()=>{selectItem(a);renderList()});return b;
  }));
}
$('search').addEventListener('input',renderList);
$('clear').addEventListener('click',()=>{$('search').value='';renderList();$('search').focus()});
$('categories').addEventListener('click',e=>{const b=e.target.closest('button[data-category]');if(!b)return;activeCategory=b.dataset.category;activeTag='';selectButtons($('categories'),'category',activeCategory);renderTags();renderList();});
$('preview-background').addEventListener('click',e=>{const b=e.target.closest('button[data-background]');if(!b)return;$('preview').dataset.background=b.dataset.background;selectButtons($('preview-background'),'background',b.dataset.background);});
size.addEventListener('input',renderDetail);color.addEventListener('input',renderDetail);
$('brand-width').addEventListener('change',()=>setBrandDimension('width',$('brand-width').value));
$('brand-height').addEventListener('change',()=>setBrandDimension('height',$('brand-height').value));
$('ratio-lock').addEventListener('change',()=>{brandState.locked=$('ratio-lock').checked;if(brandState.locked)setBrandDimension(brandState.axis,brandState[brandState.axis]);else renderDetail();});
$('reset').addEventListener('click',()=>{if(isBrand(selected))initializeBrand(selected);else{size.value='128';color.value=defaultColor(document.documentElement.dataset.theme);}renderDetail();});
$('install').addEventListener('click',()=>copy('npm install @shaitanishakti/icons'));
$('copy-react').addEventListener('click',()=>{if(selected)copy(reactSnippet())});
$('copy-svg').addEventListener('click',()=>{if(selected)copy(exportSvg())});
$('download').addEventListener('click',()=>{if(!selected)return;const url=URL.createObjectURL(new Blob([exportSvg()],{type:'image/svg+xml'}));const a=document.createElement('a');a.href=url;a.download=selected.slug+'.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),500)});
$('theme').addEventListener('click',()=>theme(document.documentElement.dataset.theme==='dark'?'light':'dark'));
let initial='light';try{initial=localStorage.getItem('icons-theme')||'light';}catch{}
theme(initial==='dark'?'dark':'light');
try {
  const response=await fetch('./catalog.json');
  if(!response.ok)throw Error('Catalog not available');
  const data=await response.json();
  if(data.schemaVersion!==1||!Array.isArray(data.items)||!data.items.length)throw Error('Unsupported catalog');
  catalog=data.items;
  renderTags();renderList();
} catch(error){
  $('avatar-list').textContent='Unable to load icons. Please reload or browse the GitHub repository.';
  $('catalog-count').textContent='Catalog unavailable';selectItem(null);
}
