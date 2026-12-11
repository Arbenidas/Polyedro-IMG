import type { SimpleDiagram } from '@polyedro/contracts';

type Node = SimpleDiagram['nodes'][number];
export type DiagramBox = {node:Node;x:number;y:number;width:number;height:number;depth:number};
type Point = {x:number;y:number};
export type DiagramLink = {points:Point[];label?:string;labelX:number;labelY:number;labelWidth:number};
type Palette = {background:string;panel:string;ink:string;accent:string;muted:string};

function graphTree(graph:SimpleDiagram) {
  const children=new Map(graph.nodes.map(n=>[n.id,[] as Node[]]));const parents=new Map<string,string>();
  for(const edge of graph.edges){const child=graph.nodes.find(n=>n.id===edge.to);if(!child||!children.has(edge.from)||parents.has(edge.to))return;
    children.get(edge.from)!.push(child);parents.set(edge.to,edge.from);}
  const roots=graph.nodes.filter(n=>!parents.has(n.id));if(roots.length!==1)return;
  const seen=new Set<string>();const visit=(id:string):boolean=>{if(seen.has(id))return false;seen.add(id);return children.get(id)!.every(n=>visit(n.id));};
  if(!visit(roots[0]!.id)||seen.size!==graph.nodes.length)return;
  return {root:roots[0]!,children};
}
export function diagramKind(graph:SimpleDiagram):NonNullable<SimpleDiagram['kind']> {
  if(graph.kind)return graph.kind;
  if(graph.edges.length&&graph.edges.every(e=>/^(contiene|agrupa|incluye|hijo)$/i.test(e.label??''))&&graphTree(graph))return 'containment';
  return 'flow';
}
export function diagramRole(node:Node):NonNullable<Node['role']> {
  return node.role??(/navegador|cliente|frontend/i.test(node.label)?'browser':/servidor|backend|\bapi\b/i.test(node.label)?'server':/base de datos|\bsql\b|database/i.test(node.label)?'database':'generic');
}
function axis(node:Node){return node.axis??(/^Row\b/.test(node.label)?'horizontal':'vertical');}

