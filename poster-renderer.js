(function (global) {
  "use strict";
  const W = 1080, H = 1350, SERIF = 'Georgia, "Times New Roman", serif', SANS = 'Arial, Helvetica, sans-serif';
  const THEMES = {
    "jaipur-floral": { bg: "#fff7ef", ink: "#633046", accent: "#d94f82", trim: "#c28d52", motif: "flowers", frame: "arch", palettes: [["#fff7ef","#633046","#d94f82","#c28d52"],["#fffaf2","#704138","#ca654e","#b88a51"],["#fff4e9","#51304a","#bd4779","#d0a66a"]] },
    "royal-heritage": { bg: "#14233c", ink: "#fff0ce", accent: "#e4c27b", trim: "#e4c27b", motif: "royal", frame: "arch", palettes: [["#14233c","#fff0ce","#e4c27b","#e4c27b"],["#1c2945","#fff2d7","#d9b46d","#d9b46d"],["#20203d","#fff1d0","#d5b16c","#d5b16c"]] },
    "modern-minimal": { bg: "#f5f3ef", ink: "#252b31", accent: "#b66b58", trim: "#ded8d0", motif: "minimal", frame: "rounded", palettes: [["#f5f3ef","#252b31","#b66b58","#ded8d0"],["#f2f5f2","#263c35","#668879","#d9e2dc"],["#f7f4ef","#342d3d","#8c739f","#e4dfeb"]] },
    "travel-explorer": { bg: "#f4ead7", ink: "#244d69", accent: "#b96d43", trim: "#c2a274", motif: "travel", frame: "square", palettes: [["#f4ead7","#244d69","#b96d43","#c2a274"],["#f5efe2","#33506a","#ad6848","#d2b98b"],["#eee5d5","#2b5570","#bb7850","#b99c72"]] },
    "festive-confetti": { bg: "#fff0f0", ink: "#86294c", accent: "#e65d91", trim: "#f5c76d", motif: "confetti", frame: "circle", palettes: [["#fff0f0","#86294c","#e65d91","#f5c76d"],["#fff5eb","#814631","#dd6574","#e9b85c"],["#fbf0f7","#87305f","#d9579a","#f0b96d"]] },
    "nature-garden": { bg: "#f0f4e8", ink: "#34563d", accent: "#78916a", trim: "#c3cfaa", motif: "leaves", frame: "rounded", palettes: [["#f0f4e8","#34563d","#78916a","#c3cfaa"],["#f5f4e9","#3e5948","#889d67","#cbd0a6"],["#eef4ec","#315649","#6e9b80","#bed2b9"]] },
    "starlit-celebration": { bg: "#211b45", ink: "#fff0d2", accent: "#f0cd83", trim: "#f0cd83", motif: "stars", frame: "circle", palettes: [["#211b45","#fff0d2","#f0cd83","#7f5b91"],["#1b2345","#fff1d5","#e6c07a","#685d9a"],["#2d1b43","#fff0dc","#f0c887","#915e8b"]] },
    "artistic-watercolour": { bg: "#fffaf4", ink: "#553c59", accent: "#a44e82", trim: "#d7b6ca", motif: "watercolour", frame: "arch", palettes: [["#fffaf4","#553c59","#a44e82","#d7b6ca"],["#fffaf1","#634154","#ba647f","#d5c1ec"],["#fff9f2","#4e4562","#9e6687","#e2c1a7"]] },
    "polaroid-memories": { bg: "#eae0d0", ink: "#494039", accent: "#8f6d52", trim: "#fffdf7", motif: "polaroid", frame: "square", palettes: [["#eae0d0","#494039","#8f6d52","#fffdf7"],["#eee4d6","#4d453d","#9b7559","#fffefa"],["#e7ddcf","#403a36","#a0785d","#ffffff"]] },
    "golden-luxe": { bg: "#141316", ink: "#f7eccd", accent: "#dfbd70", trim: "#dfbd70", motif: "luxe", frame: "arch", palettes: [["#141316","#f7eccd","#dfbd70","#dfbd70"],["#191619","#fff0ce","#d1ab62","#d1ab62"],["#101116","#f9edcf","#e4c783","#e4c783"]] }
  };
  const ALIASES = { jaipur: "jaipur-floral" };

  function hash(text) { let h = 2166136261; for (let i=0;i<text.length;i++) { h ^= text.charCodeAt(i); h = Math.imul(h,16777619); } return h>>>0; }
  function rng(seed) { let s = seed || 1; return function(){ s += 0x6D2B79F5; let t=s; t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; }; }
  function pick(r,a) { return a[Math.floor(r()*a.length)]; }
  function rr(c,x,y,w,h,r) { r=Math.min(r,w/2,h/2); c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
  function fit(c,t,w,size,min,weight,font) { while(size>min){ c.font=weight+" "+size+"px "+font; if(c.measureText(t).width<=w) break; size-=2; } return size; }
  function text(c,t,x,y,w,size,min,weight,font,color,align) { size=fit(c,t,w,size,min,weight,font); c.font=weight+" "+size+"px "+font; c.fillStyle=color; c.textAlign=align||"center"; c.textBaseline="middle"; c.fillText(t,x,y,w); }
  function wrap(c,t,w,font) { c.font=font; const out=[]; let line=""; String(t||"").trim().split(/\s+/).forEach(word=>{ const q=line?line+" "+word:word; if(line&&c.measureText(q).width>w){out.push(line);line=word;}else line=q; }); if(line)out.push(line); return out; }
  function message(c,t,x,y,w,h,color,font,align) { let size=30,lines=[]; while(size>=17){lines=wrap(c,t,w,"400 "+size+"px "+font);if(lines.length*(size+12)<=h)break;size-=1;} c.font="400 "+size+"px "+font;c.fillStyle=color;c.textAlign=align||"center";c.textBaseline="top";const left=align==="left"?x:x; lines.forEach((line,i)=>c.fillText(line,left,y+i*(size+12),w)); }
  function brand(c,color) { c.save();c.fillStyle=color;c.font="700 25px "+SANS;c.textAlign="center";c.textBaseline="middle";c.fillText("FBS WISHES",540,82);c.restore(); }
  function photoPath(c,w,h,shape,r) { c.beginPath(); if(shape==="circle") c.ellipse(0,0,w/2,h/2,0,0,Math.PI*2); else if(shape==="arch"){let a=Math.min(w/2,h*.4);c.moveTo(-w/2,h/2);c.lineTo(-w/2,-h/2+a);c.quadraticCurveTo(-w/2,-h/2,0,-h/2);c.quadraticCurveTo(w/2,-h/2,w/2,-h/2+a);c.lineTo(w/2,h/2);c.closePath();} else rr(c,-w/2,-h/2,w,h,r||28); }
  function drawPhoto(c,img,name,theme,variant) { const minimal=theme.motif==="minimal",w=minimal?440:(theme.frame==="circle"?515+(variant%4)*19:620+(variant%3)*20),h=minimal?640:(theme.frame==="circle"?w:580+(variant%4)*17),x=minimal?340:540+((variant%3)-1)*14,y=minimal?775:515+((variant%4)-1.5)*12,rot=minimal?0:(variant%5-2)*.008; c.save();c.translate(x,y);c.rotate(rot);c.shadowColor="rgba(20,15,20,.24)";c.shadowBlur=24;c.shadowOffsetY=12;photoPath(c,w+28,h+28,theme.frame,34);c.fillStyle=theme.trim;c.fill();c.shadowColor="transparent";photoPath(c,w,h,theme.frame,30);c.save();c.clip();if(img&&img.complete&&img.naturalWidth){let s=Math.max(w/img.naturalWidth,h/img.naturalHeight),dw=img.naturalWidth*s,dh=img.naturalHeight*s;c.drawImage(img,-dw/2,-dh/2,dw,dh);}else{let g=c.createLinearGradient(-w/2,-h/2,w/2,h/2);g.addColorStop(0,"#edc5d2");g.addColorStop(1,"#d8d5ea");c.fillStyle=g;c.fillRect(-w/2,-h/2,w,h);c.fillStyle="#fff";c.font="bold 150px "+SERIF;c.textAlign="center";c.textBaseline="middle";c.fillText((name||"B").charAt(0).toUpperCase(),0,0);}c.restore();photoPath(c,w,h,theme.frame,30);c.lineWidth=theme.motif==="minimal"?4:7;c.strokeStyle=theme.accent;c.stroke();c.restore(); }
  function decor(c,m,r,t) {
    if(m==="minimal"){c.fillStyle=t.trim;c.fillRect(0,0,24,H);c.fillRect(75,150,5,1050);c.strokeStyle=t.accent;c.lineWidth=3;c.beginPath();c.moveTo(100,230);c.lineTo(340,230);c.stroke();}
    if(m==="flowers"){for(let i=0;i<24;i++){let x=35+r()*1010,y=110+r()*1110,rad=5+r()*9;c.fillStyle=i%2?t.accent:t.trim;for(let j=0;j<5;j++){c.beginPath();c.ellipse(x+Math.cos(j*1.256)*rad*1.5,y+Math.sin(j*1.256)*rad*1.5,rad,rad*1.5,j*1.256,0,Math.PI*2);c.fill();}c.fillStyle="#e6b65e";c.beginPath();c.arc(x,y,rad*.65,0,Math.PI*2);c.fill();}}
    if(m==="royal"){c.strokeStyle=t.trim;c.lineWidth=5;c.strokeRect(28,28,1024,1294);c.lineWidth=2;c.strokeRect(48,48,984,1254);for(let i=0;i<10;i++){let x=95+i*98;c.beginPath();c.moveTo(x,112);c.quadraticCurveTo(x+25,65,x+50,112);c.stroke();}}
    if(m==="travel"){c.setLineDash([12,10]);c.strokeStyle=t.trim;c.lineWidth=3;c.strokeRect(42,42,996,1266);c.setLineDash([]);c.strokeStyle=t.accent;c.lineWidth=4;c.beginPath();c.arc(900,260,58,0,Math.PI*2);c.stroke();c.font="bold 16px Arial";c.fillStyle=t.accent;c.textAlign="center";c.fillText("TRAVEL",900,255);c.fillText("POSTCARD",900,278);}
    if(m==="confetti"){for(let i=0;i<95;i++){c.save();c.translate(20+r()*1040,20+r()*1290);c.rotate(r()*3);c.globalAlpha=.55+r()*.35;c.fillStyle=pick(r,[t.accent,t.trim,"#8bb8c8","#a6b88c"]);if(i%3)c.fillRect(-4,-7,8,18);else{c.beginPath();c.arc(0,0,5+r()*5,0,Math.PI*2);c.fill();}c.restore();}c.globalAlpha=1;}
    if(m==="leaves"){for(let i=0;i<42;i++){let x=r()<.5?15+r()*160:905+r()*160,y=r()*H;c.save();c.translate(x,y);c.rotate(r()*6);c.fillStyle=i%2?t.accent:t.trim;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(35,-38,70,0);c.quadraticCurveTo(35,38,0,0);c.fill();c.restore();}}
    if(m==="stars"||m==="luxe"){for(let i=0;i<(m==="stars"?100:38);i++){let x=30+r()*1020,y=20+r()*1300;c.globalAlpha=.35+r()*.6;c.fillStyle=t.trim;c.beginPath();c.arc(x,y,1.5+r()*3.5,0,Math.PI*2);c.fill();}c.globalAlpha=1;if(m==="luxe"){c.strokeStyle=t.trim;c.lineWidth=2;c.beginPath();c.ellipse(540,520,360,440,0,0,Math.PI*2);c.stroke();}}
    if(m==="watercolour"){for(let i=0;i<26;i++){c.globalAlpha=.10+r()*.12;c.fillStyle=pick(r,["#efaec1","#c7b8e8","#f0d29d","#a8d2c8"]);c.beginPath();c.ellipse(r()*W,r()*H,35+r()*90,30+r()*80,r()*3,0,Math.PI*2);c.fill();}c.globalAlpha=1;}
    if(m==="polaroid"){c.fillStyle="rgba(90,66,43,.06)";for(let i=0;i<65;i++){c.beginPath();c.arc(r()*W,r()*H,1+r()*3,0,Math.PI*2);c.fill();}c.save();c.translate(280+r()*520,145);c.rotate((r()-.5)*.25);c.fillStyle="rgba(209,175,125,.65)";c.fillRect(-75,-16,150,32);c.restore();}
  }
  function renderLayout(c,img,theme,name,msg,date,variant,r) {
    const [bg,ink,accent]=theme.palette;c.fillStyle=bg;c.fillRect(0,0,W,H);decor(c,theme.motif,r,theme);brand(c,ink);
    if(theme.motif==="minimal"){
      c.textAlign="left";c.textBaseline="middle";c.fillStyle=ink;c.font="500 68px "+SANS;c.fillText("HAPPY",100,195);c.fillText("BIRTHDAY",100,275);drawPhoto(c,img,name,theme,variant);text(c,name+"!",610,440,410,62,38,"700",SERIF,accent,"left");message(c,msg,610,505,380,300,ink,SANS,"left");c.textAlign="left";c.fillStyle=ink;c.font="700 22px "+SANS;c.fillText(date.toUpperCase(),610,1190);return;
    }
    if(theme.motif==="polaroid"){c.fillStyle="#fffefa";c.shadowColor="rgba(50,40,30,.2)";c.shadowBlur=25;c.fillRect(125,130,830,1080);c.shadowColor="transparent";}
    const headline=theme.motif==="travel"?"THE WORLD IS YOURS":theme.motif==="leaves"?"A DAY TO BLOOM":theme.motif==="stars"?"A WISH UPON A STAR":theme.motif==="watercolour"?"A BEAUTIFUL CELEBRATION":theme.motif==="luxe"?"A CELEBRATION IN STYLE":theme.motif==="royal"?"A ROYAL CELEBRATION":theme.motif==="confetti"?"LET'S CELEBRATE!":theme.motif==="polaroid"?"A DAY TO REMEMBER":"HAPPY BIRTHDAY";
    const headY=theme.motif==="polaroid"?205:165;text(c,headline,540,headY,900,theme.motif==="travel"?38:62,30,theme.motif==="travel"?"700":"italic",SERIF,accent);
    drawPhoto(c,img,name,theme,variant);
    const nameY=theme.motif==="polaroid"?925:885;text(c,(theme.motif==="polaroid"?"Happy Birthday, ":"")+name+"!",540,nameY,880,theme.motif==="polaroid"?54:76,36,"bold italic",SERIF,accent);
    if(theme.motif==="polaroid")text(c,"a little more wonderful every year",540,978,760,25,18,"italic",SERIF,ink);
    message(c,msg,540,theme.motif==="polaroid"?1030:980,780,175,ink,SERIF,"center");text(c,date.toUpperCase(),540,1260,900,24,18,"700",SANS,ink);
    if(theme.motif==="travel"){c.font="bold 18px Arial";c.fillStyle=accent;c.textAlign="center";c.fillText("PASSPORT TO A WONDERFUL YEAR",540,1305);}
  }
  function formatDate(value){const d=new Date(String(value||"")+"T00:00:00");return Number.isNaN(d.getTime())?String(value||""):d.toLocaleDateString(undefined,{day:"numeric",month:"long",year:"numeric"});}
  function loadArtwork(url) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("The Travel Explorer artwork could not be loaded."));
      image.src = url;
    });
  }
  function drawTravelPolaroid(c, img, name, variant, focus) {
    // Layered instant-photo postcard with a subtle tilt, mat, shadow and tape.
    const angle = ((variant % 7) - 3) * 0.006;
    const cardW = 662, cardH = 468;
    c.save();
    c.translate(540, 505);
    c.rotate(angle);
    c.shadowColor = "rgba(73, 49, 25, .30)";
    c.shadowBlur = 30;
    c.shadowOffsetY = 17;
    rr(c, -cardW/2, -cardH/2, cardW, cardH, 13);
    c.fillStyle = "#fffdf8";
    c.fill();
    c.shadowColor = "transparent";
    c.lineWidth = 2;
    c.strokeStyle = "#cbb58e";
    c.stroke();

    const px = -cardW/2 + 21, py = -cardH/2 + 20, pw = cardW - 42, ph = 365;
    c.save();
    rr(c, px, py, pw, ph, 5);
    c.clip();
    if (img && img.complete && img.naturalWidth > 0) {
      const scale = Math.max(pw / img.naturalWidth, ph / img.naturalHeight);
      const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
      const x = px + (pw - dw) * focus;
      const y = py + (ph - dh) * .46;
      c.drawImage(img, x, y, dw, dh);
    } else {
      const g = c.createLinearGradient(px, py, px + pw, py + ph);
      g.addColorStop(0, "#ead3b8"); g.addColorStop(1, "#c8d9d3");
      c.fillStyle = g; c.fillRect(px, py, pw, ph);
      c.fillStyle = "#31566a"; c.font = "bold 130px Georgia";
      c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText((name || "B").charAt(0).toUpperCase(), 0, 0);
    }
    c.restore();

    c.fillStyle = "#6b5943";
    c.font = "italic 20px Georgia";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("a little postcard of happiness", 0, 211);
    c.restore();

    c.save();
    c.translate(540, 505);
    c.rotate(angle);
    function tape(x, y, rot) {
      c.save(); c.translate(x, y); c.rotate(rot);
      c.fillStyle = "rgba(219, 190, 143, .78)";
      c.strokeStyle = "rgba(163, 126, 77, .48)";
      c.lineWidth = 2;
      c.beginPath(); c.moveTo(-61,-18); c.lineTo(58,-14); c.lineTo(52,27); c.lineTo(-58,23); c.closePath();
      c.fill(); c.stroke();
      c.restore();
    }
    tape(-270, -218, -.10);
    tape(270, -218, .10);
    c.restore();
  }
  async function renderTravelExplorer(c, post, photo, theme, name, msg, date, variant, random) {
    const artworkUrl = new URL("assets/travel-explorer-template.svg", document.baseURI).toString();
    const artwork = await loadArtwork(artworkUrl);
    c.drawImage(artwork, 0, 0, W, H);

    brand(c, "#31566a");
    text(c, "HAPPY BIRTHDAY", 540, 164, 770, 55, 34, "bold italic", SERIF, "#31566a");

    const focus = 0.40 + random() * 0.20;
    drawTravelPolaroid(c, photo, name, variant, focus);

    c.save();
    c.fillStyle = "#a75f3c";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "700 15px " + SANS;
    c.fillText("TRAVEL", 934, 345);
    c.fillText("POSTCARD", 934, 366);
    c.restore();

    c.save();
    c.shadowColor = "rgba(113, 79, 43, .12)";
    c.shadowBlur = 15;
    rr(c, 202, 778, 676, 86, 18);
    c.fillStyle = "rgba(255, 251, 241, .88)";
    c.fill();
    c.restore();
    text(c, name + "!", 540, 822, 800, 70, 39, "bold italic", SERIF, "#a75f3c");

    message(c, msg, 540, 902, 800, 126, "#31566a", SERIF, "center");
    text(c, date.toUpperCase(), 540, 1060, 820, 25, 18, "700", SANS, "#31566a");
    text(c, "PASSPORT TO A WONDERFUL YEAR", 540, 1280, 650, 21, 15, "700", SANS, "#9c633f");

    const labels = ["FIELD NOTES", "TRAVEL DIARY", "POSTCARD EDITION", "ADVENTURE LOG"];
    c.save();
    c.translate(920, 765);
    c.rotate((variant % 5 - 2) * .035);
    c.strokeStyle = "rgba(166, 99, 61, .78)";
    c.lineWidth = 3;
    c.setLineDash([5, 4]);
    rr(c, -73, -28, 146, 56, 8);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = "#9e6546";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "700 13px " + SANS;
    c.fillText(labels[variant % labels.length], 0, 1);
    c.restore();
  }
  async function render(post,photo){
    const canvas=document.createElement("canvas");canvas.width=W;canvas.height=H;const c=canvas.getContext("2d");if(!c)throw new Error("Your browser cannot create a birthday image.");
    const name=String(post.name||"Birthday Star"),msg=String(post.message||"Wishing you a lot of health, success and happiness"),raw=String(post.poster_style||"jaipur-floral").toLowerCase(),style=ALIASES[raw]||raw,base=THEMES[style]||THEMES["jaipur-floral"];
    const theme=Object.assign({},base,{palette:base.palettes[0]});const source=String(post.design_id||post.record_id||[name,post.date_of_birth||post.date||"",style].join("|")),random=rng(hash(source+"|"+style+"|FBS-POSTER-V3"));
    theme.palette=pick(random,theme.palettes);const variant=Math.floor(random()*1000000);const dateLabel=formatDate(post.date||post.date_of_birth||"");if(theme.motif==="travel"){await renderTravelExplorer(c,post,photo,theme,name,msg,dateLabel,variant,random);}else{renderLayout(c,photo,theme,name,msg,dateLabel,variant,random);}return canvas;
  }
  global.BirthdayPosterRenderer=Object.freeze({render,styles:Object.keys(THEMES)});
})(window);