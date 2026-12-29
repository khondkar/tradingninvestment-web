import directory from './snapshot.json'
const {data,lookup}=directory
export {lookup}
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const money=n=>n==null?'—':n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:n<1?5:n<20?4:2});
const nfmt=n=>n.toLocaleString('en-US'),signed=x=>x>0?'+':x<0?'−':'',pct=n=>n==null?'—':signed(n)+Math.abs(n).toFixed(2)+'%';
const mult=n=>signed(n)+Math.abs(n)+'×',tone=n=>n>0?'gain':n<0?'loss':'',mkt=m=>m==='US'?'United States':m;
const clean=x=>x.toLowerCase().replace(/[^a-z0-9가-힣一-龥ぁ-んァ-ン]/g,'');
const symNames={NVDA:'Nvidia',TSLA:'Tesla',AMZN:'Amazon',AAPL:'Apple',GOOG:'Google Alphabet',GOOGL:'Google Alphabet',META:'Meta Facebook',MSFT:'Microsoft',MSTR:'MicroStrategy',MU:'Micron',AMD:'Advanced Micro Devices',PLTR:'Palantir',COIN:'Coinbase',AVGO:'Broadcom',NFLX:'Netflix',INTC:'Intel',BABA:'Alibaba',TSM:'Taiwan Semiconductor',ORCL:'Oracle'};

function keyFor(x){
 const y=clean(x);
 if(/^nasdaq100($|2x|leveragedindex|[12]xshortindex)/.test(y)||/^fubonnasdaq100/.test(y)||/^(?:chinaamc|csop).*nasdaq100/.test(y))return 'Nasdaq-100';
 if(/^(?:yuanta)?sp500($|2xinverse|2xleveraged|bull2x|bear1x)/.test(y))return 'S&P 500';
 if(/^dowjonesindustrialaverage$/.test(y))return 'Dow Jones';
 if(y==='russell2000')return 'Russell 2000';
 if(/^(?:csop)?nikkei225/.test(y))return 'Nikkei 225';
 if(/^(shortdax|dax|levdax)(x2)?$/.test(y))return 'DAX';
 if(y==='eurostoxx50')return 'EURO STOXX 50';
 if(/^(?:fubon)?topix/.test(y))return 'TOPIX';
 if(y.startsWith('yuantataiwan50'))return 'Taiwan 50';
 if(y==='nysesemiconductors')return 'Semiconductors';
 return symNames[x]||({nvidia:'Nvidia',tesla:'Tesla',apple:'Apple',amazon:'Amazon',microsoft:'Microsoft'})[y]||'';
}
const boosts=['00631L.TW','1570.T','SPXU.TO','252670.KS','00632R.TW','TQQQ.TO','TQQQ','SQQQ','SPXU','UPRO','SOXL','QLD','QID','SSO','SOXS','HNU.TO','DBPK.DE'];
const europeanMarkets=new Set(['Germany','Spain','Italy','Switzerland','United Kingdom','France','Poland','Sweden','Netherlands']);
export const funds=data.map(([sym,name,market,venue,ccy,dir,factor,reset,issuer,x,cat,price,change,date,isin,basis,flag,spark,src,tr,meta],id)=>{
 const type=meta?.type||(market==='Hong Kong'?'L&I product':'ETF'),lines=meta?.lines||[],candidate=!!meta;
 const keyId=candidate?isin:sym,eu=candidate||europeanMarkets.has(market);
 const group=keyFor(x),support=market==='US'?'USA United States':market==='United Kingdom'?'UK London':market==='South Korea'?'Korea':market==='Canada'?'Toronto':'';
 const alias=group==='Nasdaq-100'?'QQQ NDX':group==='S&P 500'?'SPY SPX':group==='Russell 2000'?'IWM':group==='Dow Jones'?'DIA DJIA':'';
 const index=clean([sym,name,market,venue,ccy,issuer,x,cat,isin,group,support,alias,dir,...lines.flatMap(t=>[t.ticker,t.market,t.venue,t.ccy]),...Object.keys(symNames).filter(k=>symNames[k]===group)].filter(Boolean).join(' '));
 const rank=!candidate&&boosts.includes(sym)?boosts.indexOf(sym):100+id+(candidate&&!venue?data.length:0);
 return {sym,name,market,venue,ccy,dir,factor,reset,issuer,x,cat,price,change,date,isin,basis,flag,spark,src,tr,id,group,index,rank,type,lines,candidate,keyId,eu,extra:meta?.extra};
});