/** Node order is presentation data only. Relationships determine order and nesting. */
export function diagramLayout(graph:SimpleDiagram):{kind:NonNullable<SimpleDiagram['kind']>;height:number;boxes:DiagramBox[];links:DiagramLink[]} {
  const kind=diagramKind(graph);const nodes=graph.nodes;
  if(nodes.length<2||nodes.length>6)throw new Error('Usa entre 2 y 6 piezas por diagrama. Divide una estructura mayor en otra imagen.');
  if(new Set(nodes.map(n=>n.id)).size!==nodes.length)throw new Error('Cada pieza del diagrama necesita un identificador distinto.');
  const tree=graphTree(graph);
  if(kind==='containment') {
    if(!tree)throw new Error('La composición necesita un padre por pieza y una sola raíz, sin ciclos.');
    const minimum=(node:Node):number=>{const children=tree.children.get(node.id)!;return children.length?82+(axis(node)==='horizontal'?Math.max(...children.map(minimum)):children.reduce((sum,n)=>sum+minimum(n),0)+24*(children.length-1))+28:node.detail?170:106;};
    const height=Math.max(430,minimum(tree.root));if(height>650)throw new Error('La estructura tiene demasiados niveles para una imagen. Divide el diagrama.');
    const boxes:DiagramBox[]=[];
    const place=(node:Node,x:number,y:number,width:number,h:number,depth:number)=>{
      boxes.push({node,x,y,width,height:h,depth});const children=tree.children.get(node.id)!;if(!children.length)return;
      const horizontal=axis(node)==='horizontal';const areaH=h-110;const availableW=width-56;
      if(horizontal){const childWidth=(availableW-24*(children.length-1))/children.length;
        children.forEach((child,i)=>place(child,x+28+i*(childWidth+24),y+82,childWidth,areaH,depth+1));}
      else {const extra=(areaH-children.reduce((sum,n)=>sum+minimum(n),0)-24*(children.length-1))/children.length;let cy=y+82;
        children.forEach(child=>{const childH=minimum(child)+extra;place(child,x+28,cy,availableW,childH,depth+1);cy+=childH+24;});}
    };
    place(tree.root,80,0,920,height,0);return {kind,height,boxes,links:[]};
  }
  // A path reads as a journey. Branched graphs read in dependency levels.
  const roots=nodes.filter(n=>!graph.edges.some(e=>e.to===n.id));const ordered:Node[]=[];
  let current=roots.length===1?roots[0]:undefined;
  while(current&&!ordered.includes(current)){ordered.push(current);const outgoing=graph.edges.filter(e=>e.from===current!.id);current=outgoing.length===1?nodes.find(n=>n.id===outgoing[0]!.to):undefined;}
  const chain=kind==='flow'&&ordered.length===nodes.length&&graph.edges.length===nodes.length-1;
  const boxes:DiagramBox[]=[];let height:number;
  if(chain) {
    const rows=Math.ceil(nodes.length/2);height=rows===1?300:rows===2?560:650;
    const h=rows===3?140:180;const gapY=rows===3?105:180;
    ordered.forEach((node,index)=>{
      const row=Math.floor(index/2);const col=row%2===0?index%2:1-index%2;
      const x=nodes.length===3&&index===2?370:col===0?80:660;
      boxes.push({node,x,y:row*(h+gapY)+20,width:340,height:h,depth:0});
    });
  }else{
    const depth=new Map(nodes.map(n=>[n.id,0]));let pending=[...nodes];const done=new Set<string>();
    while(pending.length){const ready=pending.filter(n=>graph.edges.filter(e=>e.to===n.id).every(e=>done.has(e.from)||!nodes.some(v=>v.id===e.from)));
      if(!ready.length)throw new Error('El diagrama contiene un ciclo. Separa la ida y la vuelta en dos imágenes.');
      ready.forEach(n=>{const parents=graph.edges.filter(e=>e.to===n.id);depth.set(n.id,Math.max(0,...parents.map(e=>(depth.get(e.from)??-1)+1)));done.add(n.id);});pending=pending.filter(n=>!done.has(n.id));}
    const levels=Math.max(...depth.values())+1;if(levels>4)throw new Error('Divide esta jerarquía en menos niveles por imagen.');
    height=levels===1?260:levels===2?460:650;
    const h=levels===4?90:130;const rowGap=(height-levels*h)/(Math.max(1,levels-1));
    for(let level=0;level<levels;level++){const row=nodes.filter(n=>depth.get(n.id)===level);const width=Math.min(380,(920-32*(row.length-1))/row.length);
      row.forEach((node,i)=>boxes.push({node,x:540-(row.length*width+(row.length-1)*32)/2+i*(width+32),y:level*(h+rowGap),width,height:h,depth:level}));}
  }
  const links:DiagramLink[]=[];
  for(const edge of graph.edges){const a=boxes.find(n=>n.node.id===edge.from),b=boxes.find(n=>n.node.id===edge.to);if(!a||!b)continue;
    if(chain&&a.y===b.y){const forward=b.x>a.x;const start={x:forward?a.x+a.width:a.x,y:a.y+a.height/2};const end={x:forward?b.x:b.x+b.width,y:b.y+b.height/2};
      links.push({points:[start,end],label:edge.label,labelX:(start.x+end.x)/2,labelY:start.y-40,labelWidth:220});}
    else if(chain){const start={x:a.x+a.width/2,y:a.y+a.height};const end={x:b.x+b.width/2,y:b.y};const middle=(start.y+end.y)/2;
      links.push({points:[start,{x:start.x,y:middle},{x:end.x,y:middle},end],label:edge.label,labelX:start.x>540?880:200,labelY:middle-30,labelWidth:210});}
    else{const start={x:a.x+a.width/2,y:a.y+a.height};const end={x:b.x+b.width/2,y:b.y};const middle=(start.y+end.y)/2;
      links.push({points:[start,{x:start.x,y:middle},{x:end.x,y:middle},end],label:edge.label,labelX:end.x,labelY:middle-8,labelWidth:Math.min(220,b.width)});}
  }
  return {kind,height,boxes,links};
}

