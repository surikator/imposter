const socket = io();
const EMOJIS = ["😀","😎","🤖","👽","👾","🦊","🐼","🐸","🐵","🐯","🦁","🐺","🐱","🐶","🐧","🦄","🐉","🦖","🦕","🦉","🦅","🦈","🐙","🪼","🦋","🐝","🌵","🌈","🔥","⚡","🌙","⭐","☄️","🚀","🛸","🛰️","🎮","🎲","🎭","🎧","🎤","🎸","🥁","🎯","🏆","⚽","🏀","🎾","♟️","🃏","🍕","🍔","🍣","🌮","🍩","🍿","☕","🍦","🥑","🍉","🧃","💎","🔮","🧪","🧬","🧲","🗝️","🧭","📡","💾","📱","💻","🕹️","🧠","🕵️","🥷","🧙","🧛","🧟","🦸","🦹","👑","🎩","🪐","🏝️","🌋","🏰","🏙️","🎪","🚗","🚂","✈️","🚁","🚢","🏍️"];
let themes = [];
let selectedEmoji = localStorage.getItem('emoji') || '😀';
let selectedColor = localStorage.getItem('color') || '#00ffff';
let clientId = localStorage.getItem('clientId') || crypto.randomUUID();
let currentRoom = null;
let privateRole = null;
localStorage.setItem('clientId', clientId);

function $(id){return document.getElementById(id)}
function escapeHtml(s){return String(s??'').replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]))}
function hideAll(){['splash','offline','onlineHome','room'].forEach(id=>$(id).classList.add('hidden'))}
function showSplash(){hideAll();$('splash').classList.remove('hidden');history.replaceState(null,'','/')}
function showOffline(){hideAll();$('offline').classList.remove('hidden');mountSetup('offlineSetup','offline',true)}
function showOnlineHome(){hideAll();$('onlineHome').classList.remove('hidden');initIdentity();mountSetup('onlineSetup','online',false);socket.emit('requestRooms');history.replaceState(null,'','/')}
function identity(){return {id:clientId,name:($('nameInput')?.value||localStorage.getItem('name')||'Player').trim()||'Player',emoji:selectedEmoji,color:selectedColor}}
function saveIdentity(){localStorage.setItem('name',$('nameInput').value);hello()}
function hello(){socket.emit('hello', identity())}
function callback(fn){return res=>{ if(res?.error) alert(res.error); else fn?.(res); }}

socket.on('connect', hello);
socket.on('themes', list=>{themes=list; mountSetup('onlineSetup','online',false); mountSetup('offlineSetup','offline',true); mountSetup('roomSetup','room',false)});
socket.on('publicRooms', renderPublicRooms);
socket.on('roomState', room=>{currentRoom=room; renderRoom();});
socket.on('privateRole', role=>{privateRole=role; renderOnlineGame();});

