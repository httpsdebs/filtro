(() => {
  const effects=[
    {name:"Desfoque",fn:"blur",min:0,max:24,value:4,unit:"px"},
    {name:"Contraste",fn:"contrast",min:0,max:260,value:150,unit:"%"},
    {name:"Escala de cinza",fn:"grayscale",min:0,max:100,value:70,unit:"%"},
    {name:"Rotação de matiz",fn:"hue-rotate",min:0,max:360,value:90,unit:"deg"},
    {name:"Inversão",fn:"invert",min:0,max:100,value:65,unit:"%"},
    {name:"Sombra",fn:"drop-shadow",min:0,max:24,value:10,unit:"px",format:x=>`drop-shadow(${Math.round(x/2)}px ${x}px ${Math.round(x*.8)}px #141020cc)`},
    {name:"Brilho",fn:"brightness",min:0,max:240,value:125,unit:"%"}
  ];
  const section=document.querySelector("#stack-controls");
  const after=document.querySelector("#after-image");
  const before=document.querySelector("#before-image");
  const range=document.querySelector("#compare-range");
  const plate=document.querySelector("#compare");
  const code=document.querySelector("#filter-code");
  const status=document.querySelector("#copy-status");
  const sourceStatus=document.querySelector("#image-status");
  const upload=document.querySelector("#upload");
  const original=before.getAttribute("src");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const debris=document.createElement("canvas");
  debris.setAttribute("aria-hidden","true");
  plate.insertBefore(debris,after.nextSibling);
  const brush=debris.getContext("2d");
  let raf=0;
  function finish(){
    cancelAnimationFrame(raf);
    raf=0;
    plate.classList.remove("scattering");
  }
  function scatter(previous){
    finish();
    if(reduced.matches || !brush || !after.naturalWidth || !after.complete) return;
    // Rasterize once. The two halves share the comparator's object-fit geometry.
    const w=debris.width=Math.min(960,plate.clientWidth);
    const h=debris.height=Math.round(w*plate.clientHeight/plate.clientWidth);
    if(!w || !h) return;
    const source=document.createElement("canvas");
    source.width=w;
    source.height=h;
    const scale=Math.min(w/after.naturalWidth,h/after.naturalHeight);
    const iw=after.naturalWidth*scale, ih=after.naturalHeight*scale;
    source.getContext("2d").drawImage(after,(w-iw)/2,(h-ih)/2,iw,ih);
    const step=Math.ceil(Math.sqrt(w*h/1150));
    const tiles=[];
    for(let y=0;y<h;y+=step){
      for(let x=0;x<w;x+=step){
        tiles.push({x,y,vx:(Math.random()-.5)*w*.62,vy:-(.12+Math.random()*.53)*h});
      }
    }
    plate.classList.add("scattering");
    debris.style.filter=previous;
    const start=performance.now();
    function draw(now){
      const t=Math.max(0,(now-start)/820);
      if(t>=1) return finish();
      const travel=Math.sin(Math.PI*t);
      const size=step*(1-.64*travel)+.4;
      if(t>=.5 && debris.style.filter!==after.style.filter) debris.style.filter=after.style.filter;
      brush.clearRect(0,0,w,h);
      for(const p of tiles){
        brush.drawImage(source,p.x,p.y,step,step,p.x+p.vx*travel,
          p.y+p.vy*travel+h*.32*travel*travel,size,size);
      }
      raf=requestAnimationFrame(draw);
    }
    draw(start);
  }
  reduced.addEventListener("change",finish);
  window.addEventListener("resize",finish);
  document.addEventListener("visibilitychange",finish);
  document.querySelector("#scatter").addEventListener("click",()=>scatter(after.style.filter));
  let objectUrl;
  let request=0;
  const controls=effects.map(e=>{
    const row=document.createElement("div");
    row.className="filter-row";
    const toggleLabel=document.createElement("label");
    const toggle=document.createElement("input");
    toggle.type="checkbox";
    toggleLabel.append(toggle,e.name);
    const amount=document.createElement("input");
    amount.type="range";
    amount.min=e.min;
    amount.max=e.max;
    amount.value=e.value;
    amount.setAttribute("aria-label","Intensidade de "+e.name);
    const value=document.createElement("output");
    amount.addEventListener("input",render);
    toggle.addEventListener("change",render);
    row.append(toggleLabel,amount,value);
    section.append(row);
    return {...e,toggle,amount,value};
  });
  function render(event){
    const previous=after.style.filter;
    const stack=[];
    for(const e of controls){
      const amount=Number(e.amount.value);
      e.value.value=amount+e.unit;
      e.amount.disabled=!e.toggle.checked;
      if(e.toggle.checked)stack.push(e.format?e.format(amount):e.fn+"("+amount+e.unit+")");
    }
    const result=stack.join(" ")||"none";
    after.style.filter=result;
    if(event?.type==="change") scatter(previous);
    else finish();
    code.value="filter: "+result+";";
    status.textContent="";
  }
  function split(){plate.style.setProperty("--compare",range.value+"%");}
  range.addEventListener("input",split);
  document.querySelector("#reset-filters").addEventListener("click",()=>{
    for(const [i,e] of controls.entries()){e.toggle.checked=false;e.amount.value=effects[i].value;}
    render();
  });
  document.querySelector("#copy-filter").addEventListener("click",async()=>{
    try{
      await navigator.clipboard.writeText(code.value);
      status.textContent="CSS copiado.";
    }catch{
      code.focus();
      code.select();
      status.textContent="CSS selecionado. Use o comando de copiar do dispositivo.";
    }
  });
  function show(url,alt){
    finish();
    before.src=after.src=url;
    before.alt=alt;
    if(objectUrl&&objectUrl!==url)URL.revokeObjectURL(objectUrl);
    objectUrl=url.startsWith("blob:")?url:undefined;
  }
  document.querySelector("#reset-image").addEventListener("click",()=>{
    request++;
    upload.value="";
    show(original,"Estação elétrica ao entardecer, com montanhas e reflexos no mar");
    sourceStatus.textContent="Ilustração do estúdio restaurada.";
  });
  upload.addEventListener("change",async()=>{
    const file=upload.files?.[0];
    const stamp=++request;
    if(!file)return;
    if(!file.type.startsWith("image/")||file.size>18*1024*1024){
      sourceStatus.textContent="Escolha uma imagem de até 18 MB.";
      return;
    }
    const url=URL.createObjectURL(file);
    const image=new Image();
    image.src=url;
    try{
      await image.decode();
      if(stamp!==request){URL.revokeObjectURL(url);return;}
      if(image.naturalWidth*image.naturalHeight>40_000_000)throw Error("Imagem grande demais");
      show(url,"Imagem carregada para comparação");
      sourceStatus.textContent="Imagem aberta neste navegador.";
    }catch{
      URL.revokeObjectURL(url);
      if(stamp===request)sourceStatus.textContent="Não foi possível abrir essa imagem. A anterior foi preservada.";
    }
  });
  window.addEventListener("pagehide",event=>{if(!event.persisted&&objectUrl)URL.revokeObjectURL(objectUrl);});
  render();
  split();
})();
