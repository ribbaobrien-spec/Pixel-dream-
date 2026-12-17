(() => {
  "use strict";
  const canvas=document.getElementById("pixelArtCanvas");
  if(!canvas) return;
  const ctx=canvas.getContext("2d");
  const color=document.getElementById("pixelArtColor");
  const size=document.getElementById("pixelArtSize");
  const eraser=document.getElementById("pixelArtEraser");
  const status=document.getElementById("pixelArtStatus");
  let grid=Number(size.value),cells=[],drawing=false;
  const blank=()=>Array.from({length:grid},()=>Array(grid).fill(""));
  function render(){
    const step=canvas.width/grid;ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
    for(let y=0;y<grid;y++)for(let x=0;x<grid;x++){if(cells[y][x]){ctx.fillStyle=cells[y][x];ctx.fillRect(x*step,y*step,step,step);}}
    ctx.strokeStyle="rgba(90,80,120,.18)";ctx.lineWidth=1;
    for(let n=0;n<=grid;n++){const p=n*step+.5;ctx.beginPath();ctx.moveTo(p,0);ctx.lineTo(p,canvas.height);ctx.stroke();ctx.beginPath();ctx.moveTo(0,p);ctx.lineTo(canvas.width,p);ctx.stroke();}
  }
  function paint(event){
    const rect=canvas.getBoundingClientRect(),x=Math.floor((event.clientX-rect.left)/rect.width*grid),y=Math.floor((event.clientY-rect.top)/rect.height*grid);
    if(x<0||y<0||x>=grid||y>=grid)return;
    cells[y][x]=eraser.checked?"":color.value;render();
  }
  canvas.addEventListener("pointerdown",e=>{drawing=true;canvas.setPointerCapture(e.pointerId);paint(e);});
  canvas.addEventListener("pointermove",e=>{if(drawing)paint(e);});
  canvas.addEventListener("pointerup",()=>drawing=false);canvas.addEventListener("pointercancel",()=>drawing=false);
  size.addEventListener("change",()=>{grid=Number(size.value);cells=blank();render();status.textContent="Fresh canvas ready. Try a new design!";});
  document.querySelectorAll("[data-pixel-color]").forEach(b=>b.addEventListener("click",()=>{color.value=b.dataset.pixelColor;eraser.checked=false;}));
  document.getElementById("pixelArtClear").addEventListener("click",()=>{cells=blank();render();status.textContent="Canvas cleared. Your next masterpiece awaits!";});
  document.getElementById("pixelArtSurprise").addEventListener("click",()=>{
    cells=blank();const palette=["#a855f7","#22d3ee","#facc15","#ec4899","#22c55e","#ffffff"];
    for(let y=0;y<grid;y++)for(let x=0;x<grid;x++){if(Math.random()>.76)cells[y][x]=palette[Math.floor(Math.random()*palette.length)];}
    render();status.textContent="Surprise pattern created! Keep it, or add your own details.";
  });
  function exportBlob(){return new Promise(resolve=>canvas.toBlob(resolve,"image/png"));}
  document.getElementById("pixelArtDownload").addEventListener("click",async()=>{
    const blob=await exportBlob();if(!blob){status.textContent="Could not export this drawing.";return;}
    const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="pixel-dream-art.png";a.click();URL.revokeObjectURL(url);status.textContent="PNG downloaded. Nice work!";
  });
  document.getElementById("pixelArtSave").addEventListener("click",async()=>{
    const blob=await exportBlob();if(!blob){status.textContent="Could not save this drawing.";return;}
    if(!window.pixelDreamStudio?.saveCreation){status.textContent="Your library is not ready yet. Please try again.";return;}
    const saved=await window.pixelDreamStudio.saveCreation({blob,prompt:"Pixel Art Playground drawing",mode:"pixel-art",size:grid+"x"+grid});
    status.textContent=saved?"Saved to My Library on this device. Keep creating!":"The drawing could not be saved. Check your library storage and try again.";
  });
  document.getElementById("openPixelArtStudio")?.addEventListener("click",()=>{
    const panel=document.getElementById("pixelArtStudio");panel.hidden=false;panel.scrollIntoView({behavior:"smooth",block:"start"});
  });
  cells=blank();render();
})();