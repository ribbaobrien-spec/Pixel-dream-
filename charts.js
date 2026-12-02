(() => {
  const KEY = "pixel-dream-creation-history";
  const read = () => { try { const value = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(value) ? value : []; } catch { return []; } };
  const render = () => {
    const history = read();
    const now = new Date();
    const days = Array.from({length:7},(_,i)=>{const d=new Date(now);d.setHours(0,0,0,0);d.setDate(d.getDate()-(6-i));return d;});
    const counts = days.map(day => history.filter(item => {const d=new Date(item.createdAt);return !Number.isNaN(d.getTime())&&d.toDateString()===day.toDateString();}).length);
    const week = counts.reduce((a,b)=>a+b,0);
    const total = history.length;
    const modes = {wallpaper:0,logo:0,ad:0};
    history.forEach(item => {if (Object.prototype.hasOwnProperty.call(modes,item.mode)) modes[item.mode]++;});
    const favourite = Object.entries(modes).sort((a,b)=>b[1]-a[1])[0];
    document.getElementById("chartTotal").textContent=String(total);
    document.getElementById("chartWeek").textContent=String(week);
    document.getElementById("chartFavourite").textContent=total&&favourite[1] ? ({wallpaper:"Wallpaper",logo:"Logo",ad:"Marketing"})[favourite[0]] : "—";
    const max=Math.max(1,...counts);
    document.getElementById("creationChart").innerHTML=days.map((day,i)=>'<div class="chart-day"><span class="chart-day-value">'+counts[i]+'</span><div class="chart-bar-track"><div class="chart-bar" style="height:'+Math.max(counts[i]?5:2,counts[i]/max*100)+'%"></div></div><span class="chart-day-label">'+new Intl.DateTimeFormat([],{weekday:"short"}).format(day)+'</span></div>').join("");
    const labels={wallpaper:"Wallpapers",logo:"Business logos",ad:"Marketing"};
    document.getElementById("creationTypes").innerHTML=Object.entries(modes).map(([key,value])=>'<div class="type-row"><span>'+labels[key]+'</span><div class="type-track"><div class="type-fill" style="width:'+(total?value/total*100:0)+'%"></div></div><strong>'+value+'</strong></div>').join("");
  };
  window.pixelDreamRenderCharts=render;
  window.addEventListener("pixel-dream-activity-updated",render);
  render();
})();