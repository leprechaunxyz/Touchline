let operatorAddress='';
let operatorPlayers=[];
let operatorLocked=false;
let operatorFinalized=false;
let operatorAdmin='';
let operatorPublisher='';
let operatorManagerCount=0;
let operatorIsAdmin=false;
let operatorIsPublisher=false;
const $=s=>document.querySelector(s);
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2800)};
function encodeBase64(s){const bytes=new TextEncoder().encode(s);let bin='';bytes.forEach(b=>bin+=String.fromCharCode(b));return btoa(bin)}
function decodeBase64(s){const bin=atob(s);return new TextDecoder().decode(Uint8Array.from(bin,c=>c.charCodeAt(0)))}
async function queryRealm(expr){const c=window.TOUCHLINE_CONFIG,r=await fetch(c.rpcUrl+'/',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'abci_query',params:{path:'vm/qeval_json',data:encodeBase64(expr)}})});if(!r.ok)throw Error('Realm query failed: '+r.status);const b=await r.json();if(b.error)throw Error(b.error.message||'RPC request failed');const response=b.result?.response?.ResponseBase;if(response?.Error)throw Error(typeof response.Error==='string'?response.Error:(response.Error.message||JSON.stringify(response.Error)));const data=response?.Data;if(!data)throw Error('No realm query data');const value=JSON.parse(decodeBase64(data))?.results?.[0]?.V?.value;if(typeof value!=='string')throw Error('Unexpected realm response');return value}
function msg(func,args=[]){return{type:'/vm.m_call',value:{caller:operatorAddress,send:'',pkg_path:window.TOUCHLINE_CONFIG.realmPath,func,args:args.map(String)}}}
function assertTransactionExecuted(r){if(r?.code!==0||r?.status!=='success')throw Error(r?.message||'Wallet transaction failed');if(r?.type==='TRANSACTION_BROADCAST_SUCCESS'||!r?.data?.deliverTx){const hash=r?.data?.hash?' Tx: '+r.data.hash:'';throw Error('Adena broadcast the transaction, but execution is not yet confirmed. Check its status before retrying.'+hash)}return r}
async function sendMessages(messages,memo){const c=window.TOUCHLINE_CONFIG;return assertTransactionExecuted(await window.adena.DoContract({messages, memo:memo||'Touchline operator',networkInfo:{chainId:c.chainId,rpcUrl:c.rpcUrl}}))}
function showResult(r){return (r?.data?.hash?'Tx '+r.data.hash:'Transaction confirmed')}
function parseCatalogue(raw){return raw.split(';').filter(Boolean).map(row=>{const [id,name,club,pos,price,points]=row.split('|');return{id:+id,name,club,pos,price:+price,points:+points}})}
async function refreshOperator(){
 const p=window.TOUCHLINE_CONFIG.realmPath;
 const [status,raw,admin,publisher,managerCount]=await Promise.all([queryRealm(p+'.GetMatchweekStatus()'),queryRealm(p+'.GetPlayerCatalogueSummary()'),queryRealm(p+'.GetAdminSummary()'),queryRealm(p+'.GetResultsPublisherSummary()'),queryRealm(p+'.ManagerCountSummary()')]);
 operatorLocked=status!=='OPEN';operatorFinalized=status==='FINALIZED';operatorPlayers=parseCatalogue(raw);operatorAdmin=admin;operatorPublisher=publisher;operatorManagerCount=Number(managerCount);operatorIsAdmin=operatorAddress===operatorAdmin;operatorIsPublisher=operatorAddress===operatorPublisher||operatorIsAdmin;
 $('#publisherAddress').value=operatorPublisher;
 $('#operatorStatus').textContent=status;
 $('#seedProgress').textContent=operatorPlayers.length+' / 24';
 $('#seedButton').disabled=!operatorIsAdmin||operatorLocked||operatorManagerCount>0||operatorPlayers.length>=24;
 $('#lockButton').disabled=!operatorIsAdmin||operatorLocked||operatorPlayers.length===0||operatorManagerCount===0||!operatorPublisher;
 $('#lockFeedback').textContent='Current status: '+status+' · '+operatorManagerCount+' submitted squads. Locking is irreversible.';
 $('#publisherFeedback').textContent=operatorPublisher?'Configured: '+operatorPublisher:'No results publisher configured.';
 $('#seedFeedback').textContent=!operatorIsAdmin?'Admin wallet required.':operatorManagerCount>0?'Catalogue is frozen after the first squad.':'Seed before entries open.';
 $('#finalizeButton').disabled=!operatorIsPublisher||!operatorLocked||operatorFinalized;
 $('#finalizeFeedback').textContent=operatorFinalized?'Results are finalized.':'Requires stats for every player selected by submitted squads.';
 $('#statsCount').textContent=operatorPlayers.length+' PLAYERS';
 await renderStats();
}
async function renderStats(){
 const p=window.TOUCHLINE_CONFIG.realmPath;
 if(!operatorPlayers.length){$('#statsRows').innerHTML='<tr><td colspan="12">No player catalogue found. Seed the player pool first.</td></tr>';return}
 const states=await Promise.all(operatorPlayers.map(player=>queryRealm(p+'.GetPlayerStatsStatusSummary('+player.id+')')));
 $('#statsRows').innerHTML=operatorPlayers.map((player,i)=>{const done=states[i]==='SET';return '<tr data-row="'+player.id+'"><td><b>'+escapeHTML(player.name)+'</b></td><td>'+escapeHTML(player.club)+' / '+player.pos+'</td>'+['min','goals','assists','cleanSheets','saves','yellowCards','redCards','ownGoals'].map((field,j)=>'<td><input type="number" min="0" max="'+[130,10,10,1,50,2,1,3][j]+'" value="0" data-field="'+field+'" '+(done||!operatorLocked||!operatorIsPublisher?'disabled':'')+'></td>').join('')+'<td><span class="stats-state '+(done?'set':'')+'">'+(done?'SUBMITTED':'PENDING')+'</span></td><td><button data-save="'+player.id+'" '+(done||!operatorLocked||!operatorIsPublisher?'disabled':'')+'>Save</button></td></tr>'}).join('');
 document.querySelectorAll('[data-save]').forEach(button=>button.addEventListener('click',()=>submitStats(+button.dataset.save)));
}
function escapeHTML(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
async function connectOperator(){if(!window.adena){toast('Adena wallet not detected.');return}try{const a=await window.adena.AddEstablish('Touchline Operator');if(a?.status!=='success'&&a?.type!=='ALREADY_CONNECTED')throw Error(a?.message||'Connection not approved');if(a?.code!==undefined&&a.code!==0&&a?.type!=='ALREADY_CONNECTED')throw Error(a?.message||'Connection not approved');const acc=await window.adena.GetAccount();const address=acc?.data?.address||acc?.address||acc?.account?.address;if(!address||!/^g1[0-9a-z]+$/.test(address))throw Error('Adena did not return a valid address');operatorAddress=address;$('#operatorName').textContent=address.slice(0,8)+'…';$('#operatorAddress').textContent='Adena connected';$('#operatorConnect').textContent='Wallet connected ✓';if(window.TOUCHLINE_CONFIG.demoMode){$('#demoWarning').hidden=false;$('#operatorStatus').textContent='DEMO CONFIGURATION';toast('Connected. Deploy and configure the realm before operator actions.');return}$('#demoWarning').hidden=true;await refreshOperator();$('#publisherButton').disabled=!operatorIsAdmin||!/^g1[0-9a-z]+$/.test($('#publisherAddress').value.trim());toast(operatorIsAdmin?'Connected as realm admin.':operatorIsPublisher?'Connected as results publisher.':'Connected wallet has no operator role.')}catch(e){toast(e.message||'Wallet connection failed')}}
async function seedNextBatch(){if(!operatorAddress)return toast('Connect Adena first');try{const seed=await fetch('player-pool-2026-27.json').then(r=>{if(!r.ok)throw Error('Player seed file unavailable');return r.json()});const existing=new Set(operatorPlayers.map(p=>p.id));const batch=seed.players.filter(p=>!existing.has(p.id)).slice(0,4);if(!batch.length)return toast('Player pool is already seeded.');const messages=batch.map(p=>msg('AddPlayer',[p.id,p.name,p.club,p.position,p.price_units]));$('#seedButton').disabled=true;const result=await sendMessages(messages,'Touchline: seed player batch');$('#seedFeedback').textContent=showResult(result);await refreshOperator();toast('Seeded '+batch.length+' players.')}catch(e){$('#seedFeedback').textContent=e.message;toast(e.message)}finally{$('#seedButton').disabled=!operatorIsAdmin||operatorLocked||operatorManagerCount>0||operatorPlayers.length>=24}}
async function setPublisher(){const address=$('#publisherAddress').value.trim();if(!/^g1[0-9a-z]+$/.test(address))return toast('Enter a valid-looking Gno address.');try{$('#publisherButton').disabled=true;const r=await sendMessages([msg('SetResultsPublisher',[address])],'Touchline: set results publisher');$('#publisherFeedback').textContent=showResult(r);await refreshOperator();toast('Publisher configured.')}catch(e){$('#publisherFeedback').textContent=e.message;toast(e.message)}finally{$('#publisherButton').disabled=!operatorIsAdmin||!/^g1[0-9a-z]+$/.test($('#publisherAddress').value.trim())}}
async function lockMatchweek(){if(!confirm('Lock the matchweek? New squad submissions will be permanently closed.'))return;try{$('#lockButton').disabled=true;const r=await sendMessages([msg('LockMatchweek')],'Touchline: lock matchweek');$('#lockFeedback').textContent=showResult(r);await refreshOperator();toast('Matchweek locked.')}catch(e){$('#lockFeedback').textContent=e.message;toast(e.message);$('#lockButton').disabled=!operatorIsAdmin||operatorLocked||operatorPlayers.length===0||operatorManagerCount===0||!operatorPublisher}}
async function submitStats(id){const row=document.querySelector('[data-row="'+id+'"]');const values=['min','goals','assists','cleanSheets','saves','yellowCards','redCards','ownGoals'].map(k=>Number(row.querySelector('[data-field="'+k+'"]').value));const limits=[130,10,10,1,50,2,1,3];if(values.some((v,i)=>!Number.isInteger(v)||v<0||v>limits[i]))return toast('One or more stats values are outside the permitted range.');const [minutes,goals,assists,cleanSheets,saves,yellowCards,redCards,ownGoals]=values;if(minutes===0&&values.slice(1).some(v=>v!==0))return toast('A player with zero minutes cannot have match events.');if(cleanSheets>0&&minutes<60)return toast('A clean sheet requires 60+ minutes.');const player=operatorPlayers.find(p=>p.id===id);if(player.pos!=='GK'&&saves>0)return toast('Saves can only be recorded for goalkeepers.');try{const button=row.querySelector('[data-save]');button.disabled=true;const args=[id,minutes,goals,assists,cleanSheets,saves,yellowCards,redCards,ownGoals];const r=await sendMessages([msg('SetPlayerStatsRaw',args)],'Touchline: submit player stats');toast('Stats saved: '+player.name);await refreshOperator()}catch(e){toast(e.message);row.querySelector('[data-save]').disabled=false}}
async function finalizeResults(){if(!confirm('Finalize the matchweek? This stores final scores and cannot be reversed.'))return;try{$('#finalizeButton').disabled=true;const r=await sendMessages([msg('FinalizeMatchweek')],'Touchline: finalize results');$('#finalizeFeedback').textContent=showResult(r);await refreshOperator();toast('Matchweek finalized.')}catch(e){$('#finalizeFeedback').textContent=e.message;toast(e.message);$('#finalizeButton').disabled=!operatorIsPublisher||!operatorLocked||operatorFinalized}}
$('#operatorConnect').addEventListener('click',connectOperator);
$('#seedButton').addEventListener('click',seedNextBatch);
$('#publisherButton').addEventListener('click',setPublisher);
$('#lockButton').addEventListener('click',lockMatchweek);
$('#finalizeButton').addEventListener('click',finalizeResults);
$('#publisherAddress').addEventListener('input',()=>{$('#publisherButton').disabled=!operatorIsAdmin||window.TOUCHLINE_CONFIG.demoMode||!/^g1[0-9a-z]+$/.test($('#publisherAddress').value.trim())});
$('#demoWarning').hidden=!window.TOUCHLINE_CONFIG.demoMode;
if(window.TOUCHLINE_CONFIG.demoMode){$('#demoWarning').hidden=false;$('#seedButton').disabled=true;$('#publisherButton').disabled=true;$('#lockButton').disabled=true;$('#finalizeButton').disabled=true}
