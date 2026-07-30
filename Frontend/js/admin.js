const API_BASE = "http://localhost:4000/api";

let state = {
  token: localStorage.getItem("gt_token") || null,
  user: JSON.parse(localStorage.getItem("gt_user") || "null"),
  markets: []
};

function toast(msg){
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(()=>t.classList.remove("show"), 2600);
}
function authHeaders(){ return state.token ? { "Authorization": "Bearer " + state.token } : {}; }

async function api(path, opts={}){
  const res = await fetch(API_BASE + path, { ...opts, headers: { "Content-Type": "application/json", ...authHeaders(), ...(opts.headers||{}) } });
  const data = await res.json().catch(()=>({}));
  if(!res.ok) throw new Error(data.error || "Something went wrong");
  return data;
}
async function apiUpload(path, formData){
  const res = await fetch(API_BASE + path, { method: "POST", headers: { ...authHeaders() }, body: formData });
  const data = await res.json().catch(()=>({}));
  if(!res.ok) throw new Error(data.error || "Upload failed");
  return data;
}

function showGate(){
  document.getElementById("loginGate").style.display = "block";
  document.getElementById("adminPanel").style.display = "none";
  document.getElementById("userChip").style.display = "none";
}
function showPanel(){
  document.getElementById("loginGate").style.display = "none";
  document.getElementById("adminPanel").style.display = "block";
  document.getElementById("userChip").style.display = "flex";
  document.getElementById("userName").textContent = state.user.name + " (admin)";
  loadMarkets();
}
function checkAccess(){
  if(state.token && state.user && state.user.role === "admin"){ showPanel(); } else { showGate(); }
}

document.getElementById("adminLoginForm").addEventListener("submit", async (e)=>{
  e.preventDefault();
  const email = document.getElementById("loginEmail").value;
  const password = document.getElementById("loginPassword").value;
  const errBox = document.getElementById("loginError");
  try{
    const data = await api("/auth/login", { method:"POST", body: JSON.stringify({ email, password }) });
    if(data.user.role !== "admin"){ errBox.textContent = "This account does not have admin access."; errBox.style.display="block"; return; }
    state.token = data.token; state.user = data.user;
    localStorage.setItem("gt_token", state.token);
    localStorage.setItem("gt_user", JSON.stringify(state.user));
    checkAccess();
    toast("Welcome, " + data.user.name);
  }catch(err){ errBox.textContent = err.message; errBox.style.display="block"; }
});

document.getElementById("logoutBtn").onclick = ()=>{
  state.token = null; state.user = null;
  localStorage.removeItem("gt_token"); localStorage.removeItem("gt_user");
  checkAccess();
};

function adminRow(m){
  const thumb = m.image ? `<img class="admin-thumb" src="${m.image}" alt="${m.name}">` : `<div class="admin-thumb-placeholder">${(m.name||"?").charAt(0).toUpperCase()}</div>`;
  const stars = "*".repeat(Math.round(m.rating || 0)) + "-".repeat(5 - Math.round(m.rating || 0));
  return `<div class="admin-row" data-id="${m.id}">${thumb}
    <div class="admin-info">
      <div class="name">${m.name}</div>
      <div class="meta">${m.neighborhood} &middot; ${m.type.replace(/_/g," ")}</div>
      <div class="meta">Rating: ${stars} (${m.rating || 0}/5) &middot; ${m.price_range || "n/a"} &middot; ${m.opening_hours || "hours not set"}</div>
      <div class="meta" style="font-style:italic;">${m.description ? m.description.slice(0,120) + (m.description.length>120?"...":"") : "No description yet -- click Edit to add one."}</div>
    </div>
    <div class="admin-actions">
      <input type="file" class="uploadInput" accept="image/*">
      <button type="button" class="secondary uploadBtn">Upload photo</button>
      <button type="button" class="ghost editBtn">Edit</button>
      <button type="button" class="danger deleteBtn">Delete</button>
    </div></div>`;
}

