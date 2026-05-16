const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const crypto = require('crypto');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

const PORT = process.env.PORT || 3000;
const MAX_PLAYERS = 10;
const rooms = new Map();

app.use(express.static(path.join(__dirname, 'public')));
app.get('/room/:code', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

const THEMES = {
  Food:["Pizza","Sushi","Burger","Coffee","Pancake","Chocolate","Popcorn","Taco","Salad","Ice Cream","Pasta","Donut","Tea","Steak","Sandwich","Soup","Fries","Cheese","Apple","Cake","Waffle","Ramen","Curry","Bagel"],
  Animals:["Penguin","Lion","Tiger","Elephant","Shark","Dolphin","Owl","Snake","Bee","Cat","Dog","Whale","Wolf","Fox","Panda","Giraffe","Rabbit","Bear","Koala","Kangaroo","Horse","Octopus","Eagle","Frog"],
  Places:["Airport","Beach","Library","Hospital","Museum","School","Zoo","Gym","Restaurant","Hotel","Casino","Theater","Mall","Castle","Park","Desert","Forest","Island","Circus","Subway","Stadium","Church","Office","Prison"],
  Technology:["Robot","WiFi","Smartphone","Drone","Laptop","Keyboard","Streaming","Algorithm","Password","Server","Internet","Headphones","Camera","AI","Virtual Reality","Microchip","Satellite","Email","Bluetooth","Cloud","Firewall","Console","Tablet","Printer"],
  Nature:["Volcano","Rainbow","Waterfall","Tornado","Moon","Ocean","Thunderstorm","Glacier","River","Mountain","Jungle","Cave","Lightning","Desert","Hurricane","Flower","Tree","Fire","Snow","Wind","Comet","Coral","Meadow","Sunset"],
  Sports:["Soccer","Chess","Tennis","Boxing","Surfing","Golf","Bowling","Poker","Marathon","Skateboarding","Cycling","Swimming","Baseball","Basketball","Hockey","Skiing","Yoga","Karate","Fishing","Racing","Climbing","Darts","Cricket","Rugby"],
  Objects:["Umbrella","Mirror","Backpack","Toothbrush","Pillow","Scissors","Candle","Bicycle","Watch","Glasses","Bottle","Chair","Television","Clock","Helmet","Flashlight","Wallet","Compass","Key","Speaker","Blanket","Ladder","Magnet","Spoon"],
  Jobs:["Doctor","Chef","Teacher","Pilot","Lawyer","Detective","Musician","Farmer","Firefighter","Barber","Scientist","Architect","Actor","Programmer","Nurse","Photographer","Driver","Artist","Journalist","Police Officer","Mechanic","Dentist","Astronaut","Librarian"],
  Entertainment:["Netflix","Minecraft","Pokemon","Concert","Karaoke","YouTube","TikTok","Superhero","Horror Movie","Board Game","Comic","Opera","Festival","Arcade","DJ","Podcast","Anime","Cinema","Novel","Magic Show","Theater","Standup","Ballet","Cartoon"],
  Travel:["Train","Rocket","Taxi","Submarine","Motorcycle","Cruise Ship","Bus","Helicopter","Airplane","Scooter","Boat","Highway","Tunnel","Passport","Luggage","Map","Border","Journey","Camping","Road Trip","Ticket","Harbor","Station","Suitcase"],
  Space:["Galaxy","Nebula","Asteroid","Black Hole","Mars","Spaceship","Alien","Orbit","Telescope","Meteor","Astronaut","Satellite","Comet","Moonbase","Cosmos","Gravity","Eclipse","Rocket","Planet","Starlight","Solar","Universe","Crater","Mission"],
  Music:["Piano","Guitar","Drums","Violin","Choir","Microphone","Melody","Rhythm","Concert","Album","Bass","Opera","Jazz","Rock","Synthesizer","Flute","Trumpet","Headphones","Playlist","Festival","Singer","Studio","Record","Dance"],
  Movies:["Zombie","Detective","Romance","Spaceship","Villain","Hero","Director","Camera","Popcorn","Cinema","Trailer","Sequel","Oscar","Script","Actor","Scene","Monster","Comedy","Drama","Animation","Soundtrack","Premiere","Alien","Spy"],
  Fantasy:["Dragon","Wizard","Potion","Castle","Sword","Elf","Goblin","Quest","Magic","Spell","Knight","Treasure","Dungeon","Phoenix","Crown","Fairy","Wand","Curse","Kingdom","Oracle","Troll","Unicorn","Portal","Shield"],
  Science:["Atom","Gravity","Magnet","Microscope","Experiment","DNA","Laser","Formula","Planet","Energy","Fossil","Lab","Molecule","Electricity","Telescope","Bacteria","Crystal","Robot","Rocket","Chemical","Neuron","Vaccine","Circuit","Pressure"],
  Emotions:["Jealousy","Freedom","Anxiety","Luck","Fame","Trust","Chaos","Courage","Loneliness","Nostalgia","Joy","Fear","Anger","Hope","Pride","Guilt","Curiosity","Love","Relief","Embarrassment","Calm","Excitement","Patience","Doubt"],
  Events:["Wedding","Funeral","Birthday","Camping","Shopping","Graduation","Olympics","Sleepover","Date","Festival","Election","Parade","Interview","Exam","Picnic","Meeting","Concert","Vacation","Trial","Launch","Ceremony","Reunion","Tournament","Party"],
  Internet:["Meme","Hashtag","Streamer","Influencer","Emoji","Viral","Comment","Follower","Profile","Notification","Upload","Download","Captcha","Username","Avatar","Troll","Forum","Blog","Livestream","Reaction","Spam","Thread","DM","Feed"],
  Clothing:["Sneakers","Jacket","Hat","Gloves","Dress","Suit","Socks","Belt","Scarf","Sunglasses","Uniform","Boots","Hoodie","Jeans","Costume","Crown","Tie","Helmet","Mask","Pajamas","Ring","Watch","Backpack","Cape"],
  Household:["Kitchen","Bathroom","Sofa","Microwave","Vacuum","Curtain","Fridge","Lamp","Toaster","Sink","Bed","Doorbell","Carpet","Laundry","Mirror","Oven","Shower","Closet","Desk","Chair","Dishwasher","Pillow","Window","Shelf"],
  City:["Traffic","Skyscraper","Taxi","Metro","Bridge","Cafe","Billboard","Apartment","Park","Police","Market","Streetlight","Crosswalk","Museum","Office","Stadium","Restaurant","Subway","Construction","Elevator","Bus","Fountain","Graffiti","Plaza"],
  Ocean:["Coral","Shark","Dolphin","Submarine","Wave","Octopus","Treasure","Island","Anchor","Harbor","Sailboat","Jellyfish","Seaweed","Pearl","Whale","Tide","Reef","Lighthouse","Pirate","Shipwreck","Beach","Lagoon","Seashell","Current"],
  History:["Empire","Castle","Knight","Revolution","Pyramid","Pharaoh","Viking","Gladiator","Artifact","Museum","Treaty","Dynasty","Colony","Battle","Explorer","King","Queen","Ancient","Scroll","Ruins","Crown","Invention","Plague","Map"],
  Money:["Bank","Wallet","Coin","Credit Card","Budget","Auction","Stock","Salary","Tax","Treasure","Receipt","Loan","Investment","Casino","Debt","Cash","ATM","Market","Profit","Price","Gold","Invoice","Rent","Tip"],
  School:["Homework","Exam","Teacher","Notebook","Library","Pencil","Classroom","Recess","Backpack","Grade","Locker","Bell","Detention","Lecture","Campus","Textbook","Quiz","Project","Cafeteria","Diploma","Principal","Whiteboard","Uniform","Essay"],
  Health:["Doctor","Hospital","Medicine","Vaccine","Dentist","Ambulance","Nurse","Thermometer","Surgery","Bandage","Pharmacy","Virus","Fitness","Nutrition","Sleep","X-ray","Blood","Clinic","Stethoscope","Allergy","Mask","Pulse","Recovery","Pain"],
  Crime:["Detective","Suspect","Clue","Witness","Alibi","Fingerprint","Police","Prison","Robbery","Evidence","Trial","Lawyer","Mystery","Spy","Chase","Vault","Interrogation","Security","Camera","Escape","Handcuffs","Forensics","Case","Secret"],
  Weather:["Rain","Snow","Fog","Thunder","Lightning","Tornado","Hurricane","Rainbow","Cloud","Sunshine","Wind","Storm","Umbrella","Forecast","Blizzard","Heatwave","Drizzle","Hail","Humidity","Drought","Cyclone","Frost","Monsoon","Mist"],
  Vehicles:["Car","Train","Airplane","Bicycle","Boat","Rocket","Truck","Bus","Scooter","Tractor","Submarine","Helicopter","Motorcycle","Skateboard","Taxi","Ambulance","Firetruck","Van","Metro","Jet","Yacht","Cable Car","Drone","Hoverboard"],
  Mythology:["Zeus","Thor","Poseidon","Medusa","Hercules","Olympus","Kraken","Minotaur","Sphinx","Phoenix","Valkyrie","Mummy","Oracle","Titan","Pegasus","Cyclops","Mermaid","Hydra","Ares","Athena","Anubis","Ra","Loki","Odin"],
  Abstract:["Irony","Inflation","Mirage","Monopoly","Strategy","Justice","Memory","Balance","Risk","Signal","Pattern","Paradox","Secret","Rumor","Identity","Power","Silence","Chance","Order","Chaos","Value","Time","Trust","Truth"]
};

function makeCode() {
  return `ROOM-${crypto.randomBytes(12).toString('hex').toUpperCase()}`;
}
function publicRoom(room) {
  return {
    code: room.code,
    name: room.name,
    visibility: room.visibility,
    status: room.status,
    players: room.players.map(publicPerson),
    observers: room.observers.map(publicPerson),
    pendingPlayers: room.pendingPlayers.map(publicPerson),
    setup: room.setup,
    createdAt: room.createdAt,
    scores: room.scores,
    history: room.history,
    round: room.round ? {
      id: room.round.id,
      phase: room.round.phase,
      theme: room.round.theme,
      clueStyle: room.setup.clueStyle,
      voteMode: room.setup.voteMode,
      clueOrder: room.round.clueOrder,
      clueTurnIndex: room.round.clueTurnIndex,
      clues: room.round.clues,
      votes: room.round.votes,
      votedOut: room.round.votedOut,
      guess: room.round.guess,
      guessCorrect: room.round.guessCorrect
    } : null
  };
}
function publicPerson(p) {
  return { id: p.id, name: p.name, emoji: p.emoji, color: p.color, connected: p.connected };
}
function personRoomRole(room, id) {
  if (room.players.some(p => p.id === id)) return 'player';
  if (room.observers.some(p => p.id === id)) return 'observer';
  if (room.pendingPlayers.some(p => p.id === id)) return 'pendingPlayer';
  return 'none';
}
function findPerson(room, id) {
  return [...room.players, ...room.observers, ...room.pendingPlayers].find(p => p.id === id);
}
function sanitizeIdentity(input = {}) {
  return {
    id: String(input.id || crypto.randomUUID()).slice(0, 80),
    name: String(input.name || 'Player').trim().slice(0, 24) || 'Player',
    emoji: String(input.emoji || '😀').slice(0, 8),
    color: /^#[0-9a-fA-F]{6}$/.test(input.color || '') ? input.color : '#00ffff',
    connected: true
  };
}
function defaultSetup(setup = {}) {
  return {
    impostorCount: Math.max(1, Math.min(3, Number(setup.impostorCount || 1))),
    theme: THEMES[setup.theme] ? setup.theme : 'random',
    voteMode: setup.voteMode === 'open' ? 'open' : 'secret',
    clueStyle: setup.clueStyle === 'Short Phrase' ? 'Short Phrase' : 'One Word'
  };
}
function rand(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function shuffle(arr) { return [...arr].sort(() => Math.random() - 0.5); }
function emitHome() {
  io.emit('publicRooms', [...rooms.values()].filter(r => r.visibility === 'public').map(publicRoom));
}
function emitRoom(room) {
  io.to(room.code).emit('roomState', publicRoom(room));
  emitHome();
}
function sendPrivateRoles(room) {
  if (!room.round) return;
  for (const p of room.players) {
    const socketIds = [...io.sockets.sockets.values()].filter(s => s.data.clientId === p.id).map(s => s.id);
    for (const sid of socketIds) {
      io.to(sid).emit('privateRole', {
        roundId: room.round.id,
        role: room.round.impostors.includes(p.id) ? 'impostor' : 'civilian',
        theme: room.round.theme,
        word: room.round.impostors.includes(p.id) ? null : room.round.word
      });
    }
  }
}
function setupHash(room) {
  return JSON.stringify({ playerIds: room.players.map(p => p.id), ...room.setup });
}
function applyPending(room) {
  while (room.pendingPlayers.length && room.players.length < MAX_PLAYERS) room.players.push(room.pendingPlayers.shift());
  if (room.pendingPlayers.length) room.observers.push(...room.pendingPlayers.splice(0));
}
function resetScoresIfSetupChanged(room) {
  const h = setupHash(room);
  if (room.scoreSetupHash && room.scoreSetupHash !== h) {
    room.scores = {};
    room.history = [];
  }
  room.scoreSetupHash = h;
  room.players.forEach(p => { if (room.scores[p.name] === undefined) room.scores[p.name] = 0; });
}
function startRound(room) {
  if (room.status === 'active') return { error: 'A round is already active.' };
  applyPending(room);
  if (room.players.length < 3) return { error: 'Need at least 3 players.' };
  if (room.setup.impostorCount >= room.players.length) return { error: 'Impostors must be fewer than players.' };
  resetScoresIfSetupChanged(room);
  const theme = room.setup.theme === 'random' ? rand(Object.keys(THEMES)) : room.setup.theme;
  const word = rand(THEMES[theme]);
  const impostors = shuffle(room.players).slice(0, room.setup.impostorCount).map(p => p.id);
  room.status = 'active';
  room.round = {
    id: crypto.randomUUID(),
    phase: 'reveal',
    theme,
    word,
    impostors,
    clueOrder: room.players.map(p => p.id),
    clueTurnIndex: 0,
    clues: [],
    votes: {},
    votedOut: null,
    guess: null,
    guessCorrect: false
  };
  return { ok: true };
}
function concludeRound(room) {
  const r = room.round;
  if (!r) return;
  const impostorCaught = r.votedOut && r.impostors.includes(r.votedOut);
  if (!impostorCaught) {
    for (const id of r.impostors) {
      const p = room.players.find(x => x.id === id);
      if (p) room.scores[p.name] = (room.scores[p.name] || 0) + 3;
    }
  }
  if (r.guessCorrect) {
    for (const id of r.impostors) {
      const p = room.players.find(x => x.id === id);
      if (p) room.scores[p.name] = (room.scores[p.name] || 0) + 2;
    }
  }
  for (const [voterId, targetId] of Object.entries(r.votes)) {
    if (r.impostors.includes(targetId)) {
      const voter = room.players.find(p => p.id === voterId);
      if (voter) room.scores[voter.name] = (room.scores[voter.name] || 0) + (impostorCaught ? 1 : 2);
    }
  }
  room.history.push({
    round: room.history.length + 1,
    theme: r.theme,
    word: r.word,
    impostors: r.impostors.map(id => room.players.find(p => p.id === id)?.name || 'Unknown'),
    votedOut: room.players.find(p => p.id === r.votedOut)?.name || 'Nobody / tie',
    guess: r.guess || '(none)',
    correct: r.guessCorrect
  });
  room.status = 'waiting';
  room.round.phase = 'results';
  applyPending(room);
}

io.on('connection', socket => {
  socket.on('hello', identity => {
    const p = sanitizeIdentity(identity);
    socket.data.clientId = p.id;
    socket.data.identity = p;
    socket.emit('themes', Object.keys(THEMES));
    socket.emit('publicRooms', [...rooms.values()].filter(r => r.visibility === 'public').map(publicRoom));
  });

  socket.on('createRoom', ({ identity, name, visibility, setup, joinAs }, cb = () => {}) => {
    const p = sanitizeIdentity(identity);
    socket.data.clientId = p.id;
    socket.data.identity = p;
    const room = {
      code: makeCode(),
      name: String(name || 'Neon Table').trim().slice(0, 40) || 'Neon Table',
      visibility: visibility === 'private' ? 'private' : 'public',
      setup: defaultSetup(setup),
      status: 'waiting',
      createdAt: Date.now(),
      players: [],
      observers: [],
      pendingPlayers: [],
      scores: {},
      history: [],
      scoreSetupHash: '',
      round: null
    };
    if (joinAs === 'observer') room.observers.push(p); else room.players.push(p);
    rooms.set(room.code, room);
    socket.join(room.code);
    cb({ ok: true, code: room.code });
    emitRoom(room);
  });

  socket.on('joinRoom', ({ code, identity, joinAs }, cb = () => {}) => {
    const room = rooms.get(String(code || '').trim());
    if (!room) return cb({ error: 'Room not found.' });
    const p = sanitizeIdentity(identity);
    socket.data.clientId = p.id;
    socket.data.identity = p;
    socket.join(room.code);
    let existing = findPerson(room, p.id);
    if (existing) Object.assign(existing, p, { connected: true });
    else if (joinAs === 'observer') room.observers.push(p);
    else if (room.status === 'active') {
      if (room.players.length + room.pendingPlayers.length < MAX_PLAYERS) room.pendingPlayers.push(p);
      else room.observers.push(p);
    } else if (room.players.length < MAX_PLAYERS) room.players.push(p);
    else room.observers.push(p);
    cb({ ok: true, room: publicRoom(room), role: personRoomRole(room, p.id) });
    emitRoom(room);
    sendPrivateRoles(room);
  });

  socket.on('switchRole', ({ code, role }, cb = () => {}) => {
    const room = rooms.get(code);
    const id = socket.data.clientId;
    if (!room || !id) return cb({ error: 'Room not found.' });
    const p = sanitizeIdentity(socket.data.identity);
    room.players = room.players.filter(x => x.id !== id);
    room.observers = room.observers.filter(x => x.id !== id);
    room.pendingPlayers = room.pendingPlayers.filter(x => x.id !== id);
    if (role === 'observer') room.observers.push(p);
    else if (room.status === 'active') {
      if (room.players.length + room.pendingPlayers.length < MAX_PLAYERS) room.pendingPlayers.push(p);
      else room.observers.push(p);
    } else if (room.players.length < MAX_PLAYERS) room.players.push(p);
    else room.observers.push(p);
    cb({ ok: true, role: personRoomRole(room, id) });
    emitRoom(room);
  });

  socket.on('updateSetup', ({ code, setup }, cb = () => {}) => {
    const room = rooms.get(code);
    if (!room) return cb({ error: 'Room not found.' });
    if (room.status === 'active') return cb({ error: 'Cannot change setup during active round.' });
    room.setup = defaultSetup(setup);
    room.scoreSetupHash = ''; // next start will reset score if changed
    cb({ ok: true });
    emitRoom(room);
  });

  socket.on('startRound', ({ code }, cb = () => {}) => {
    const room = rooms.get(code);
    if (!room) return cb({ error: 'Room not found.' });
    const result = startRound(room);
    if (result.error) return cb(result);
    cb({ ok: true });
    emitRoom(room);
    sendPrivateRoles(room);
  });

  socket.on('advancePhase', ({ code, phase }, cb = () => {}) => {
    const room = rooms.get(code);
    if (!room?.round) return cb({ error: 'No active round.' });
    if (!['clues', 'voting', 'guess'].includes(phase)) return cb({ error: 'Invalid phase.' });
    room.round.phase = phase;
    cb({ ok: true });
    emitRoom(room);
  });

  socket.on('submitClue', ({ code, clue }, cb = () => {}) => {
    const room = rooms.get(code);
    const id = socket.data.clientId;
    if (!room?.round || room.round.phase !== 'clues') return cb({ error: 'Not clue phase.' });
    const currentId = room.round.clueOrder[room.round.clueTurnIndex];
    if (id !== currentId) return cb({ error: 'Not your clue turn.' });
    const text = String(clue || '').trim().slice(0, 40);
    if (!text) return cb({ error: 'Enter a clue.' });
    room.round.clues.push({ playerId: id, playerName: findPerson(room, id)?.name || 'Player', clue: text });
    room.round.clueTurnIndex += 1;
    if (room.round.clueTurnIndex >= room.round.clueOrder.length) room.round.phase = 'voting';
    cb({ ok: true });
    emitRoom(room);
  });

  socket.on('submitVote', ({ code, targetId }, cb = () => {}) => {
    const room = rooms.get(code);
    const id = socket.data.clientId;
    if (!room?.round || room.round.phase !== 'voting') return cb({ error: 'Not voting phase.' });
    if (!room.players.some(p => p.id === id)) return cb({ error: 'Only players can vote.' });
    if (!room.players.some(p => p.id === targetId)) return cb({ error: 'Invalid target.' });
    if (id === targetId) return cb({ error: 'Cannot vote yourself.' });
    room.round.votes[id] = targetId;
    if (Object.keys(room.round.votes).length >= room.players.length) {
      const counts = {};
      Object.values(room.round.votes).forEach(v => counts[v] = (counts[v] || 0) + 1);
      let max = 0, votedOut = null, tie = false;
      for (const [target, count] of Object.entries(counts)) {
        if (count > max) { max = count; votedOut = target; tie = false; }
        else if (count === max) tie = true;
      }
      room.round.votedOut = tie ? null : votedOut;
      room.round.phase = 'guess';
    }
    cb({ ok: true });
    emitRoom(room);
  });

  socket.on('submitGuess', ({ code, guess }, cb = () => {}) => {
    const room = rooms.get(code);
    const id = socket.data.clientId;
    if (!room?.round || room.round.phase !== 'guess') return cb({ error: 'Not guess phase.' });
    if (!room.round.impostors.includes(id)) return cb({ error: 'Only an impostor can submit the final guess.' });
    const text = String(guess || '').trim().slice(0, 60);
    room.round.guess = text;
    room.round.guessCorrect = text.toLowerCase() === room.round.word.toLowerCase();
    concludeRound(room);
    cb({ ok: true });
    emitRoom(room);
  });

  socket.on('requestRooms', () => emitHome());

  socket.on('disconnect', () => {
    const id = socket.data.clientId;
    if (!id) return;
    for (const room of rooms.values()) {
      const p = findPerson(room, id);
      if (p) p.connected = false;
      emitRoom(room);
    }
  });
});

server.listen(PORT, () => console.log(`IMPOSTOR server running on http://localhost:${PORT}`));
