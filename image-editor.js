(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const fileInput=$("imageEditorFile"),canvas=$("imageEditorCanvas"),ctx=canvas.getContext("2d");
  const empty=$("imageEditorEmpty"),status=$("imageEditorStatus"),download=$("imageEditorDownload"),save=$("imageEditorSave");
  const controls={brightness:$("imageEditorBrightness"),contrast:$("imageEditorContrast"),saturation:$("imageEditorSaturation"),warmth:$("imageEditorWarmth")};
  const outputs={brightness:$("imageEditorBrightnessValue"),contrast:$("imageEditorContrastValue"),saturation:$("imageEditorSaturationValue"),warmth:$("imageEditorWarmthValue")};
  let image=null,sourceName="pixel-dream-image",rotation=0,sourceUrl=null;
  const setStatus=(message,error=false)=>{status.textContent=message;status.classList.toggle("error",error);};
  function render(){
    if(!image)return;
    const v=Object.fromEntries(Object.entries(controls).map(([k,input])=>[k,Number(input.value)]));
    const w=image.naturalWidth,h=image.naturalHeight,rotated=Math.abs(rotation%180)===90;
    canvas.width=rotated?h:w;canvas.height=rotated?w:h;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.save();ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(rotation*Math.PI/180);
    ctx.filter="brightness("+v.brightness+"%) contrast("+v.contrast+"%) saturate("+v.saturation+"%)";
    ctx.drawImage(image,-w/2,-h/2,w,h);ctx.filter="none";
    if(v.warmth!==0){ctx.globalCompositeOperation="soft-light";ctx.fillStyle=v.warmth>0?"rgba(255,145,55,"+Math.abs(v.warmth)/180+")":"rgba(55,135,255,"+Math.abs(v.warmth)/180+")";ctx.fillRect(-w/2,-h/2,w,h);}
    ctx.restore();empty.hidden=true;canvas.hidden=false;download.disabled=false;save.disabled=false;
    for(const [key,input] of Object.entries(controls))outputs[key].textContent=input.value+(key==="warmth"?"":"%");
  }
  function reset(){for(const [key,input] of Object.entries(controls))input.value=key==="warmth"?"0":"100";rotation=0;if(image)render();}
  fileInput.addEventListener("change",()=>{
    const file=fileInput.files?.[0];if(!file)return;
    if(!/^image\/(jpeg|png|webp|avif)$/.test(file.type)){setStatus("Choose a JPG, PNG, WebP or AVIF image.",true);fileInput.value="";return;}
    if(file.size>15*1024*1024){setStatus("This image is larger than 15 MB. Choose a smaller file.",true);fileInput.value="";return;}
    const nextUrl=URL.createObjectURL(file),nextImage=new Image();
    nextImage.onload=()=>{if(sourceUrl)URL.revokeObjectURL(sourceUrl);sourceUrl=nextUrl;image=nextImage;sourceName=(file.name.replace(/\.[^.]+$/,"")||"pixel-dream-image").slice(0,70);reset();setStatus("Image loaded. Adjust the sliders, rotate, then download or save a copy.");};
    nextImage.onerror=()=>{URL.revokeObjectURL(nextUrl);setStatus("This image could not be opened. Try another file.",true);};
    nextImage.src=nextUrl;
  });
  Object.values(controls).forEach(input=>input.addEventListener("input",render));
  $("imageEditorRotate").addEventListener("click",()=>{if(image){rotation=(rotation+90)%360;render();}});
  $("imageEditorReset").addEventListener("click",()=>{if(image){reset();setStatus("Edits reset to the original image.");}});
  const exportBlob=()=>new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Could not export this image. Try a smaller image.")),"image/png"));
  download.addEventListener("click",async()=>{if(!image)return;try{const blob=await exportBlob(),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=sourceName+"-edited.png";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);setStatus("Edited PNG downloaded. Your original remains unchanged.");}catch(e){setStatus(e.message,true);}});
  save.addEventListener("click",async()=>{if(!image)return;try{const blob=await exportBlob();await window.pixelDreamStudio?.saveCreation({blob,prompt:sourceName+" — edited image",mode:"other",size:canvas.width+"x"+canvas.height});setStatus("Edited copy sent to My Library on this device.");}catch(e){setStatus(e.message||"Could not save this image.",true);}});
  window.addEventListener("beforeunload",()=>{if(sourceUrl)URL.revokeObjectURL(sourceUrl);});
})();