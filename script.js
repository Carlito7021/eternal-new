/* PROJECT ETERNAL */
const hero=document.querySelector(".hero");
const images=["fortnite-hero 1.png","fortnite-hero 2.png","fortnite-hero 3.png"];
let current=0,active=0;
if(hero&&images.length){
 const slideshow=document.createElement("div");slideshow.className="background-slideshow";slideshow.setAttribute("aria-hidden","true");
 const layers=[0,1].map(()=>{const el=document.createElement("div");el.className="background-slide";slideshow.appendChild(el);return el});
 hero.prepend(slideshow);
 const loaded=images.map(src=>{const img=new Image();img.src=src;return img});
 const apply=(index,layer)=>{layers[layer].style.backgroundImage=`url("${images[index]}")`;layers[layer].classList.add("is-active")};
 if(loaded[0].complete&&loaded[0].naturalWidth)apply(0,0);else loaded[0].addEventListener("load",()=>apply(0,0),{once:true});
 async function next(){const target=(current+1)%images.length,layer=1-active,img=loaded[target];try{if(!img.complete)await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject});if(!img.naturalWidth)return;apply(target,layer);layers[active].classList.remove("is-active");current=target;active=layer}catch(e){console.warn("Background image unavailable",e)}}
 window.setInterval(next,10000);
}
const panel=document.getElementById("panel"),settings=document.getElementById("settings");
if(panel&&settings)settings.addEventListener("click",()=>{const open=panel.classList.toggle("show");settings.classList.toggle("active",open);settings.setAttribute("aria-expanded",String(open));panel.setAttribute("aria-hidden",String(!open))});
const account=document.getElementById("account");
function loginButton(){if(!account)return;account.replaceChildren();const a=document.createElement("a");a.href="/auth/discord";a.className="discord-login";const i=document.createElement("i");i.className="fa-brands fa-discord";const s=document.createElement("span");s.textContent="LOGIN WITH DISCORD";a.append(i,s);account.append(a)}
function loggedIn(user){if(!account)return;account.replaceChildren();const profile=document.createElement("a");profile.className="discord-profile";profile.href="https://discord.com/users/"+encodeURIComponent(user.id);profile.target="_blank";profile.rel="noopener noreferrer";const avatar=document.createElement("img");avatar.className="account-avatar";avatar.alt="Discord avatar";avatar.src=user.avatar?`https://cdn.discordapp.com/avatars/${encodeURIComponent(user.id)}/${encodeURIComponent(user.avatar)}.${user.avatar.startsWith("a_")?"gif":"png"}?size=64`:`https://cdn.discordapp.com/embed/avatars/${Number(user.id)%6}.png`;const name=document.createElement("span");name.className="account-name";name.textContent=user.global_name||user.username||"Discord User";profile.append(avatar,name);const logout=document.createElement("button");logout.className="discord-logout";logout.type="button";logout.textContent="LOGOUT";logout.addEventListener("click",logoutDiscord);account.append(profile,logout)}
async function logoutDiscord(){try{const r=await fetch("/auth/logout",{method:"POST",credentials:"same-origin"});if(!r.ok)throw Error("Logout failed");loginButton()}catch(e){console.error(e)}}
async function loadAccount(){if(!account)return;try{const r=await fetch("/api/me",{credentials:"same-origin",cache:"no-store"});if(!r.ok)throw Error("Session check failed");const data=await r.json();data.user?loggedIn(data.user):loginButton()}catch(e){console.warn("Discord session unavailable:",e);loginButton()}}
loadAccount();
document.querySelectorAll(".setting-link.unavailable").forEach(a=>a.addEventListener("click",e=>e.preventDefault()));
const launch=document.getElementById("launch");
if(launch){const allowed=matchMedia("(hover:hover) and (pointer:fine)");if(allowed.matches){launch.addEventListener("pointermove",e=>{const r=launch.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;launch.style.setProperty("--move-x",`${(x-r.width/2)*.018}px`);launch.style.setProperty("--move-y",`${(y-r.height/2)*.018}px`)});launch.addEventListener("pointerleave",()=>{launch.style.setProperty("--move-x","0px");launch.style.setProperty("--move-y","0px")})}}
const video=document.querySelector(".game-video"),placeholder=document.querySelector(".video-placeholder");
if(video&&placeholder){video.addEventListener("loadedmetadata",()=>placeholder.remove());video.addEventListener("error",()=>{placeholder.style.display="flex"})}
