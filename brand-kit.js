(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const paletteSelect=$("logoColors"),canvas=$("brandKitCanvas"),ctx=canvas.getContext("2d");
  const palettes={
    "deep navy and warm gold":["#14243A","#C7A45B","#F5F1E8","#718096","#26384D"],
    "black and white":["#171717","#FFFFFF","#E9E9E9","#777777","#292929"],
    "forest green and cream":["#183D32","#D8C9A5","#F7F3E8","#8BA58E","#294E3D"],
    "terracotta and sand":["#A94F36","#E4C6A1","#F7EFE4","#6E7D67","#D98A67"],
    "violet and soft pink":["#5636A8","#E8AFC5","#F7F0FA","#A79ACB","#35205F"],
    "bright colours chosen to suit the brand":["#265DCE","#F4B942","#F6F4ED","#2E8B75","#E56C55"]
  };
  const palette=()=>palettes[paletteSelect.value]||palettes["deep navy and warm gold"];
  const status=$("brandKitStatus"),download=$("brandKitDownload"),save=$("brandKitSave"),empty=$("brandKitEmpty");
  let ready=false;
  function updateSwatches(){const colors=palette();document.querySelectorAll("[data-swatch]").forEach((node,i)=>node.style.backgroundColor=colors[i]);$("brandPaletteCaption").textContent=paletteSelect.options[paletteSelect.selectedIndex].text+" palette";}
  function draw(){
    const name=$("businessName").value.trim(),tagline=$("tagline").value.trim(),industry=$("industry").selectedOptions[0].text,style=$("logoStyle").selectedOptions[0].text,colors=palette();
    if(!name){status.textContent="Enter your business name in the logo details above first.";status.classList.add("error");$("businessName").focus();return false;}
    const [primary,accent,background,muted,deep]=colors;
    ctx.clearRect(0,0,1600,1000);ctx.fillStyle=background;ctx.fillRect(0,0,1600,1000);
    ctx.fillStyle="#FFFFFF";ctx.beginPath();ctx.roundRect(60,60,1480,880,28);ctx.fill();
    ctx.fillStyle=primary;ctx.fillRect(60,60,1480,18);
    ctx.fillStyle=muted;ctx.font="700 22px Arial";ctx.fillText("PIXEL DREAM  /  BRAND IDENTITY",110,130);
    ctx.fillStyle=primary;ctx.font="700 26px Arial";ctx.fillText("BRAND OVERVIEW",110,205);
    ctx.font="700 76px Arial";ctx.fillText(name.slice(0,30),110,330,1320);
    ctx.fillStyle=deep;ctx.font="italic 32px Georgia";ctx.fillText(tagline.slice(0,65)||"Your brand, your story.",115,390,1280);
    ctx.fillStyle="#E6E4E0";ctx.fillRect(110,455,1380,2);
    ctx.fillStyle=muted;ctx.font="700 20px Arial";ctx.fillText("COLOUR PALETTE",110,520);
    const sw=230,gap=38;colors.forEach((color,i)=>{const x=110+i*(sw+gap);ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,555,sw,112,16);ctx.fill();ctx.fillStyle="#555555";ctx.font="18px Arial";ctx.fillText(color.toUpperCase(),x,700);});
    ctx.fillStyle=muted;ctx.font="700 20px Arial";ctx.fillText("TYPOGRAPHY DIRECTION",110,780);
    ctx.fillStyle=primary;ctx.font="700 42px Arial";ctx.fillText("Aa  "+name.slice(0,26),110,845);
    ctx.fillStyle=deep;ctx.font="24px Georgia";ctx.fillText("A clear, confident voice for every touchpoint.",720,842,680);
    ctx.fillStyle=muted;ctx.font="18px Arial";ctx.fillText("INDUSTRY  "+industry.toUpperCase()+"     STYLE  "+style.toUpperCase(),110,900,1300);
    empty.hidden=true;canvas.hidden=false;ready=true;download.disabled=false;save.disabled=false;status.classList.remove("error");status.textContent="Brand guide created. Download the PNG or save a copy to My Library.";return true;
  }
  paletteSelect.addEventListener("change",()=>{updateSwatches();if(ready)draw();});
  $("brandKitGenerate").addEventListener("click",draw);
  const exportBlob=()=>new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Could not export your brand guide.")),"image/png"));
  download.addEventListener("click",async()=>{if(!ready)return;try{const blob=await exportBlob(),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="pixel-dream-brand-guide.png";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);status.textContent="Your brand guide PNG has been downloaded.";}catch(e){status.textContent=e.message;status.classList.add("error");}});
  save.addEventListener("click",async()=>{if(!ready)return;try{const blob=await exportBlob();await window.pixelDreamStudio?.saveCreation({blob,prompt:"Brand identity guide for "+$("businessName").value.trim(),mode:"logo",size:"1600x1000"});status.textContent="Brand guide saved to My Library on this device.";}catch(e){status.textContent=e.message||"Could not save the brand guide.";status.classList.add("error");}});
  updateSwatches();
})();