function initIdentity(){
  $('nameInput').value = localStorage.getItem('name') || 'Player';
  const ap=$('avatarPicker');
  if(!ap.dataset.ready){
    EMOJIS.forEach(e=>{const d=document.createElement('div');d.className='avatar-choice';d.textContent=e;d.onclick=()=>{selectedEmoji=e;localStorage.setItem('emoji',e);renderIdentity()};ap.appendChild(d)});
    ap.dataset.ready='1';
  }
  const cg=$('colorGrid');
  if(!cg.dataset.ready){
    for(let r=0;r<16;r++)for(let g=0;g<16;g++)for(let b=0;b<16;b++){
      const hex='#'+[r,g,b].map(v=>(v*17).toString(16).padStart(2,'0')).join('');
      const s=document.createElement('div');s.className='color-swatch';s.title=hex;s.style.background=hex;s.onclick=()=>{selectedColor=hex;localStorage.setItem('color',hex);renderIdentity()};cg.appendChild(s);
    }
    cg.dataset.ready='1';
  }
  renderIdentity();
}
function renderIdentity(){
  $('avatarPreview').textContent=selectedEmoji;$('avatarPreview').style.background=selectedColor;$('colorPreview').textContent=selectedColor;
  document.querySelectorAll('.avatar-choice').forEach(c=>c.classList.toggle('selected',c.textContent===selectedEmoji));
  document.querySelectorAll('.color-swatch').forEach(c=>c.classList.toggle('selected',c.title===selectedColor));
  hello();
}
function toggleCreateRoom(){ $('createRoomPanel').classList.toggle('hidden'); }
function mountSetup(mount,prefix,includePlayers){
  if(!$(mount))return;
  $(mount).innerHTML = `${includePlayers?`<label>Players</label><input id="${prefix}Players" value="Alex, Sam, Mia, Jordan">`:''}
  <div class="grid"><div><label>Impostors</label><select id="${prefix}ImpostorCount"><option>1</option><option>2</option><option>3</option></select></div><div><label>Theme</label><select id="${prefix}Theme"><option value="random">Random Theme</option>${themes.map(t=>`<option value="${t}">${t}</option>`).join('')}</select></div></div>
  <div class="grid"><div><label>Voting Mode</label><select id="${prefix}Vote"><option value="secret">Secret Voting</option><option value="open">Open Voting</option></select></div><div><label>Clue Style</label><select id="${prefix}Clue"><option>One Word</option><option>Short Phrase</option></select></div></div>`;
}
function readSetup(prefix){return {impostorCount:+$(`${prefix}ImpostorCount`).value,theme:$(`${prefix}Theme`).value,voteMode:$(`${prefix}Vote`).value,clueStyle:$(`${prefix}Clue`).value}}
function createRoom(){socket.emit('createRoom',{identity:identity(),name:$('roomName').value,visibility:$('visibility').value,setup:readSetup('online'),joinAs:$('joinAs').value},callback(res=>joinRoom(res.code,'player')))}
function joinByCode(){joinRoom($('codeInput').value.trim(),'player')}
function joinRoom(code,joinAs='player'){socket.emit('joinRoom',{code,identity:identity(),joinAs},callback(res=>{currentRoom=res.room;privateRole=null;hideAll();$('room').classList.remove('hidden');history.replaceState(null,'',`/room/${code}`);renderRoom()}))}
function switchRole(role){if(currentRoom) socket.emit('switchRole',{code:currentRoom.code,role},callback())}
function updateSetup(){if(currentRoom) socket.emit('updateSetup',{code:currentRoom.code,setup:readSetup('room')},callback())}
function startRound(){if(currentRoom) socket.emit('startRound',{code:currentRoom.code},callback())}
function advancePhase(phase){socket.emit('advancePhase',{code:currentRoom.code,phase},callback())}
function copyLink(){navigator.clipboard?.writeText($('roomLink').textContent);alert('Link copied.')}
function renderPublicRooms(rooms){
  const el=$('publicRooms'); if(!el)return;
  if(!rooms.length){el.innerHTML='<p class="small">No public rooms yet.</p>';return;}
  el.innerHTML=rooms.map(r=>`<div class="room-row"><div><strong>${escapeHtml(r.name)}</strong><div class="small">${r.players.length}/10 players · ${r.observers.length} observers · ${r.status}</div><div class="small">${escapeHtml(r.code)}</div></div><button onclick="joinRoom('${r.code}','player')">Join</button><button class="secondary" onclick="joinRoom('${r.code}','observer')">Observe</button></div>`).join('');
}
function renderRoom(){
  if(!currentRoom)return;
  hideAll();$('room').classList.remove('hidden');
  $('roomTitle').textContent=currentRoom.name;
  $('roomMeta').innerHTML=`<span class="chip">${currentRoom.visibility}</span><span class="chip">${currentRoom.status}</span><span class="chip">Theme: ${currentRoom.setup.theme}</span><span class="chip">Impostors: ${currentRoom.setup.impostorCount}</span>`;
  $('roomLink').textContent=location.origin+'/room/'+currentRoom.code;
  $('players').innerHTML=currentRoom.players.map(personRow).join('')||'<p class="small">No players.</p>';
  $('observers').innerHTML=currentRoom.observers.map(personRow).join('')||'<p class="small">No observers.</p>';
  if(currentRoom.pendingPlayers.length) $('observers').innerHTML += `<div class="notice"><strong>Pending next round:</strong> ${currentRoom.pendingPlayers.map(p=>escapeHtml(p.name)).join(', ')}</div>`;
  mountSetup('roomSetup','room',false);
  if($('roomImpostorCount')) $('roomImpostorCount').value=currentRoom.setup.impostorCount;
  if($('roomTheme')) $('roomTheme').value=currentRoom.setup.theme;
  if($('roomVote')) $('roomVote').value=currentRoom.setup.voteMode;
  if($('roomClue')) $('roomClue').value=currentRoom.setup.clueStyle;
  renderOnlineGame();
}
function personRow(p){return `<div class="player-row"><div><span class="avatarBadge" style="background:${p.color}">${p.emoji}</span>${escapeHtml(p.name)} ${p.connected?'':'<span class="small">offline</span>'}</div></div>`}
function myPlayer(){return currentRoom?.players.find(p=>p.id===clientId)}
function isPlayer(){return !!myPlayer()}
function renderOnlineGame(){
  const el=$('onlineGame'); if(!el||!currentRoom)return;
  const r=currentRoom.round;
  if(!r){el.innerHTML='<div class="card"><h2>Waiting to Start</h2><p>Press Start Round when everyone is in.</p></div>'+scoreHistoryHtml(currentRoom);return;}
  let html='';
  if(r.phase==='reveal'){
    if(isPlayer()){
      if(privateRole?.roundId===r.id){
        html += `<div class="card reveal"><h2>Your Private Info</h2>${privateRole.role==='impostor'?`<div class="big">IMPOSTOR</div><div class="theme">Theme clue: ${escapeHtml(privateRole.theme)}</div><p>You do not know the word.</p>`:`<div class="theme">Theme: ${escapeHtml(privateRole.theme)}</div><div class="big">${escapeHtml(privateRole.word)}</div>`}</div>`;
      } else html += '<div class="card"><p>Waiting for private role...</p></div>';
    } else html += '<div class="card"><h2>Reveal Phase</h2><p>Players are privately receiving their word or theme clue.</p></div>';
    html += `<div class="card"><button onclick="advancePhase('clues')">Everyone is Ready → Clues</button></div>`;
  }
  if(r.phase==='clues'){
    const currentId=r.clueOrder[r.clueTurnIndex]; const current=currentRoom.players.find(p=>p.id===currentId);
    html += `<div class="card"><h2>Clue Phase</h2><p>Current turn: <strong>${escapeHtml(current?.name||'Done')}</strong></p><div class="clue-list">${r.clues.map(c=>`<div class="clue-item"><strong>${escapeHtml(c.playerName)}:</strong> ${escapeHtml(c.clue)}</div>`).join('')}</div>`;
    if(clientId===currentId) html += `<input id="clueInput" placeholder="Your ${currentRoom.setup.clueStyle.toLowerCase()} clue"><button onclick="submitClue()">Submit Clue</button>`;
    html += `<button class="secondary" onclick="advancePhase('voting')">Skip to Voting</button></div>`;
  }
  if(r.phase==='voting'){
    const voted=!!r.votes[clientId];
    html += `<div class="card"><h2>Voting</h2><p>${Object.keys(r.votes).length}/${currentRoom.players.length} votes submitted.</p>`;
    if(isPlayer()&&!voted){ html += `<div class="vote-grid">${currentRoom.players.filter(p=>p.id!==clientId).map(p=>`<button onclick="submitVote('${p.id}')"><span class="avatarBadge" style="background:${p.color}">${p.emoji}</span>${escapeHtml(p.name)}</button>`).join('')}</div>`; }
    else if(isPlayer()) html += '<p class="notice">Vote submitted.</p>'; else html += '<p>Observers are watching the vote.</p>';
    if(currentRoom.setup.voteMode==='open') html += `<div class="hr"></div>${Object.entries(r.votes).map(([v,t])=>`${nameOf(v)} → ${nameOf(t)}`).join('<br>')}`;
    html += '</div>';
  }
  if(r.phase==='guess'){
    const out=nameOf(r.votedOut)||'Nobody / tie';
    const amImp=privateRole?.roundId===r.id&&privateRole.role==='impostor';
    html += `<div class="card"><h2>Impostor Final Guess</h2><p>Voted out: <strong>${escapeHtml(out)}</strong></p><p>The impostor team always gets a final guess.</p>`;
    if(amImp) html += `<input id="guessInput" placeholder="Guess the secret word"><button onclick="submitGuess()">Submit Final Guess</button>`;
    else html += '<p class="notice">Waiting for an impostor to submit the final guess.</p>';
    html += '</div>';
  }
  if(r.phase==='results'){
    html += `<div class="card"><h2>Round Results</h2><p><strong>Theme:</strong> ${escapeHtml(r.theme)}</p><p><strong>Word:</strong> hidden until server history below updates</p><p><strong>Voted out:</strong> ${escapeHtml(nameOf(r.votedOut)||'Nobody / tie')}</p><p><strong>Guess:</strong> ${escapeHtml(r.guess||'(none)')} · ${r.guessCorrect?'correct':'wrong'}</p><button onclick="startRound()">Next Round</button></div>`;
  }
  html += scoreHistoryHtml(currentRoom);
  el.innerHTML=html;
}
function nameOf(id){return currentRoom?.players.find(p=>p.id===id)?.name||''}
function submitClue(){socket.emit('submitClue',{code:currentRoom.code,clue:$('clueInput').value},callback())}
function submitVote(targetId){socket.emit('submitVote',{code:currentRoom.code,targetId},callback())}
function submitGuess(){socket.emit('submitGuess',{code:currentRoom.code,guess:$('guessInput').value},callback())}
function scoreHistoryHtml(room){
  const scores=Object.entries(room.scores||{}).sort((a,b)=>b[1]-a[1]);
  return `<div class="card"><h2>SCORE</h2><table class="score-table"><thead><tr><th>Player</th><th>Points</th></tr></thead><tbody>${scores.map(([p,s])=>`<tr><td>${escapeHtml(p)}</td><td>${s}</td></tr>`).join('')}</tbody></table></div><div class="card"><h2>Round History</h2><div class="history">${(room.history||[]).slice().reverse().map(h=>`<div class="card"><strong>Round ${h.round}</strong><div class="small">Theme: ${escapeHtml(h.theme)} · Word: ${escapeHtml(h.word)}</div><div class="small">Impostors: ${h.impostors.map(escapeHtml).join(', ')}</div><div class="small">Voted Out: ${escapeHtml(h.votedOut)} · Guess: ${escapeHtml(h.guess)} · ${h.correct?'Correct':'Wrong'}</div></div>`).join('')||'<p class="small">No rounds yet.</p>'}</div></div>`;
}

