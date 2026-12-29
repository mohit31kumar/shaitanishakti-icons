import { createServer } from 'node:http';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, extname } from 'node:path';
import { buildSite } from '../../scripts/build-site.mjs';

const fixture=mkdtempSync(join(tmpdir(),'icons-gallery-'));
for(const name of ['avatars','site'])cpSync(resolve(name),join(fixture,name),{recursive:true});
cpSync(resolve('test/fixtures/brands'),join(fixture,'brands'),{recursive:true});
buildSite(fixture);
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const root=join(fixture,'site-dist');
const server=createServer((req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost');
    const path=resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));
    if(!path.startsWith(root+'/')){res.writeHead(403);res.end();return;}
    res.writeHead(200,{'Content-Type':MIME[extname(path)]??'application/octet-stream'});
    res.end(readFileSync(path));
  } catch { if(!res.headersSent)res.writeHead(404);res.end(); }
});
server.listen(4173,'127.0.0.1');
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{server.close();rmSync(fixture,{recursive:true,force:true});process.exit(0);});