async function loadMarkets(){
  const listEl = document.getElementById("adminList");
  try{
    const data = await api("/destinations");
    state.markets = data.results;
    document.getElementById("adminListSub").textContent = data.count + " market(s)";
    listEl.innerHTML = state.markets.map(adminRow).join("");
    document.querySelectorAll(".admin-row").forEach(row=>{
      const id = row.dataset.id;
      row.querySelector(".uploadBtn").addEventListener("click", async ()=>{
        const fileInput = row.querySelector(".uploadInput");
        if(!fileInput.files.length){ toast("Choose a file first."); return; }
        const formData = new FormData();
        formData.append("image", fileInput.files[0]);
        try{ await apiUpload(`/destinations/${id}/image`, formData); toast("Photo uploaded."); loadMarkets(); }
        catch(err){ toast(err.message); }
      });
      row.querySelector(".deleteBtn").addEventListener("click", async ()=>{
        if(!confirm("Delete this market?")) return;
        try{ await api(`/destinations/${id}`, { method:"DELETE" }); toast("Deleted."); loadMarkets(); }
        catch(err){ toast(err.message); }
      });
    });
  }catch(err){ listEl.innerHTML = `<div class="empty">${err.message}</div>`; }
}

document.getElementById("createForm").addEventListener("submit", async (e)=>{
  e.preventDefault();
  const errBox = document.getElementById("createError");
  try{
    await api("/destinations", { method:"POST", body: JSON.stringify({
      name: document.getElementById("newName").value,
      type: document.getElementById("newType").value,
      neighborhood: document.getElementById("newNeighborhood").value,
      address: document.getElementById("newAddress").value,
      opening_hours: document.getElementById("newHours").value,
      price_range: document.getElementById("newPrice").value,
      description: document.getElementById("newDescription").value,
      tags: []
    })});
    document.getElementById("createForm").reset();
    toast("Market created."); loadMarkets();
  }catch(err){ errBox.textContent = err.message; errBox.style.display="block"; }
});

checkAccess();


// ---- Edit market (restored: this was dropped during an earlier fix) ----
const editOverlay = document.getElementById("editOverlay");

function openEdit(market) {
  document.getElementById("editId").value = market.id;
  document.getElementById("editName").value = market.name;
  document.getElementById("editNeighborhood").value = market.neighborhood;
  document.getElementById("editAddress").value = market.address || "";
  document.getElementById("editDescription").value = market.description || "";
  document.getElementById("editHours").value = market.opening_hours || "";
  document.getElementById("editRating").value = market.rating || 0;
  document.getElementById("editError").style.display = "none";
  editOverlay.classList.add("show");
}

document.getElementById("closeEdit").addEventListener("click", () => {
  editOverlay.classList.remove("show");
});

// Event delegation: works no matter when rows get added/re-rendered
document.addEventListener("click", (e) => {
  const btn = e.target.closest(".editBtn");
  if (!btn) return;
  const row = btn.closest(".admin-row");
  const id = row.dataset.id;
  const market = state.markets.find(m => m.id === id);
  if (market) openEdit(market);
});

document.getElementById("editForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = document.getElementById("editId").value;
  const errBox = document.getElementById("editError");
  try {
    await api(`/destinations/${id}`, {
      method: "PUT",
      body: JSON.stringify({
        name: document.getElementById("editName").value,
        neighborhood: document.getElementById("editNeighborhood").value,
        address: document.getElementById("editAddress").value,
        description: document.getElementById("editDescription").value,
        opening_hours: document.getElementById("editHours").value,
        rating: parseFloat(document.getElementById("editRating").value) || 0
      })
    });
    editOverlay.classList.remove("show");
    toast("Changes saved.");
    loadMarkets();
  } catch (err) {
    errBox.textContent = err.message;
    errBox.style.display = "block";
  }
});