// Minimal offline engine, independent from server.
let offlineState={scores:{},history:[],setupHash:'',players:[],impostors:[],theme:'',word:'',votes:{},revealIndex:0};
function offlineStart(){
  const setup=readSetup('offline'); const players=$('offlinePlayers').value.split(',').map(x=>x.trim()).filter(Boolean); if(players.length<3)return alert('Need at least 3 players.');
  const h=JSON.stringify({players,...setup}); if(offlineState.setupHash&&offlineState.setupHash!==h){offlineState.scores={};offlineState.history=[];} offlineState.setupHash=h;
  players.forEach(p=>{if(offlineState.scores[p]===undefined)offlineState.scores[p]=0}); offlineState.players=players;
  const theme=setup.theme==='random'?themes[Math.floor(Math.random()*themes.length)]:setup.theme; offlineState.theme=theme;
  alert('Offline mode in this server app is intentionally compact. For full pass-and-play, use the previous single-file offline app or continue with ONLINE mode.');
}

function rand(arr){return arr[Math.floor(Math.random()*arr.length)]}
const pathRoom = location.pathname.match(/\/room\/(ROOM-[A-F0-9]+)/);
initIdentity(); mountSetup('onlineSetup','online',false); mountSetup('offlineSetup','offline',true);
if(pathRoom){ showOnlineHome(); setTimeout(()=>joinRoom(pathRoom[1],'player'),300); } else showSplash();
