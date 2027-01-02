(() => {
  "use strict";
  const DB_NAME="pixel-dream-library"; const STORE="creations"; const DB_VERSION=1;
  const openDb=()=>new Promise((resolve,reject)=>{
    if(!("indexedDB" in window)){reject(new Error("This browser does not support local image storage."));return;}
    const req=indexedDB.open(DB_NAME,DB_VERSION);
    req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(STORE)){const s=db.createObjectStore(STORE,{keyPath:"id"});s.createIndex("createdAt","createdAt");}};
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||new Error("Could not open your library."));
  });
  const put=async value=>{const db=await openDb();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).put(value);tx.oncomplete=()=>{db.close();resolve(value);};tx.onerror=()=>{db.close();reject(tx.error||new Error("Could not save this creation."));};tx.onabort=()=>{db.close();reject(tx.error||new Error("Save was cancelled."));};});};
  const all=async()=>{const db=await openDb();return new Promise((resolve,reject)=>{const req=db.transaction(STORE,"readonly").objectStore(STORE).getAll();req.onsuccess=()=>{db.close();resolve(req.result||[]);};req.onerror=()=>{db.close();reject(req.error);};});};
  const remove=async id=>{const db=await openDb();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).delete(id);tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>{db.close();reject(tx.error||new Error("Could not delete this creation."));};tx.onabort=()=>{db.close();reject(tx.error||new Error("Delete was cancelled."));};});};
  const gallery=document.getElementById("creationGallery"),count=document.getElementById("savedCount"),status=document.getElementById("creatorStatus");
  const resultStatus=document.getElementById("libraryResultStatus"),search=document.getElementById("librarySearch"),typeFilter=document.getElementById("libraryType"),sortFilter=document.getElementById("librarySort");
  const urls=new Set();let cachedItems=[];
  const escapeHtml=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const typeName=mode=>({wallpaper:"Wallpaper",logo:"Logo",ad:"Advertising","pixel-art":"Pixel Art"}[mode]||"Other");
  function render(){
    for(const u of urls)URL.revokeObjectURL(u);urls.clear();
    const query=search.value.trim().toLowerCase(),kind=typeFilter.value,sort=sortFilter.value;
    let items=cachedItems.filter(item=>{
      const mode=["wallpaper","logo","ad","pixel-art"].includes(item.mode)?item.mode:"other";
      const haystack=(String(item.title||"")+" "+String(item.prompt||"")).toLowerCase();
      return (kind==="all"||mode===kind)&&(!query||haystack.includes(query));
    });
    items.sort((a,b)=>sort==="oldest"?a.createdAt-b.createdAt:sort==="favorites"?(Number(!!b.favorite)-Number(!!a.favorite)||b.createdAt-a.createdAt):b.createdAt-a.createdAt);
    count.textContent=String(cachedItems.length);
    resultStatus.textContent=items.length+" of "+cachedItems.length+" saved creation"+(cachedItems.length===1?"":"s");
    if(!items.length){gallery.innerHTML='<div class="listing-message">'+(cachedItems.length?'No creations match these filters. Try another search or type.':'No saved creations yet. Generate an image and it will be stored here automatically.')+'</div>';return;}
    gallery.innerHTML=items.map(item=>{
      const url=URL.createObjectURL(item.blob);urls.add(url);
      const title=escapeHtml(item.title||"Untitled creation"),id=escapeHtml(item.id);
      return '<article class="creation-card"><img src="'+url+'" alt="'+title+'"><div class="creation-card-body"><div class="creation-card-title">'+title+'</div><div class="creation-card-meta">'+escapeHtml(typeName(item.mode))+' · '+new Date(item.createdAt).toLocaleDateString()+'</div><div class="creation-card-actions"><button type="button" data-download="'+id+'">Download</button><button type="button" data-favorite="'+id+'" aria-pressed="'+String(!!item.favorite)+'">'+(item.favorite?'★ Favourited':'☆ Favourite')+'</button><button type="button" data-rename="'+id+'">Rename</button><button type="button" data-delete="'+id+'">Delete</button></div></div></article>';
    }).join("");
  }
  async function refresh(){try{cachedItems=await all();render();document.getElementById("storageStatus").textContent="On this device";}catch(e){document.getElementById("storageStatus").textContent="Unavailable";resultStatus.textContent="Your private library could not be opened.";gallery.innerHTML='<div class="listing-message">'+escapeHtml(e.message)+'</div>';}}
  window.pixelDreamStudio={async saveCreation({blob,prompt,mode,size}){try{await put({id:(typeof crypto!=="undefined"&&typeof crypto.randomUUID==="function"?crypto.randomUUID():"pd-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,12)),blob,title:String(prompt||"").slice(0,90)||"Untitled creation",prompt,mode,size,createdAt:Date.now(),favorite:false});if(!document.getElementById("studioWorkspace").hidden)await refresh();return true;}catch(e){const box=document.getElementById("status");if(box)box.textContent="Image created, but it could not be saved to your local library: "+e.message;return false;}}};
  document.getElementById("studioWorkspaceTab").addEventListener("click",()=>{document.getElementById("studioWorkspaceTab").setAttribute("aria-selected","true");for(const id of ["createWorkspaceTab","exchangeWorkspaceTab","ideasWorkspaceTab"])document.getElementById(id).setAttribute("aria-selected","false");for(const id of ["createWorkspace","exchangeWorkspace","ideasWorkspace"])document.getElementById(id).hidden=true;document.getElementById("studioWorkspace").hidden=false;refresh();});
  for(const tabId of ["createWorkspaceTab","exchangeWorkspaceTab","ideasWorkspaceTab"]){document.getElementById(tabId).addEventListener("click",()=>{document.getElementById("studioWorkspace").hidden=true;document.getElementById("studioWorkspaceTab").setAttribute("aria-selected","false");});}
  document.getElementById("saveCreator").addEventListener("click",()=>{try{localStorage.setItem("pixel-dream-creator-name",document.getElementById("creatorName").value.trim().slice(0,40));status.textContent="Saved on this device.";status.classList.remove("error");}catch{status.textContent="Could not save this profile in your browser.";status.classList.add("error");}});
  try{document.getElementById("creatorName").value=localStorage.getItem("pixel-dream-creator-name")||"";}catch{}
  document.getElementById("refreshGallery").addEventListener("click",refresh);
  search.addEventListener("input",render);typeFilter.addEventListener("change",render);sortFilter.addEventListener("change",render);
  gallery.addEventListener("click",async event=>{
    const b=event.target.closest("button");if(!b)return;
    try{
      const id=b.dataset.download||b.dataset.delete||b.dataset.rename||b.dataset.favorite;
      const item=cachedItems.find(x=>x.id===id);if(!item)return;
      if(b.dataset.download){const url=URL.createObjectURL(item.blob),a=document.createElement("a");a.href=url;a.download=(String(item.title||"pixel-dream-creation").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"pixel-dream-creation")+".png";document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);}
      else if(b.dataset.favorite){item.favorite=!item.favorite;await put(item);await refresh();}
      else if(b.dataset.rename){const next=window.prompt("Rename this creation:",item.title||"Untitled creation");if(next===null)return;const title=next.trim().slice(0,90);if(!title){status.textContent="Please enter a name for this creation.";status.classList.add("error");return;}item.title=title;await put(item);await refresh();}
      else if(b.dataset.delete&&window.confirm("Delete this saved creation from this device?")){await remove(item.id);await refresh();}
    }catch(e){status.textContent=e.message;status.classList.add("error");}
  });
  refresh();
  window.addEventListener("beforeunload",()=>{for(const u of urls)URL.revokeObjectURL(u);});
})();