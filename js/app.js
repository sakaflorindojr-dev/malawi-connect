const starterListings = [
 {id:1,name:"BrightTech Solutions",category:"Technology",location:"Lilongwe",description:"Computer repairs, IT support, networking and practical technology solutions for homes and businesses.",price:"From MK 15,000",rating:"4.9",reviews:28,image:"https://images.unsplash.com/photo-1581092921461-eab62e97a780?w=900&auto=format&fit=crop&q=85",person:"Patrick Banda",avatar:"https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop&crop=faces",verified:true,phone:"+265 991 000 001"},
 {id:2,name:"Frame & Focus Studio",category:"Creative",location:"Blantyre",description:"Photography, visual storytelling and creative content for brands, events and special moments.",price:"From MK 35,000",rating:"4.8",reviews:19,image:"https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=900&auto=format&fit=crop&q=85",person:"Thoko Phiri",avatar:"https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces",verified:true,phone:"+265 991 000 002"},
 {id:3,name:"Moyo Home Care",category:"Home",location:"Lilongwe",description:"Reliable plumbing, home maintenance and repair services with clear communication.",price:"Request a quote",rating:"4.7",reviews:16,image:"https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=900&auto=format&fit=crop&q=85",person:"Chisomo Moyo",avatar:"https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&h=100&fit=crop&crop=faces",verified:false,phone:"+265 991 000 003"},
 {id:4,name:"GrowthPoint Advisory",category:"Business",location:"Mzuzu",description:"Small-business support, digital marketing strategy and practical business planning.",price:"From MK 50,000",rating:"5.0",reviews:12,image:"https://images.unsplash.com/photo-1556761175-b413da4baf72?w=900&auto=format&fit=crop&q=85",person:"Tapiwa Nkhoma",avatar:"https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop&crop=faces",verified:true,phone:"+265 991 000 004"},
 {id:5,name:"PixelCraft Design",category:"Creative",location:"Zomba",description:"Brand identity, logo design, social media graphics and clean digital experiences.",price:"From MK 20,000",rating:"4.9",reviews:31,image:"https://images.unsplash.com/photo-1558655146-d09347e92766?w=900&auto=format&fit=crop&q=85",person:"Lydia Zulu",avatar:"https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces",verified:true,phone:"+265 991 000 005"},
 {id:6,name:"PowerLine Electrical",category:"Home",location:"Salima",description:"Residential and commercial electrical installation, inspection and maintenance.",price:"Request a quote",rating:"4.8",reviews:22,image:"https://images.unsplash.com/photo-1621905251918-48416bd8575a?w=900&auto=format&fit=crop&q=85",person:"Peter Chirwa",avatar:"https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&h=100&fit=crop&crop=faces",verified:false,phone:"+265 991 000 006"}
];
const storageKey = "malawi-connect-demo-listings-v1";
let listings = loadListings();
let currentFilter = "All";
let currentQuery = "";
let currentLocation = "All Malawi";
const grid = document.getElementById("serviceGrid");
const emptyState = document.getElementById("emptyState");
const toast = document.getElementById("toast");
let toastTimer;

function loadListings(){try{const saved=localStorage.getItem(storageKey);if(saved){return JSON.parse(saved).map(item=>item.status?item:{...item,status:"approved"})}const defaults=starterListings.map(item=>({...item,status:"approved"}));localStorage.setItem(storageKey,JSON.stringify(defaults));return defaults}catch(e){return starterListings.map(item=>({...item,status:"approved"}))}}
function saveListings(){try{localStorage.setItem(storageKey,JSON.stringify(listings))}catch(e){showToast("Browser storage is unavailable. Your listing may not persist.")}}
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
   <div class="service-image"><img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name)}" loading="lazy" onerror="this.src='https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=900&auto=format&fit=crop&q=80'">
    ${item.verified?'<span class="verified">✓ VERIFIED PROFILE</span>':'<span class="verified">LOCAL LISTING</span>'}
    <button class="save-btn" data-save="${item.id}" aria-label="Save ${escapeHTML(item.name)}">♡</button>
   </div>
   <div class="service-body">
    <div class="service-meta"><span class="service-category">${escapeHTML(item.category)}</span><span>⌖ ${escapeHTML(item.location)}</span></div>
    <h3>${escapeHTML(item.name)}</h3><p>${escapeHTML(item.description)}</p>
    <div class="service-foot"><div class="provider"><img src="${escapeHTML(item.avatar)}" alt=""><span>${escapeHTML(item.person)}</span></div><span class="rating">★ ${escapeHTML(item.rating)} <span style="color:#98a4b4;font-weight:500">(${escapeHTML(item.reviews)})</span></span></div>
    <div class="service-actions"><button data-details="${item.id}">View details</button><button data-contact="${item.id}">Contact provider ↗</button></div>
   </div>
  </article>`).join("");
 emptyState.classList.toggle("hidden",visible.length>0);
 grid.classList.toggle("hidden",visible.length===0);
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
document.getElementById("signInBtn").addEventListener("click",()=>{window.location.href="admin.html"});
document.getElementById("modalClose").addEventListener("click",closeModal);
backdrop.addEventListener("click",e=>{if(e.target===backdrop)closeModal()});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeModal()});
document.getElementById("businessForm").addEventListener("submit",e=>{
 e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget).entries());
 const item={id:Date.now(),name:data.name,category:data.category,location:data.location,description:data.description,price:"Contact for pricing",rating:"New",reviews:0,image:"https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=900&auto=format&fit=crop&q=85",person:data.name,avatar:"https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop&crop=faces",verified:false,phone:data.phone,status:"pending",submittedAt:new Date().toISOString()};
 listings.unshift(item);saveListings();e.currentTarget.reset();closeModal();currentQuery="";currentLocation="All Malawi";setFilter("All");document.getElementById("featured").scrollIntoView({behavior:"smooth"});showToast("Your demo listing has been added on this device.");
});
grid.addEventListener("click",e=>{
 const save=e.target.closest("[data-save]");if(save){const id=Number(save.dataset.save);const saved=JSON.parse(localStorage.getItem("malawi-connect-favourites")||"[]");const next=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];localStorage.setItem("malawi-connect-favourites",JSON.stringify(next));save.classList.toggle("saved",next.includes(id));save.textContent=next.includes(id)?"♥":"♡";showToast(next.includes(id)?"Saved to your favourites":"Removed from favourites");return}
 const contact=e.target.closest("[data-contact]");if(contact){const item=listings.find(x=>x.id===Number(contact.dataset.contact));if(item){const phone=(item.phone||"").replace(/[^\d+]/g,"");if(phone)window.open("https://wa.me/"+phone.replace("+",""),"_blank","noopener");else showToast("Contact details are not available yet.")}return}
 const details=e.target.closest("[data-details]");if(details){const item=listings.find(x=>x.id===Number(details.dataset.details));if(item)showToast(`${item.name} · ${item.location} · ${item.price}`)}
});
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
