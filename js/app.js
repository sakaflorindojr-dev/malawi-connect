let listings = [];
let currentFilter = "All";
let currentQuery = "";
let currentLocation = "All Malawi";
let currentUser = null;
const grid = document.getElementById("serviceGrid");
const emptyState = document.getElementById("emptyState");
const toast = document.getElementById("toast");
let toastTimer;

function escapeHTML(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function showToast(message){toast.textContent=message;toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove("show"),3000)}
function renderListings(){
 const q=currentQuery.toLowerCase().trim();
 const visible=listings.filter(item=>{
  if(item.status=== "pending") return false;
  const haystack=[item.name,item.category,item.location,item.description,item.person].join(" ").toLowerCase();
  return (currentFilter==="All"||item.category===currentFilter)&&(!q||haystack.includes(q))&&(currentLocation=== "All Malawi"||item.location===currentLocation);
 });
 grid.innerHTML=visible.map(item=>`
  <article class="service-card">
   <div class="service-image"><img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name)}" loading="lazy">
    ${item.verified?'<span class="verified">✓ VERIFIED PROFILE</span>':'<span class="verified">LOCAL LISTING</span>'}
    <button class="save-btn" data-save="${item.id}" aria-label="Save ${escapeHTML(item.name)}">♡</button>
   </div>
   <div class="service-body">
    <div class="service-meta"><span class="service-category">${escapeHTML(item.category)}</span><span>⌖ ${escapeHTML(item.location)}</span></div>
    <h3>${escapeHTML(item.name)}</h3><p>${escapeHTML(item.description)}</p>
    <div class="service-foot"><div class="provider"><img src="${escapeHTML(item.avatar)}" alt=""><span>${escapeHTML(item.person)}</span></div><span class="rating">★ ${escapeHTML(item.rating)} <span class="rating-count">(${escapeHTML(item.reviews)})</span></span></div>
    <div class="service-actions"><button data-details="${item.id}">View details</button><button data-contact="${item.id}">Contact provider ↗</button></div>
   </div>
  </article>`).join("");
 emptyState.classList.toggle("hidden",visible.length>0);
 grid.classList.toggle("hidden",visible.length===0);
}
async function loadListings(){
 try{
  const result=await MalawiConnectApi.request("/api/listings");
  listings=result.listings;
  renderListings();
 }catch(error){
  showToast(error.message||"Unable to load listings from the server.");
 }
}
function setFilter(filter){currentFilter=filter;document.querySelectorAll(".filter-chip").forEach(btn=>btn.classList.toggle("active",btn.dataset.filter===filter));renderListings()}
document.getElementById("filters").addEventListener("click",e=>{const btn=e.target.closest("[data-filter]");if(btn)setFilter(btn.dataset.filter)});
document.querySelectorAll("[data-category]").forEach(btn=>btn.addEventListener("click",()=>{setFilter(btn.dataset.category);document.getElementById("featured").scrollIntoView({behavior:"smooth"})}));
document.getElementById("searchForm").addEventListener("submit",e=>{e.preventDefault();currentQuery=document.getElementById("searchInput").value;currentLocation=document.getElementById("locationSelect").value;setFilter("All");document.getElementById("featured").scrollIntoView({behavior:"smooth"});showToast("Showing matching local listings")});
document.querySelectorAll("[data-quick]").forEach(btn=>btn.addEventListener("click",()=>{document.getElementById("searchInput").value=btn.dataset.quick;currentQuery=btn.dataset.quick;currentLocation=document.getElementById("locationSelect").value;setFilter("All");document.getElementById("featured").scrollIntoView({behavior:"smooth"})}));
document.getElementById("resetSearch").addEventListener("click",()=>{currentQuery="";currentLocation="All Malawi";document.getElementById("searchInput").value="";document.getElementById("locationSelect").value="All Malawi";setFilter("All")});

