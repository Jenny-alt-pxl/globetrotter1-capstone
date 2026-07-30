// ============================================================
// GlobeTrotter Yaoundé — app.js
// Talks to the Phase 1 monolith API. All images referenced here
// are local files under images/<market-slug>/illustration.svg —
// no external links, no CDN, nothing fetched off the internet.
// ============================================================

// If this page is opened directly as a local file (file:// protocol,
// e.g. double-clicking index.html), the API has to be addressed with
// the full http://localhost:4000 URL. But when it's served through the
// Docker/nginx reverse proxy (or any real web server), a relative /api
// path works and avoids CORS entirely -- nginx forwards it to the
// backend container automatically (see frontend/nginx.conf).
const API_BASE = window.location.protocol === 'file:' ?
    'http://localhost:4000/api' :
    '/api';

let state = {
    token: localStorage.getItem('gt_token') || null,
    user: JSON.parse(localStorage.getItem('gt_user') || 'null'),
    selected: new Set(),
    authMode: 'login'
};

function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 2600);
}

function authHeaders() {
    return state.token ? { 'Authorization': 'Bearer ' + state.token } : {};
}

async function api(path, opts = {}) {
    const res = await fetch(API_BASE + path, {
        ...opts,
        headers: { 'Content-Type': 'application/json', ...authHeaders(), ...(opts.headers || {}) }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Something went wrong');
    return data;
}

function starString(rating) {
    const full = Math.round(rating);
    return '★'.repeat(full) + '☆'.repeat(5 - full) + ` (${rating})`;
}

function imagePath(m) {
    // Admins upload real photos through the admin dashboard now (see admin.html).
    // market.image is a full URL like http://localhost:4000/uploads/xyz.jpg,
    // or null if nothing's been uploaded yet.
    return m.image || null;
}

function placeholderThumb(m) {
    const initial = (m.name || '?').trim().charAt(0).toUpperCase();
    return `<div class="thumb thumb-placeholder"><span>${initial}</span></div>`;
}

function marketCard(m, opts = {}) {
    const selected = state.selected.has(m.id);
    const img = imagePath(m);
    const thumbHtml = img ?
        `<img class="thumb" src="${img}" alt="Photo of ${m.name}" width="240" height="130">` :
        placeholderThumb(m);
    return `
  <div class="card" data-id="${m.id}">
    ${thumbHtml}
    <div class="card-body">
      <span class="type-tag type-${m.type}">${m.type.replace(/_/g,' ')}</span>
      <h3>${m.name}</h3>
      <div class="neigh">Location: ${m.neighborhood}</div>
      <p class="desc">${m.description}</p>
      ${opts.why && m.why && m.why.length ? `<div class="why">Why we suggest it: ${m.why.join(' · ')}</div>` : ''}
      <div class="tags">${m.tags.slice(0,4).map(t=>`<span class="chip">${t.replace(/_/g,' ')}</span>`).join('')}</div>
      <div class="meta-row">
        <span class="stars">${starString(m.rating)}</span>
        <span>${m.opening_hours}</span>
      </div>
      <div class="card-actions">
        <label class="select-row">
          <input type="checkbox" class="selectBox" ${selected?'checked':''}> Add to itinerary
        </label>
        <button type="button" class="ghost directionsBtn" data-lat="${m.latitude}" data-lng="${m.longitude}" data-name="${m.name.replace(/"/g,'&quot;')}">Get directions</button>
      </div>
    </div>
  </div>`;
}

// ---- Directions: routes the user from their current location to a market ----
// Embeds the route right on the page via Google Maps' key-less embed URL
// (maps?...&output=embed) instead of sending the user to a new tab —
// no API key, no billing account, nothing to configure.
const directionsOverlay = document.getElementById('directionsOverlay');
const directionsFrame = document.getElementById('directionsFrame');

function showDirectionsMap(origin, destination, destName) {
  const params = new URLSearchParams({ daddr: destination, output: 'embed' });
  if (origin) params.set('saddr', origin);
  document.getElementById('directionsTitle').textContent = destName ? `Directions to ${destName}` : 'Directions';
  directionsFrame.src = `https://www.google.com/maps?${params.toString()}`;
  directionsOverlay.classList.add('show');
}

function openDirections(destLat, destLng, destName) {
  const destination = (destLat && destLng) ? `${destLat},${destLng}` : (destName || '');
  if (!navigator.geolocation) {
    toast("Couldn't get your location — showing directions without it.");
    showDirectionsMap(null, destination, destName);
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => showDirectionsMap(`${pos.coords.latitude},${pos.coords.longitude}`, destination, destName),
    () => { toast("Couldn't get your location — showing directions without it."); showDirectionsMap(null, destination, destName); },
    { timeout: 8000 }
  );
}

document.getElementById('closeDirections').onclick = () => {
  directionsOverlay.classList.remove('show');
  directionsFrame.src = '';
};
directionsOverlay.addEventListener('click', (e) => {
  if (e.target.id === 'directionsOverlay') { directionsOverlay.classList.remove('show'); directionsFrame.src = ''; }
});

function renderSelCount(){
  document.getElementById('selCount').textContent = state.selected.size;
}

function attachCardHandlers(container){
  container.querySelectorAll('.card').forEach(card=>{
    const id = card.dataset.id;
    const box = card.querySelector('.selectBox');
    box.addEventListener('change', ()=>{
      if(box.checked) state.selected.add(id); else state.selected.delete(id);
      renderSelCount();
    });
    const dirBtn = card.querySelector('.directionsBtn');
    dirBtn.addEventListener('click', ()=>{
      openDirections(dirBtn.dataset.lat, dirBtn.dataset.lng, dirBtn.dataset.name);
    });
  });
}

async function loadResults(){
  const q = document.getElementById('q').value.trim();
  const neighborhood = document.getElementById('neighborhood').value;
  const type = document.getElementById('type').value;
  const price_range = document.getElementById('price').value;
  const params = new URLSearchParams();
  if(q) params.set('q', q);
  if(neighborhood) params.set('neighborhood', neighborhood);
  if(type) params.set('type', type);
  if(price_range) params.set('price_range', price_range);

  const grid = document.getElementById('resultsGrid');
  const sub = document.getElementById('resultsSub');
  try{
    const data = await api('/destinations?' + params.toString());
    sub.textContent = `${data.count} result(s)`;
    grid.innerHTML = data.results.length ? data.results.map(m=>marketCard(m)).join('') : '<div class="empty">No results. Try different filters.</div>';
    attachCardHandlers(grid);
  }catch(e){
    sub.textContent = 'Could not load results.';
    grid.innerHTML = `<div class="empty">Could not reach the API (${API_BASE}). Make sure the backend server is running on port 4000.</div>`;
  }
}

async function loadRecommendations(){
  const grid = document.getElementById('recGrid');
  const sub = document.getElementById('recSub');
  try{
    const data = await api('/recommendations?limit=4');
    sub.textContent = data.personalized
      ? 'Based on your preferences and past visits.'
      : 'Log in for personalized picks — meanwhile, here is what is trending.';
    grid.innerHTML = data.results.map(m=>marketCard(m, {why:true})).join('');
    attachCardHandlers(grid);
  }catch(e){
    grid.innerHTML = `<div class="empty">Could not load recommendations.</div>`;
  }
}

async function loadTrips(){
  const section = document.getElementById('myTripsSection');
  if(!state.token){ section.style.display='none'; return; }
  section.style.display='block';
  const grid = document.getElementById('tripsGrid');
  try{
    const data = await api('/itineraries');
    grid.innerHTML = data.results.length ? data.results.map(it=>`
      <div class="card">
        <div class="card-body">
          <span class="type-tag" style="background:var(--palm); margin-top:16px;">itinerary</span>
          <h3>${it.title}</h3>
          <div class="neigh">${it.planned_date ? 'Planned for: '+it.planned_date : ''}</div>
          <p class="desc">${it.notes || ''}</p>
          <div class="tags">${it.markets.map(m=>`<span class="chip">${m.name}</span>`).join('')}</div>
        </div>
      </div>
    `).join('') : '<div class="empty">No itineraries yet.</div>';
  }catch(e){
    grid.innerHTML = '<div class="empty">Could not load your itineraries.</div>';
  }
}

function refreshAuthUI(){
  const chip = document.getElementById('userChip');
  const guest = document.getElementById('guestChip');
  if(state.user){
    chip.style.display='flex';
    guest.style.display='none';
    document.getElementById('userName').textContent = state.user.name;
  }else{
    chip.style.display='none';
    guest.style.display='flex';
  }
}

/* ---- Auth modal logic ---- */
const authOverlay = document.getElementById('authOverlay');
function openAuth(mode){
  state.authMode = mode;
  document.getElementById('authTitle').textContent = mode==='login' ? 'Log in' : 'Create an account';
  document.getElementById('authSubmit').textContent = mode==='login' ? 'Log in' : 'Sign up';
  document.getElementById('authSwitch').textContent = mode==='login' ? "Don't have an account? Sign up." : 'Already have an account? Log in.';
  document.getElementById('nameField').style.display = mode==='register' ? 'block':'none';
  document.getElementById('prefsField').style.display = mode==='register' ? 'block':'none';
  document.getElementById('authError').style.display='none';
  authOverlay.classList.add('show');
}
document.getElementById('openLogin').onclick = ()=>openAuth('login');
document.getElementById('openRegister').onclick = ()=>openAuth('register');
document.getElementById('closeAuth').onclick = ()=>authOverlay.classList.remove('show');
document.getElementById('authSwitch').onclick = ()=>openAuth(state.authMode==='login'?'register':'login');

document.getElementById('authForm').addEventListener('submit', async (e)=>{
  e.preventDefault();
  const email = document.getElementById('authEmail').value;
  const password = document.getElementById('authPassword').value;
  const errBox = document.getElementById('authError');
  try{
    let data;
    if(state.authMode === 'login'){
      data = await api('/auth/login', { method:'POST', body: JSON.stringify({ email, password }) });
    }else{
      const name = document.getElementById('authName').value;
      const preferences = Array.from(document.querySelectorAll('#prefsField input:checked')).map(i=>i.value);
      data = await api('/auth/register', { method:'POST', body: JSON.stringify({ name, email, password, preferences }) });
    }
    state.token = data.token;
    state.user = data.user;
    localStorage.setItem('gt_token', state.token);
    localStorage.setItem('gt_user', JSON.stringify(state.user));
    authOverlay.classList.remove('show');
    refreshAuthUI();
    toast(`Welcome, ${data.user.name}!`);
    loadRecommendations();
    loadTrips();
  }catch(err){
    errBox.textContent = err.message;
    errBox.style.display='block';
  }
});

document.getElementById('logoutBtn').onclick = ()=>{
  state.token = null; state.user = null;
  localStorage.removeItem('gt_token'); localStorage.removeItem('gt_user');
  refreshAuthUI();
  loadRecommendations();
  loadTrips();
  toast('Logged out.');
};

/* ---- Trip modal logic ---- */
const tripOverlay = document.getElementById('tripOverlay');
document.getElementById('createTripBtn').onclick = ()=>{
  if(!state.token){ toast('Log in to create an itinerary.'); openAuth('login'); return; }
  if(state.selected.size === 0){ toast('Select at least one place first.'); return; }
  tripOverlay.classList.add('show');
};
document.getElementById('closeTrip').onclick = ()=>tripOverlay.classList.remove('show');

document.getElementById('tripForm').addEventListener('submit', async (e)=>{
  e.preventDefault();
  const title = document.getElementById('tripTitle').value;
  const planned_date = document.getElementById('tripDate').value;
  const notes = document.getElementById('tripNotes').value;
  const errBox = document.getElementById('tripError');
  try{
    await api('/itineraries', {
      method:'POST',
      body: JSON.stringify({ title, planned_date, notes, market_ids: Array.from(state.selected) })
    });
    tripOverlay.classList.remove('show');
    state.selected.clear();
    renderSelCount();
    document.getElementById('tripForm').reset();
    toast('Itinerary saved!');
    loadTrips();
    loadResults();
  }catch(err){
    errBox.textContent = err.message;
    errBox.style.display='block';
  }
});

document.getElementById('searchBtn').onclick = loadResults;
document.getElementById('q').addEventListener('keydown', (e)=>{ if(e.key==='Enter') loadResults(); });

/* ---- Hero: CTA buttons + live stats strip ---- */
document.getElementById('heroExplore').onclick = () => {
  document.getElementById('resultsSection').scrollIntoView({ behavior: 'smooth' });
};
document.getElementById('heroSignup').onclick = () => openAuth('register');

async function loadHeroStats() {
  const el = document.getElementById('heroStats');
  try {
    const data = await api('/destinations');
    const neighborhoods = new Set(data.results.map(m => m.neighborhood)).size;
    const types = new Set(data.results.map(m => m.type)).size;
    el.innerHTML = `
      <div class="stat"><b>${data.count}</b><span>places to shop &amp; eat</span></div>
      <div class="stat"><b>${neighborhoods}</b><span>neighborhoods</span></div>
      <div class="stat"><b>${types}</b><span>categories</span></div>
    `;
  } catch (e) {
    el.innerHTML = '';
  }
}

/* ---- init ---- */
refreshAuthUI();
loadResults();
loadRecommendations();
loadTrips();
loadHeroStats();