/** Wrap on words, never turn a connector into a column of individual letters. */
export function diagramLines(text:string,ctx:Pick<CanvasRenderingContext2D,'measureText'>,width:number,maxLines:number) {
  const lines:string[]=[];let line='';
  for(const word of text.split(/\s+/).filter(Boolean)) {
    if(ctx.measureText(word).width>width)throw new Error('Una etiqueta del diagrama es demasiado larga. Usa un nombre más corto.');
    if(line&&ctx.measureText(line+' '+word).width>width){lines.push(line);line=word;}else line=line?line+' '+word:word;
  }
  if(line)lines.push(line);if(lines.length>maxLines)throw new Error('La etiqueta del diagrama no cabe. Acórtala o divide la explicación.');return lines;
}
export function drawDiagram(ctx:CanvasRenderingContext2D,graph:SimpleDiagram,y:number,palette:Palette) {
  const layout=diagramLayout(graph);ctx.lineWidth=3;ctx.strokeStyle=palette.accent;
  for(const link of layout.links){ctx.beginPath();link.points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y+y):ctx.moveTo(p.x,p.y+y));ctx.stroke();
    const end=link.points.at(-1)!,before=link.points.at(-2)!;const angle=Math.atan2(end.y-before.y,end.x-before.x);
    ctx.beginPath();ctx.moveTo(end.x-13*Math.cos(angle-.5),end.y+y-13*Math.sin(angle-.5));ctx.lineTo(end.x,end.y+y);ctx.lineTo(end.x-13*Math.cos(angle+.5),end.y+y-13*Math.sin(angle+.5));ctx.stroke();}
  for(const box of layout.boxes){const {node,x,width,height}=box;const top=y+box.y;const parent=layout.kind==='containment'&&graph.edges.some(e=>e.from===node.id);
    ctx.fillStyle=parent?palette.background:palette.panel;ctx.strokeStyle=palette.accent;ctx.lineWidth=parent?3:1.5;
    const role=diagramRole(node);
    if(role==='database'&&!parent){ctx.beginPath();ctx.ellipse(x+width/2,top+20,width/2,20,0,Math.PI,0);ctx.lineTo(x+width,top+height-20);ctx.ellipse(x+width/2,top+height-20,width/2,20,0,0,Math.PI);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.ellipse(x+width/2,top+20,width/2,20,0,0,Math.PI);ctx.stroke();}
    else {ctx.fillRect(x,top,width,height);ctx.strokeRect(x,top,width,height);if(role==='browser'||role==='server'){ctx.fillStyle=palette.accent;ctx.fillRect(x,top,width,7);}}
    const roleLabel=parent?(axis(node)==='horizontal'?'HORIZONTAL':'VERTICAL'):layout.kind==='containment'||height<160?'':({browser:'INTERFAZ',server:'PROCESO',database:'ALMACENAMIENTO',component:'COMPONENTE',generic:''}[role]);
    if(roleLabel){ctx.font='400 18px "Share Tech Mono"';ctx.fillStyle=palette.muted;ctx.fillText(roleLabel,x+24,top+(role==='database'?62:32));}
    let size=parent?30:32;let lines:string[]=[];let details:string[]=[];let titleY=0;let detailY=0;
    for(;size>=24;size-=2){
      ctx.font=`600 ${size}px "Space Grotesk Variable"`;
      try{
        lines=diagramLines(node.label,ctx,width-48,parent?1:2);
        titleY=parent?top+65:roleLabel?top+(role==='database'?100:76):node.detail?top+38:top+height/2-(lines.length-1)*size*.6+size*.3;
        detailY=titleY+lines.length*size*1.18+12;
        if(node.detail&&!parent){ctx.font='400 23px "Share Tech Mono"';details=diagramLines(node.detail,ctx,width-48,2);}
        const bottom=details.length?detailY+(details.length-1)*28:titleY+(lines.length-1)*size*1.18;
        if(!parent&&bottom>top+height-15)throw new Error('El texto de la pieza no cabe. Acórtalo o quita el detalle.');
        break;
      }catch(e){if(size===24)throw e;}
    }
    ctx.font=`600 ${size}px "Space Grotesk Variable"`;ctx.fillStyle=palette.ink;lines.forEach((line,i)=>ctx.fillText(line,x+24,titleY+i*size*1.18));
    ctx.font='400 23px "Share Tech Mono"';ctx.fillStyle=palette.muted;details.forEach((line,i)=>ctx.fillText(line,x+24,detailY+i*28));

  }
  for(const link of layout.links){if(!link.label)continue;ctx.font='400 23px "Share Tech Mono"';const lines=diagramLines(link.label,ctx,link.labelWidth,2);
    ctx.fillStyle=palette.background;ctx.fillRect(link.labelX-link.labelWidth/2,link.labelY+y-25,link.labelWidth,lines.length*28+10);
    ctx.fillStyle=palette.accent;ctx.textAlign='center';lines.forEach((line,i)=>ctx.fillText(line,link.labelX,link.labelY+y+i*28));ctx.textAlign='left';}
}