const backdrop=document.getElementById("modalBackdrop");
function openModal(){backdrop.classList.remove("hidden");document.body.style.overflow="hidden";setTimeout(()=>backdrop.querySelector("input").focus(),80)}
function closeModal(){backdrop.classList.add("hidden");document.body.style.overflow=""}
["listBusinessBtn","joinBtn"].forEach(id=>document.getElementById(id).addEventListener("click",openModal));
const signInBackdrop=document.getElementById("signInBackdrop");
let authMode="signin";
const authPassword=document.getElementById("authPassword");
const signUpConfirm=document.getElementById("signUpConfirm");
function setAuthMode(mode){
 authMode=mode;
 const signingUp=mode==="signup";
 document.getElementById("signInTitle").textContent=signingUp?"Create your account":"Sign in";
 document.getElementById("signInDescription").textContent=signingUp?"Join Malawi Connect to connect with local businesses and professionals.":"Log in to your Malawi Connect account.";
 document.getElementById("signUpNameField").classList.toggle("hidden",!signingUp);
 document.getElementById("signUpName").required=signingUp;
 document.getElementById("signUpConfirmField").classList.toggle("hidden",!signingUp);
 signUpConfirm.required=signingUp;
 authPassword.autocomplete=signingUp?"new-password":"current-password";
 document.getElementById("authSubmit").innerHTML=signingUp?"Create account <span>→</span>":"Log in <span>→</span>";
 document.getElementById("authFormNote").textContent=signingUp?"Your account is protected with a hashed password.":"Use the email address and password for your account.";
 document.getElementById("authSwitchPrompt").textContent=signingUp?"Already have an account?":"Don't have an account?";
 document.getElementById("authModeToggle").textContent=signingUp?"Log in":"Sign up";
 authPassword.minLength=signingUp?12:1;
 authPassword.maxLength=72;
 signUpConfirm.setCustomValidity("");
}
function openSignIn(){signInBackdrop.classList.remove("hidden");document.body.style.overflow="hidden";setTimeout(()=>signInBackdrop.querySelector(authMode==="signup"?"#signUpName":"[name=email]").focus(),80)}
function closeSignIn(){signInBackdrop.classList.add("hidden");document.body.style.overflow=""}
const signInButton=document.getElementById("signInBtn");
function updateAuthButton(){
 signInButton.textContent=currentUser?"Sign out":"Sign in";
 signInButton.setAttribute("aria-label",currentUser?`Sign out ${currentUser.name}`:"Sign in");
}
signInButton.addEventListener("click",async()=>{
 if(!currentUser){openSignIn();return}
 try{
  await MalawiConnectApi.request("/api/auth/logout",{method:"POST"});
  currentUser=null;
  updateAuthButton();
  showToast("You have signed out.");
 }catch(error){showToast(error.message)}
});
document.getElementById("signInClose").addEventListener("click",closeSignIn);
signInBackdrop.addEventListener("click",e=>{if(e.target===signInBackdrop)closeSignIn()});
document.getElementById("authModeToggle").addEventListener("click",()=>{
 setAuthMode(authMode==="signin"?"signup":"signin");
 signInBackdrop.querySelector(authMode==="signup"?"#signUpName":"[name=email]").focus();
});
function validatePasswordConfirmation(){
 signUpConfirm.setCustomValidity(signUpConfirm.value&&signUpConfirm.value!==authPassword.value?"Passwords do not match.":"");
}
authPassword.addEventListener("input",validatePasswordConfirmation);
signUpConfirm.addEventListener("input",validatePasswordConfirmation);
document.getElementById("signInForm").addEventListener("submit",async e=>{
 e.preventDefault();
 const signingUp=authMode==="signup";
 const data=Object.fromEntries(new FormData(e.currentTarget).entries());
 const url=signingUp?"/api/auth/register":"/api/auth/login";
 try{
  const result=await MalawiConnectApi.request(url,{method:"POST",body:JSON.stringify({name:data.name,email:data.email,password:data.password})});
  currentUser=result.user;
  updateAuthButton();
  closeSignIn();
  e.currentTarget.reset();
  setAuthMode("signin");
  if(currentUser.role==="admin"){window.location.href="/admin";return}
  showToast(signingUp?"Your account has been created.":"Welcome back.");
 }catch(error){showToast(error.message)}
});
document.getElementById("modalClose").addEventListener("click",closeModal);
backdrop.addEventListener("click",e=>{if(e.target===backdrop)closeModal()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeModal();closeSignIn()}});
document.getElementById("businessForm").addEventListener("submit",async e=>{
 e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget).entries());
 try{
  await MalawiConnectApi.request("/api/listings",{method:"POST",body:JSON.stringify(data)});
  e.currentTarget.reset();closeModal();currentQuery="";currentLocation="All Malawi";setFilter("All");
  showToast("Your listing has been submitted for review.");
 }catch(error){showToast(error.message)}
});
grid.addEventListener("click",e=>{
 const save=e.target.closest("[data-save]");if(save){const id=Number(save.dataset.save);let saved=[];try{saved=JSON.parse(localStorage.getItem("malawi-connect-favourites")||"[]")}catch(error){showToast("Could not read saved favourites.");return}const next=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];try{localStorage.setItem("malawi-connect-favourites",JSON.stringify(next))}catch(error){showToast("Browser storage is unavailable.");return}save.classList.toggle("saved",next.includes(id));save.textContent=next.includes(id)?"♥":"♡";showToast(next.includes(id)?"Saved to your favourites":"Removed from favourites");return}
 const contact=e.target.closest("[data-contact]");if(contact){const item=listings.find(x=>x.id===Number(contact.dataset.contact));if(item){const phone=(item.phone||"").replace(/[^\d+]/g,"");if(phone)window.open("https://wa.me/"+phone.replace("+",""),"_blank","noopener");else showToast("Contact details are not available yet.")}return}
 const details=e.target.closest("[data-details]");if(details){const item=listings.find(x=>x.id===Number(details.dataset.details));if(item)showToast(`${item.name} · ${item.location} · ${item.price}`)}
});
grid.addEventListener("error",e=>{
 if(e.target instanceof HTMLImageElement && !e.target.dataset.imageFallback){
  e.target.dataset.imageFallback="true";
  e.target.src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=900&auto=format&fit=crop&q=80";
 }
},true);
document.getElementById("menuToggle").addEventListener("click",()=>document.getElementById("nav").classList.toggle("open"));
document.querySelectorAll(".nav a").forEach(a=>a.addEventListener("click",()=>document.getElementById("nav").classList.remove("open")));
const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("visible");observer.unobserve(entry.target)}}),{threshold:.12});
document.querySelectorAll(".reveal").forEach(el=>observer.observe(el));
const heroArt=document.getElementById("heroArt");
if(heroArt && matchMedia("(pointer:fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches){
 heroArt.addEventListener("pointermove",e=>{const r=heroArt.getBoundingClientRect();const x=(e.clientX-r.left)/r.width-.5;const y=(e.clientY-r.top)/r.height-.5;const card=heroArt.querySelector(".hero-photo-card");card.style.transform=`rotateY(${-12+x*9}deg) rotateX(${4-y*8}deg) rotateZ(${2+x*2}deg)`});
 heroArt.addEventListener("pointerleave",()=>{heroArt.querySelector(".hero-photo-card").style.transform=""});
}
renderListings();
loadListings();
MalawiConnectApi.request("/api/auth/me").then(result=>{
 currentUser=result.user;
 updateAuthButton();
}).catch(error=>showToast(error.message));
if(new URLSearchParams(window.location.search).get("signin")==="1"){
 openSignIn();
 window.history.replaceState(null,"",window.location.pathname);
}
