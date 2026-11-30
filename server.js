const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||3000, PIN=process.env.ADMIN_PIN||'samrajya';
const FILE=path.join(__dirname,'data','state.json');
const ASSETS=[['Gold',2e6,[0,0,0,0]],['Silver',2e5,[0,0,0,0]],['Oil',8e5,[0,0,0,0]],['Semiconductor',1.2e6,[0,0,0,250000]],
 ['Crypto',1e6,[0,0,0,0]],['Food Basket',1e5,[3e6,0,0,0]],['Cotton',4e5,[0,0,750000,0]],['Green Tech',3e5,[0,1e6,0,0]]];
const COUNTRIES=[['Brazil','🇧🇷','Information Hub',[65,72,40,88,80]],['China','🇨🇳','Resource Capital',[82,86,65,70,55]],['Egypt','🇪🇬','Power House',[75,70,65,82,68]],
 ['Germany','🇩🇪','Resource Capital',[62,80,72,75,90]],['India','🇮🇳','Resource Capital',[88,90,60,55,72]],['Iran','🇮🇷','Information Hub',[88,70,45,55,65]],
 ['Israel','🇮🇱','Information Hub',[90,88,40,45,25]],['Japan','🇯🇵','Power House',[68,78,85,82,88]],['Russia','🇷🇺','Power House',[86,72,80,42,68]],
 ['Saudi Arabia','🇸🇦','Power House',[78,75,68,62,70]],['UK','🇬🇧','Information Hub',[75,72,58,85,86]],['USA','🇺🇸','Resource Capital',[90,88,40,45,85]]];
const START=1000, SENS=.5, SCALE=2e6, FLOOR=.2, CAP=3, LOT=100, AL=['A1','A2','A3','A4'];
const fresh=()=>({teams:Array.from({length:12},(_,i)=>({id:i+1,name:'Team '+(i+1),code:String(1000+crypto.randomInt(9000)),country:'',alliance:'',bid:0,share:0})),
  events:[],orders:[],open:false,round:'Waiting to begin',timerEnd:0,seq:0});
let S=fresh();
try{S=JSON.parse(fs.readFileSync(FILE,'utf8'))}catch(e){}
let pool=null;
if(process.env.DATABASE_URL){try{const {Pool}=require('pg');pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:{rejectUnauthorized:false}});
 pool.query('create table if not exists kv(k text primary key,v jsonb)').then(()=>pool.query("select v from kv where k='s'")).then(r=>{if(r.rows[0]){S=r.rows[0].v;push()}}).catch(console.error)}catch(e){console.error('pg missing')}}
let st=null; function save(){clearTimeout(st);st=setTimeout(()=>{try{fs.mkdirSync(path.dirname(FILE),{recursive:true});fs.writeFileSync(FILE,JSON.stringify(S))}catch(e){}
 if(pool)pool.query("insert into kv values('s',$1) on conflict(k) do update set v=$1",[JSON.stringify(S)]).catch(()=>{})},400)}
const ok=o=>o.status==='ACCEPTED';
const net=(a,t)=>S.orders.reduce((n,o)=>ok(o)&&o.asset===a&&(t==null||o.ts<t)?n+(o.side==='buy'?o.qty:-o.qty):n,0);
const shock=(a,t)=>{let e=null;for(const x of S.events)if(x.asset===a&&x.ts<=t&&(!e||x.ts>=e.ts))e=x;return e?e.shock:0};
const price=(a,t,n)=>{const b=ASSETS.find(x=>x[0]===a)[1];return Math.min(CAP*b,Math.max(FLOOR*b,b*(1+shock(a,t))*(1+SENS*n/SCALE)))};
const prices=()=>ASSETS.map(([a,b])=>{const n=net(a),p=price(a,Date.now(),n);return{asset:a,base:b,price:p,change:p/b-1,net:n}});
const hold=(al,a)=>{let h=ASSETS.find(x=>x[0]===a)[2][AL.indexOf(al)];for(const o of S.orders)if(ok(o)&&o.alliance===al&&o.asset===a)h+=o.side==='buy'?o.qty:-o.qty;return h};
const cash=al=>S.orders.reduce((c,o)=>ok(o)&&o.alliance===al?c+(o.side==='sell'?o.cost:-o.cost):c,0);
const ally=(al,P)=>{const hs={};let v=cash(al),i0=0;for(const [a,b,init] of ASSETS){hs[a]=hold(al,a);v+=hs[a]*P.find(p=>p.asset===a).price/1e9;i0+=init[AL.indexOf(al)]*b/1e9}return{id:al,cash:cash(al),value:v,profit:v-i0,holdings:hs}};
function board(P){const A=AL.map(a=>ally(a,P));const L=S.teams.map(t=>{const c=COUNTRIES.find(x=>x[0]===t.country),al=A.find(a=>a.id===t.alliance);
 const treasury=START-t.bid;return{id:t.id,name:t.name,country:t.country,flag:c?c[1]:'',role:c?c[2]:'',scores:c?c[3]:[0,0,0,0,0],alliance:t.alliance,bid:t.bid,share:t.share,treasury,net:treasury+(al?al.profit*t.share:0)}});
 L.sort((a,b)=>(b.country?1:0)-(a.country?1:0)||b.net-a.net);L.forEach((t,i)=>t.rank=i+1);return{A,L}}