const inRegion=(r,region)=>region==='all'||(region==='europe'?r.eu:(r.market==='US')===(region==='us'));
const regions=[['world','Ex-US'],['us','US'],['europe','Europe'],['all','All']].map(([k,l])=>[k,l,funds.filter(r=>inRegion(r,k)).length]);
const tickerMatch=(f,mod)=>f.lines.find(l=>l.ticker.toLowerCase()===mod);
function listing(f,q,market){
 const lines=market?f.lines.filter(l=>l.market===market):f.lines;
 const mod=q.trim().toLowerCase();
 return lines.find(l=>l.ticker.toLowerCase()===mod)||lines.find(l=>mod.split(/\s+/).includes(l.ticker.toLowerCase()))||lines[0]||{ticker:f.sym,market:f.market,ccy:f.ccy,venue:f.venue};
}
const lineText=t=>[t.ticker,t.venue||'Venue pending',t.ccy].filter(Boolean).join(' · ');
const colors=['#00816e','#2563a9','#6852ad','#bb4976','#d56537','#bb8416','#638738','#19969e','#5677b7','#90449a','#365375','#8a624c','#497762','#974b50','#3e66a0','#167774'];
const paths={search:'M20.5 20.5l-5.4-5.4 M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0',tune:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0a2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0a2 2 0 1 1 4 0',info:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 11v5m0-9v.2',close:'M6 6l12 12M18 6L6 18',next:'M9 5l7 7-7 7',chart:'M3 19V5m0 14h18M6 14l5-6 4 3 6-8',check:'M4 12l5 5L20 6',plus:'M12 5v14M5 12h14',download:'M4 15v5h16v-5M12 3v12M7 10l5 5 5-5',left:'M15 5l-7 7 7 7'};
const icon=n=>'<svg class="ic" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[n]+'"/></svg>';
const label=(x)=>x==='US'?'US':x;
function options(values,active){return values.map(v=>{let [a,b]=Array.isArray(v)?v:[v,v];return '<option value="'+esc(a)+'" '+(String(a)===String(active)?'selected':'')+'>'+esc(b)+'</option>'}).join('')}
const fundLabel=f=>f.group||f.x||f.issuer||f.cat;
const link=(url,text)=>url&&url.startsWith('https://')?'<a rel="noopener noreferrer" target="_blank" href="'+esc(url)+'">'+esc(text)+' ↗</a>':'';
function target(f){
 if(f.factor!=null)return '<strong class="tag '+(f.factor>0?'long':'inv')+'">'+mult(f.factor)+'</strong>';
 return '<strong class="tag alt">'+(f.basis==='Unconfirmed'?'Check':f.reset==='Stacked'?'Stacked':'Variable')+'</strong>';
}
function sparkline(f){
 if(!f.spark)return '<span class="blank">—</span>';
 const pts=Array.from(f.spark,(s,i)=>[3+i*4.9,29-(s.charCodeAt(0)-65)]),end=pts.at(-1);
 return '<svg class="trend '+tone(pts[0][1]-end[1])+'" viewBox="0 0 105 34" role="img" aria-label="21 closing prices through Dec '+f.date+'"><path stroke="#c9d7df" stroke-dasharray="2 3" d="M1 '+pts[0][1]+' H104"/><polyline points="'+pts.join(' ')+'" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" fill="none"/><circle cx="101" cy="'+end[1]+'" r="2.65" fill="currentColor"/></svg>';
}
export function mountDirectory(host,hash){
 const stage=document.createElement('div');
 const $=sel=>stage.querySelector(sel),$$=sel=>[...stage.querySelectorAll(sel)];
 host.replaceChildren(stage);
 const init=()=>({region:'world',q:'',market:'',type:'',issuer:'',status:'',dir:'',cat:'',lev:'',strategy:'',sort:'rank',group:'',page:0,chosen:[],compare:false,open:null,filters:false,more:false,info:false});
 let st=init(),beforeSearch=null,matched=[],visible=[],regional=[],base=[],groups=[];
 if(hash.startsWith('#europe')){
  st.region='europe';
  if(hash.includes('new'))st.status='New';
  if(hash.includes('-etp'))st.type='ETP';
  if(hash.includes('-etf'))st.type='ETF'
 }
 stage.innerHTML=`
 <div class="directory-meta"><div class="asof"></div>
 <button data-action="info" class="minor" aria-expanded="false">${icon('info')} Coverage</button></div>
 <div class="coverage" hidden></div>
 <div class="controls">
 <div class="region" role="group" aria-label="Listing market"></div>
 <div class="find">${icon('search')}<input type="search" autocomplete="off" spellcheck="false" aria-label="Search for a ticker, stock, index, issuer or ISIN" placeholder="Ticker, stock, index or ISIN"><button data-action="clearSearch" hidden aria-label="Clear search">${icon('close')}</button></div>
 <button class="filters" data-action="filters" aria-expanded="false">${icon('tune')}<span>Filters</span></button>
 </div>
 <div class="moreFilters" hidden></div>
 <div class="focus"></div>
 <div class="tablearea">
 <div class="slices" hidden></div>
 <div class="bar"></div>
 <div class="crumbs"></div>
 <div class="comparison"></div>
 <div class="results"></div>
 <div class="pagination"></div>
 </div>
 <footer class="foot"><span>Daily targets reset each session. Longer returns can differ substantially.</span>
 <a href="#scanner">US performance charts →</a></footer>`;
 const app=host,input=$('.find input');
 function scope(){return funds.filter(r=>inRegion(r,st.region))}
 function groupKey(){return st.region==='europe'?'issuer':st.region==='us'?'cat':'market'}
 function key(r){return r[groupKey()]}
 function selectedGroup(){return st[groupKey()]}
 function splitGroups(){
 const map=new Map();for(const f of base){const k=key(f);if(!map.has(k))map.set(k,[]);map.get(k).push(f)}
 groups=Array.from(map,([name,rows])=>({name,size:rows.length,rows})).sort((a,b)=>b.size-a.size||a.name.localeCompare(b.name));
 groups.forEach((g,id)=>g.color=colors[id%colors.length])
 }
 function ring(){
 const count=base.length, lanes=count>850?10:count>500?8:count<25?1:count<55?2:count<100?3:count<185?4:6,rmax=lanes===1?126:lanes===2?137:145,rmin=lanes===1?126:lanes===2?102:count>850?73:count>500?72:83,spacing=(rmax-rmin)/Math.max(lanes-1,1);
 const dots=[],steps=Array.from({length:lanes},(_,i)=>rmin+i*spacing),sum=steps.reduce((a,b)=>a+b,0);
 let rem=count;
 steps.forEach((r,j)=>{const len=j===lanes-1?rem:Math.round(count*r/sum);rem-=len;for(let k=0;k<len;k++){const u=(k+.5)/len,a=2*Math.PI*u;dots.push({u,x:160+r*Math.sin(a),y:160-r*Math.cos(a)})}});
 dots.sort((a,b)=>a.u-b.u);
 let idx=0;
 const xy=u=>[160+155*Math.sin(u*Math.PI*2),160-155*Math.cos(u*Math.PI*2)].map(a=>+a.toFixed(2)).join(' ');
 const marks=groups.map((g,i)=>{
 const start=idx/count,end=(idx+g.size)/count,gap=Math.min(.0029,(end-start)*.15),part=dots.slice(idx,idx+g.size);idx+=g.size;
 const path='M'+xy(start+gap)+' A155 155 0 '+(g.size>count/2?1:0)+' 1 '+xy(end-gap);
 return '<g data-group="'+i+'" fill="'+g.color+'"><path d="'+path+'" stroke="'+g.color+'" fill="none" stroke-width="3.5" stroke-linecap="round"/>'+part.map(p=>'<circle cx="'+p.x.toFixed(2)+'" cy="'+p.y.toFixed(2)+'" r="'+(count>850?2.45:count>500?3.04:count<25?15:count<55?10:count<100?8:count<185?6:4.12)+'"/>').join('')+'</g>';
 }).join('');
 return '<div class="wheel"><svg class="dots" viewBox="0 0 320 320" aria-hidden="true">'+marks+'</svg><div class="center"></div></div>';
 }
 function center(i){
 const g=groups[i],el=$('.center');if(!el)return;
 const rows=g?g.rows:base;
 const noun=st.region==='europe'?'issuers':st.region==='us'?'categories':groups.some(g=>g.name==='Venue pending')?'groups':'markets';
 el.innerHTML='<small>'+esc(g?label(g.name):groups.length+' '+noun)+'</small><b>'+nfmt(rows.length)+'</b><span>'+(g?(100*g.size/base.length).toFixed(1)+'%':'entries')+'</span>';
 $$('.dots g').forEach((p,k)=>p.classList.toggle('mutedDot',!!g&&k!==i));
 $$('.legend button').forEach((p,k)=>p.classList.toggle('hovered',!!g&&i===k));
 $('.dircounts').innerHTML=['Long','Inverse','Multi-asset'].map(v=>{let n=rows.filter(f=>f.dir===v).length;return n?'<span><b>'+nfmt(n)+'</b> '+(v==='Multi-asset'?'Stacked':v)+'</span>':''}).join('');
 }
 function drawRing(){
 const top=groups[0],typeLabel=st.type==='ETF'?'ETFs':st.type==='ETP'?'other ETPs':st.type?'L&amp;I products':'products';
 const headline=st.type||st.status?'<em>'+nfmt(base.length)+'</em> '+(st.status&&st.type!=='ETP'?'new ':'')+typeLabel:st.region==='world'?'<em>227 new</em> in Europe':st.region==='europe'?'<em>13 ETFs</em> and 214 other ETPs added':st.region==='us'?'<em>'+top.size+'</em> track a single stock':'<em>1,368</em> directory entries';
 const pending=base.filter(r=>r.candidate).length;
 const caption=st.type||st.status?(pending?(pending===base.length?'Trading status and prices pending for all entries.':pending+' new products awaiting trading status and price checks.'):'One dot per exchange listing.') :st.region==='world'?'382 listings plus 227 products under review. Each new product appears once, by first venue.':st.region==='europe'?'69 prior listings plus 227 new products. Trading status and prices for the additions are pending.':st.region==='us'?'US listings by exposure · One dot per listing.':'759 US and 382 international listings plus 227 European products under review.';
 const active=groups.findIndex(g=>g.name===selectedGroup());
 $('.focus').innerHTML=`<div class="hero atlas" data-tni-chart>
  <div class="radial">${ring()}<div class="dircounts"></div></div>
  <div class="markets"><div class="kicker">${st.region==='europe'?'Europe by issuer':st.region==='us'?'US exposure':'Directory by market'}</div><div class="lead"><h2>${headline}</h2><p>${caption}</p>
  <button class="allmarket" data-action="more" ${groups.length<=4?'hidden':''}>${st.more?'Show fewer':'All '+groups.length+(st.region==='europe'?' issuers':st.region==='us'?' categories':groups.some(g=>g.name==='Venue pending')?' groups':' markets')} ${st.more?'↑':'↓'}</button>
  </div>
  <div class="legend ${st.more?'more':''}" style="grid-template-rows:repeat(${Math.ceil(groups.length/2)},1fr)">${groups.map((g,i)=>`<button data-group="${i}" data-action="market" aria-pressed="${active===i}" style="--dot:${g.color}"><i></i><span>${esc(label(g.name))}</span><b>${g.size}</b></button>`).join('')}</div>
  </div></div>`;
 center(active);
 }


 function renderHero(){
 const hidden=!!st.q.trim()||st.compare;
 $('.focus').hidden=hidden;
 if(hidden){$('.focus').innerHTML='';return}
 drawRing();
 }
 const field=(key,name,items,first)=>'<label>'+name+'<select data-set="'+key+'">'+options([['',first],...items],st[key])+'</select></label>';
 const noQuotes=()=>base.length&&base.every(f=>f.candidate);
 const sorting=()=>`<select data-set="sort" aria-label="Sort listings">${options([['rank',st.q?'Best match':'Featured'],['symbol','Ticker A–Z'],['exposure','Exposure A–Z'],...(noQuotes()?[]:[['up','Biggest gains'],['down','Biggest falls']])],st.sort)}</select>`;
 function drawTools(){
 $('.region').innerHTML=regions.map(([k,l,size])=>'<button data-action="region" data-val="'+k+'" aria-pressed="'+(st.region===k)+'">'+l+' <span>'+nfmt(size)+'</span></button>').join('');
 $('.coverage').hidden=!st.info;$('.minor').setAttribute('aria-expanded',st.info);
 if(st.info) $('.coverage').innerHTML=`<button aria-label="Close coverage" data-action="info">${icon('close')}</button><b>What’s included</b>
 <p>1,368 entries. The original 1,141 listings include 38 Hong Kong leveraged and inverse products. A fund can have multiple listings. The 227 European additions each appear once by ISIN, with 799 searchable ticker references. Counts mix listings and products.</p>
 <p>ETFs, other ETPs and Hong Kong L&amp;I products have separate filters. For new products, market counts use the first source venue. The 14 WisdomTree entries lack verified venues. Trading status and prices for all additions are pending. Expand a row for sources and ticker details.</p>
 <p>Saved local closes from Dec 23–25, 2026. Prices with no matching check are withheld. A dash indicates missing or disputed data. Change compares consecutive closes. Trends use the last 21 closes.</p>
 <p>Among the original listings, 613 targets have issuer or filing support. 373 use names, codes or profile labels. “Check” means the multiple is unconfirmed for 106 listings. Another 49 have no fixed target. Verify the mandate with the issuer before use.</p>`;
 $('.find button').hidden=!st.q;
 $('.filters').setAttribute('aria-expanded',st.filters);
 const sets=$('.moreFilters');sets.hidden=!st.filters;
 const distinct=k=>[...new Set(base.map(f=>f[k]))].sort();
 if(st.filters)sets.innerHTML=field('market','First market',distinct('market').map(m=>[m,mkt(m)]),'All markets')+field('cat','Exposure',distinct('cat'),'All exposures')+field('lev','Target',distinct('factor').filter(Boolean).sort((a,b)=>a-b).map(n=>[n,mult(n)]),'All multiples')+field('strategy','Reset',distinct('reset'),'All strategies')+'<label class="sortpick">Sort by'+sorting()+'</label><button data-action="clean">Clear filters</button>';
 }
 function filtered(){
 const norm=clean(st.q),mod=st.q.trim().toLowerCase();
 const parts=mod.split(/\s+/).map(clean).filter(Boolean);
 const score=f=>!mod?0:f.sym.toLowerCase()===mod||tickerMatch(f,mod)||f.isin?.toLowerCase()===mod?0:f.sym.split('.')[0].toLowerCase()===mod?1:clean(f.sym).startsWith(norm)?2:clean(f.x)===norm?3:4;
 const items=base.filter(r=>(!st.issuer||r.issuer===st.issuer)&&(!st.dir||r.dir===st.dir)&&(!st.market||r.market===st.market)&&(!st.lev||String(r.factor)===st.lev)&&(!st.strategy||r.reset===st.strategy)&&(!st.cat||r.cat===st.cat)&&(!st.group||r.group===st.group)&&(!mod||(norm&&(r.index.includes(norm)||parts.every(w=>r.index.includes(w))))));
 return items.sort((a,b)=>{
 if(st.sort==='exposure')return fundLabel(a).localeCompare(fundLabel(b));
 if(st.sort==='symbol')return a.sym.localeCompare(b.sym);
 if(st.sort==='up'||st.sort==='down')return a.change==null?b.change==null?0:1:b.change==null?-1:(st.sort==='up'?1:-1)*(b.change-a.change);
 return score(a)-score(b)||a.rank-b.rank;
 });
 }
 const sourceLinks=f=>[link(lookup[f.src],f.candidate?'Product source':'Listing source'),link(lookup[f.extra],'Additional source'),link(lookup[f.tr],'TNI research')].filter(Boolean).join(' ');
 function details(r){
 const siblings=r.isin?funds.filter(f=>f.isin===r.isin&&f.id!==r.id):[];
 const twin=funds.filter(f=>f.sym.split('.')[0]===r.sym.split('.')[0]&&f.id!==r.id&&f.market!==r.market);
 const notes=[r.date&&r.price!=null?'Dec '+r.date+' close · '+r.ccy+' '+money(r.price):'',r.flag,r.basis==='Unconfirmed'?'Target multiple unconfirmed':r.basis==='No fixed multiple'?'No fixed multiple':('Target source · '+r.basis)].filter(Boolean);
 const side=(list,heading)=>list.length?'<div class="related">'+heading+' '+list.map(f=>'<button data-action="other" data-id="'+f.id+'">'+esc(f.sym)+' '+(f.factor!==null?mult(f.factor):'')+'</button>').join('')+'</div>':'';
 return `<div class="details"><h3>${esc(r.name)}</h3>
 <p>${[r.issuer,mkt(r.market),r.venue,r.cat,r.type,r.dir,r.reset,r.isin].filter(Boolean).map(esc).join(' · ')}</p>
 <p>${notes.map(esc).join(' · ')}</p>
 ${r.candidate?'<p><strong>Ticker references</strong> '+r.lines.map(t=>esc(lineText(t))).join(' &nbsp; / &nbsp; ')+'</p>':''}${side(siblings,'Also listed under this ISIN')}${side(twin,'Same symbol in another market')}
 <div class="detailfoot">${sourceLinks(r)}<button data-action="pin" data-id="${r.id}" ${!st.chosen.includes(r.id)&&st.chosen.length===4?'disabled':''}>${st.chosen.includes(r.id)?'Remove from comparison':'Add to comparison'}</button></div></div>`;
 }
 function sameCode(){const code=st.q.trim().toUpperCase();return code?matched.filter(f=>f.sym.split('.')[0]===code):[]}
 function drawCompare(){
 let picked=st.chosen.map(id=>funds[id]);
 const host=$('.comparison');
 host.hidden=!picked.length;
 if(!picked.length){
 const twins=sameCode();
 if(twins.length!==2||twins[0].market===twins[1].market){host.innerHTML='';return}
 const [a,b]=twins;
 const words=a.factor*b.factor<0?'Same ticker, opposite directions':a.factor!==b.factor?'Same ticker, different targets':'Same ticker in two markets';
 host.hidden=false;
 host.innerHTML='<div class="pins twins"><strong>'+words+'</strong><button data-action="compareTwin">Compare both '+icon('next')+'</button></div>';
 return
 }
 const lines=[['Type',f=>esc(f.type)],['Status',f=>f.candidate?'Under review':esc(f.flag||'Saved close')],['Exchange',f=>esc(f.venue||'Pending')],['Market',f=>mkt(f.market)],['Exposure',f=>esc(fundLabel(f))],['Target',target],['Direction',f=>f.dir],['Reset',f=>f.reset],['Close',f=>f.price==null?'—':f.ccy+' '+money(f.price)],['Session',f=>f.date?'Dec '+f.date:'—'],['1 day',f=>'<b class="'+tone(f.change)+'">'+pct(f.change)+'</b>'],['Issuer',f=>esc(f.issuer||'—')],['Source',f=>link(lookup[f.src],f.candidate?'Product':'Listing')||'—']];
 const card=pair=>'<div class="pairtable" style="--p:'+pair.length+'"><div><b>Listing</b>'+pair.map(f=>'<b>'+esc(f.sym)+'</b>').join('')+'</div>'+lines.map(([title,value])=>'<div><span>'+title+'</span>'+pair.map(f=>'<span>'+value(f)+'</span>').join('')+'</div>').join('')+'</div>';
 const needsNote=picked.some((f,i)=>picked.some((u,j)=>j!==i&&u.sym.split('.')[0]===f.sym.split('.')[0]&&f.factor*u.factor<0));
 host.innerHTML=`<div class="pins"><strong>${picked.length} / 4</strong>${picked.map(f=>'<button data-action="pin" data-id="'+f.id+'" aria-label="Remove '+esc(f.sym)+'">'+esc(f.sym)+' ×</button>').join('')}
 <button data-action="compare" ${picked.length<2?'disabled':''}>${st.compare?'Back to list':'Compare'}</button>
 <button data-action="clearPins">Clear</button></div>`+(st.compare?(needsNote?'<p class="warning">Same base ticker, opposite directions. Check the exchange and currency.</p>':'')+'<div class="desktopcmp">'+card(picked)+'</div><div class="smallcmp">'+card(picked.slice(0,2))+(picked.length>2?card(picked.slice(2)):'')+'</div>':'');
 }


 function drawResults(){
 matched=filtered();
 const pageSize=10;
 const pages=Math.max(1,Math.ceil(matched.length/pageSize));st.page=Math.min(pages-1,Math.max(0,st.page));
 visible=matched.slice(st.page*pageSize,(st.page+1)*pageSize);
 const dirs=['','Long','Inverse',...(base.some(r=>r.dir==='Multi-asset')?['Multi-asset']:[])];
 const types=[['','All'],['ETF','ETFs'],['ETP','Other ETPs'],['L&I product','HK L&I']].filter(([v])=>!v||regional.some(f=>f.type===v));
 const additions=regional.filter(f=>f.candidate&&(!st.type||st.type===f.type)).length;
 const slices=$('.slices');
 slices.hidden=st.compare||types.length===2;
 slices.innerHTML='<div class="types" role="group" aria-label="Product type">'+types.map(([v,l])=>'<button data-action="type" data-val="'+v+'" aria-pressed="'+(st.type===v)+'">'+l+'</button>').join('')+'</div>'+(additions?'<button class="additions" data-action="new" aria-pressed="'+!!st.status+'">New in Europe <b>'+additions+'</b></button>':'');
 const hasNew=matched.some(r=>r.candidate),directory=hasNew&&matched.every(r=>r.candidate);
 $('.asof').innerHTML=directory?'<b>Issuer directory</b> Trading status and prices pending':'<b>Saved closes</b> Dec 23–25, 2026';
 $('.bar').hidden=st.compare;
 $('.bar').innerHTML=`<h3 aria-live="polite">${nfmt(matched.length)} ${hasNew?(matched.length===1?'entry':'entries'):(matched.length===1?'listing':'listings')}</h3>
 <div class="dirtabs" role="group" aria-label="Direction">${dirs.map(s=>'<button data-val="'+s+'" data-action="direction" aria-pressed="'+(s===st.dir)+'">'+(s||'All')+'</button>').join('')}</div>
 <div class="sorter">${sorting()}<select class="dirpick" data-set="dir" aria-label="Direction">${options(dirs.map(s=>[s,s||'All targets']),st.dir)}</select>
 <button data-action="csv" aria-label="Download filtered listings as CSV">${icon('download')} CSV</button></div>`;
 const chips=['issuer','market','group','lev','cat','strategy'].filter(k=>st[k]);
 $('.crumbs').hidden=st.compare||(!chips.length&&!st.q);
 $('.crumbs').innerHTML=(st.q?'<span>Search · '+(st.region==='all'?'All markets':st.region==='world'?'Outside US':st.region==='europe'?'Europe':'US')+'</span>':'')+chips.map(k=>'<button data-action="unfilter" data-val="'+k+'">'+esc(k==='lev'?mult(+st[k]):st[k])+' ×</button>').join('')+(chips.length?'<button data-action="clean">Clear filters</button>':'');
 drawCompare();
 const box=$('.results');
 box.hidden=st.compare;$('.pagination').hidden=st.compare||!matched.length;
 if(st.compare)return;
 if(!matched.length){
 box.innerHTML='<div class="noresults"><b>No matching listings</b><button data-action="start">Show all markets</button></div>';return
 }
 box.innerHTML=`<div class="columns" aria-hidden="true"><span>${icon('plus')}</span><span>Listing</span><span>Market</span><span>Target</span>${directory?'<span>Issuer</span><span>Tickers</span><span>Quote unit</span>':'<span>Close</span><span class="daylabel">1 day</span><span>21 closes</span>'}<span></span></div>`+visible.map(r=>{
 const add=st.chosen.includes(r.id),expanded=st.open===r.id,t=listing(r,st.q,st.market);
 return `<div class="item">
 <button class="pin" data-action="pin" data-id="${r.id}" aria-label="${add?'Remove':'Select'} ${esc(t.ticker)} for comparison" aria-pressed="${add}" ${st.chosen.length>=4&&!add?'disabled':''}>${icon(add?'check':'plus')}</button>
 <button class="row" data-action="detail" data-id="${r.id}" aria-expanded="${expanded}">
 <span class="ticker"><b>${esc(t.ticker)}</b><small>${esc(fundLabel(r))}</small><small class="mob">${esc(directory?fundLabel(r):[t.venue||'Pending',t.ccy].filter(Boolean).join(' · '))}</small></span>
 <span class="venue">${esc(mkt(t.market))}<small>${esc(t.venue)}</small></span>
 <span class="target">${target(r)}<small>${r.candidate?r.type:r.basis==='Unconfirmed'?r.dir:r.reset}</small></span>
 ${directory?`<span class="closeval issuer">${esc(r.issuer)}</span>
 <span class="change">${r.lines.length}<small class="mob">${esc(t.venue||'Venue TBD')}</small></span>
 <span class="spark">${esc(t.ccy||'—')}</span>`:`<span class="closeval"><b>${money(r.price)}</b><small>${t.ccy}${r.date?' · Dec '+r.date:''}</small></span>
 <span class="change ${tone(r.change)}">${r.candidate?'<span class="pending">Pending</span>':pct(r.change)}<small class="mob">${r.price!=null?money(r.price):'No price'}</small></span>
 <span class="spark">${sparkline(r)}</span>`}
 <span class="chev">${icon('next')}</span>
 </button></div>${expanded?details(r):''}`
 }).join('');
 $('.pagination').innerHTML=`<span>${nfmt(st.page*pageSize+1)}–${nfmt(st.page*pageSize+visible.length)} of ${nfmt(matched.length)}</span><div><button aria-label="Previous listings" data-action="prev" ${!st.page?'disabled':''}>${icon('left')}</button>
 <select aria-label="Results page" data-set="page">${options(Array.from({length:pages},(_,i)=>[i,'Page '+(i+1)]),st.page)}</select>
 <button aria-label="Next listings" data-action="next" ${st.page+1>=pages?'disabled':''}>${icon('next')}</button></div>`;
 }
 function draw(){
 regional=scope();base=regional.filter(r=>(!st.type||r.type===st.type)&&(!st.status||r.candidate));splitGroups();
 if(noQuotes()&&['up','down'].includes(st.sort))st.sort='rank';if(input.value!==st.q)input.value=st.q;
 drawTools();renderHero();drawResults();
 }
 function clearFilters(){Object.assign(st,{type:'',issuer:'',status:'',dir:'',cat:'',market:'',strategy:'',lev:'',group:'',page:0,open:null,compare:false})}
 function leaveSearch(){if(beforeSearch){Object.assign(st,beforeSearch);beforeSearch=null}st.q=''}
 function resetSearch(){beforeSearch=null;clearFilters();st.q='';st.region='all';st.sort='rank'}
 function download(){
 const txt=v=>{let s=String(v??'');if(typeof v==='string'&&/^[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
 const csv=[['Symbol','Name','Market','Venue','Currency','Direction','Multiple','Strategy','Basis','Close','Daily %','Session','Note','ISIN','Reference','Product type','Ticker references','Additional source'],...matched.map(f=>[f.sym,f.name,mkt(f.market),f.venue,f.ccy,f.dir,f.factor,f.reset,f.basis,f.price,f.change,f.date?'2026-12-'+f.date:'',f.flag,f.isin,lookup[f.src],f.type,f.lines.map(lineText).join(' | '),lookup[f.extra]])].map(a=>a.map(txt).join(',')).join(String.fromCharCode(13,10));
 const u=URL.createObjectURL(new Blob([String.fromCharCode(65279),csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download='TNI-listings-2026-12.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);
 }
 function activate(e){
 const button=e.target.closest('[data-action]')||e.target.closest('.dots g');
 if(!button||button.disabled)return;
 const {action='market',val,n,group,id}=button.dataset;
 let reveal=false,keep=true;
 const wasFocus=document.activeElement===button;
 const from=button.getBoundingClientRect().top;
 const resetPage=()=>{st.page=0;st.open=null;st.compare=false};
 switch(action){
 case 'info':st.info=!st.info;break;
 case 'filters':st.filters=!st.filters;break;
 case 'clearSearch':leaveSearch();resetPage();break;
 case 'start':resetSearch();break;
 case 'region':beforeSearch=null;clearFilters();st.region=val;st.more=false;break;
 case 'type':{
 const status=val==='L&I product'?'':st.status;
 clearFilters();st.type=val;st.status=status;break
 }
 case 'new':{const {type,status}=st;clearFilters();st.type=type;st.status=status?'':'New';break}
 case 'market':{const key=groupKey();const g=groups[+group].name;st[key]=st[key]===g?'':g;resetPage();reveal=!!st[key]&&st.more&&app.clientWidth<740;break}
 case 'more':st.more=!st.more;break;
 case 'clean':clearFilters();break;
 case 'unfilter':st[val]='';resetPage();break;
 case 'direction':st.dir=val;resetPage();break;
 case 'pin':if(st.chosen.includes(+id))st.chosen=st.chosen.filter(k=>k!==+id);else if(st.chosen.length<4)st.chosen.push(+id);if(st.chosen.length<2)st.compare=false;break;
 case 'compareTwin':st.chosen=sameCode().map(f=>f.id);st.compare=true;keep=false;break;
 case 'compare':st.compare=!st.compare;keep=false;break;
 case 'clearPins':st.chosen=[];st.compare=false;break;
 case 'detail':st.open=st.open===+id?null:+id;break;
 case 'other':{resetSearch();st.q=funds[+id].keyId;st.open=+id;break}
 case 'next':st.page++;st.open=null;reveal=true;break;
 case 'prev':st.page--;st.open=null;reveal=true;break;
 case 'csv':download();return;
 }
 draw();
 if(wasFocus&&keep){const btn=$$('[data-action]').find(b=>b.dataset.action===action&&b.dataset.id===id&&b.dataset.val===val&&b.dataset.n===n&&b.dataset.group===group);btn?.focus({preventScroll:true})}
 if(action==='clearSearch')input.focus({preventScroll:true});
 if(reveal||((action==='compare'||action==='other')&&from>280))$('.tablearea').scrollIntoView({block:'start'});
 }
 stage.addEventListener('click',activate);
 input.addEventListener('input',()=>{
 if(input.value&&!st.q){const {region,market,cat,dir,lev,strategy,sort,group,type,issuer,status}=st;beforeSearch={region,market,cat,dir,lev,strategy,sort,group,type,issuer,status};clearFilters();st.region=region==='europe'?'europe':'all';st.type=type;st.status=status;st.sort='rank'}
 if(!input.value)leaveSearch()
 st.q=input.value;st.page=0;st.open=null;st.compare=false;
 draw();
 });
 stage.addEventListener('change',e=>{
 const k=e.target.dataset.set;
 if(!k)return;
 st[k]=k==='page'?+e.target.value:e.target.value;
 if(k!=='page')st.page=0;
 st.open=null;st.compare=false;draw();$$('[data-set="'+k+'"]').find(el=>el.clientWidth)?.focus({preventScroll:true});
 if(k==='page')$('.tablearea').scrollIntoView({block:'start'})
 });
 {
 stage.addEventListener('pointerover',e=>{const g=e.target.closest('[data-group]');if(e.pointerType==='mouse'&&g)center(+g.dataset.group)});
 stage.addEventListener('pointerout',e=>{if(e.pointerType!=='mouse'||!e.target.closest('[data-group]'))return;if(!e.relatedTarget?.closest?.('[data-group]'))center(groups.findIndex(g=>g.name===selectedGroup()))});
 }
 draw();
 return ()=>stage.remove();
}