function pub(){const P=prices(),{A,L}=board(P);return{round:S.round,timerEnd:S.timerEnd,open:S.open,now:Date.now(),prices:P,alliances:A,board:L,
 feed:S.orders.filter(ok).slice(-8).reverse().map(o=>({alliance:o.alliance,asset:o.asset,side:o.side,qty:o.qty,ts:o.ts}))}}
function order(t,b){const a=String(b.asset),side=b.side==='sell'?'sell':'buy',qty=Math.floor(Number(b.qty)),ts=Date.now();
 const o={id:++S.seq,ts,team:t.id,teamName:t.name,alliance:t.alliance,asset:a,side,qty,price:0,cost:0,status:'ACCEPTED',reason:''};
 const rej=r=>{o.status='REJECTED';o.reason=r;S.orders.push(o);save();push();return o};
 if(!S.open)return rej('MARKET CLOSED'); if(!t.alliance)return rej('NO ALLIANCE YET'); if(!ASSETS.some(x=>x[0]===a))return rej('BAD ASSET');
 if(!(qty>0)||qty%LOT)return rej('QUANTITY MUST BE A MULTIPLE OF 100');
 o.price=price(a,ts,net(a,ts)); o.cost=qty*o.price/1e9;
 if(side==='buy'&&o.cost>cash(t.alliance)+1e-9)return rej('NO FUNDS IN ALLIANCE');
 if(side==='sell'&&qty>hold(t.alliance,a))return rej('NOT ENOUGH HOLDINGS');
 S.orders.push(o);save();push();return o}
const sessions=new Map(), fails={}, clients=new Set();
function push(){for(const r of clients)r.write('data: tick\n\n')}
setInterval(()=>{for(const r of clients)r.write(': hb\n\n')},25000);
const json=(res,c,o)=>{res.writeHead(c,{'content-type':'application/json'});res.end(JSON.stringify(o))};
const body=req=>new Promise(r=>{let d='';req.on('data',c=>d+=c);req.on('end',()=>{try{r(JSON.parse(d||'{}'))}catch(e){r({})}})});
const me=req=>{const t=sessions.get((req.headers.authorization||'').slice(7));return t&&S.teams.find(x=>x.id===t)};
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
http.createServer(async(req,res)=>{const u=req.url.split('?')[0];
 if(u==='/events'){res.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-cache',connection:'keep-alive'});res.write('retry: 2000\n\n');clients.add(res);req.on('close',()=>clients.delete(res));return}
 if(u==='/api/state'){const s=pub(),t=me(req);if(t){const row=s.board.find(x=>x.id===t.id);s.me={...row,code:undefined,
  orders:S.orders.filter(o=>o.alliance&&o.alliance===t.alliance).slice(-25).reverse(),mine:S.orders.filter(o=>o.team===t.id).slice(-25).reverse()}}return json(res,200,s)}
 if(u==='/api/login'&&req.method==='POST'){const b=await body(req),k=req.socket.remoteAddress;fails[k]=(fails[k]||[]).filter(x=>Date.now()-x<60000);
  if(fails[k].length>=8)return json(res,429,{error:'Too many tries. Wait a minute.'});
  const t=S.teams.find(x=>x.name.toLowerCase()===String(b.name||'').trim().toLowerCase()&&x.code===String(b.code||'').trim());
  if(!t){fails[k].push(Date.now());return json(res,401,{error:'Wrong team or code'})}
  const tok=crypto.randomBytes(16).toString('hex');sessions.set(tok,t.id);return json(res,200,{token:tok,team:t.name})}
 if(u==='/api/order'&&req.method==='POST'){const t=me(req);if(!t)return json(res,401,{error:'Login again'});const o=order(t,await body(req));return json(res,200,o)}
 if(u.startsWith('/api/admin/')){if(req.headers['x-admin-pin']!==PIN)return json(res,403,{error:'Wrong PIN'});const b=await body(req),k=u.slice(11);
  if(k==='teams')return json(res,200,{teams:S.teams,countries:COUNTRIES.map(c=>c[0]),orders:S.orders.slice(-40).reverse()});
  if(k==='team'){const t=S.teams.find(x=>x.id===b.id);if(t){for(const f of['name','code','country','alliance'])if(b[f]!=null)t[f]=String(b[f]);for(const f of['bid','share'])if(b[f]!=null)t[f]=Number(b[f])||0}}
  else if(k==='market')S.open=!!b.open;
  else if(k==='round'){S.round=String(b.round||'');S.timerEnd=b.minutes?Date.now()+b.minutes*60000:0}
  else if(k==='event')S.events.push({ts:Date.now(),asset:b.asset,shock:Number(b.shock)||0});
  else if(k==='reset'){S=fresh()}
  save();push();return json(res,200,{ok:true})}
 const f=path.join(__dirname,'public',u==='/'?'index.html':u);if(!f.startsWith(path.join(__dirname,'public')))return json(res,404,{});
 fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);return res.end('Not found')}res.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});res.end(d)})
}).listen(PORT,()=>console.log('Samrajya on :'+PORT));
