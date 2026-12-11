import type { EditorialOutputContent, SocialSlide } from "@polyedro/contracts";
import { iconSvg, readImage, slideDiagram, slideVisual } from "./output-visuals";
import { codeLayout, drawCode } from "./social-code";
import { diagramLayout, drawDiagram } from "./social-diagram";

export function scriptText(content: EditorialOutputContent) { return content.scriptText ?? [content.hook, content.body, content.cta].filter(Boolean).join("\n\n"); }
export function readingSeconds(text: string) { return Math.round(text.trim().split(/\s+/).filter(Boolean).length / 2.4); }
export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = name;
  anchor.hidden = true; document.body.appendChild(anchor); anchor.click(); anchor.remove();
  // Keep the URL alive while mobile browsers start the transfer.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
export function wrapText(text: string, measure: (s: string) => number, width: number): string[] {
  const lines: string[] = []; for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      if (line && measure(`${line} ${word}`) > width) { lines.push(line); line = ""; }
      if (measure(word) > width) { for (const letter of word) { if (line && measure(line + letter) > width) { lines.push(line); line = ""; } line += letter; } }
      else line = line ? `${line} ${word}` : word;
    }
    lines.push(line);
  } return lines;
}
export const socialThemes = [
  {id:"ink" as const,label:"Tinta",background:"#171d19",ink:"#f6f0df",muted:"#bfc6bc",accent:"#e8ba64",panel:"#29332b"},
  {id:"paper" as const,label:"Papel",background:"#f4eedf",ink:"#29291e",muted:"#5e6052",accent:"#c94f32",panel:"#e6ddc8"},
  {id:"blue" as const,label:"Azul",background:"#204ba5",ink:"#fff9e9",muted:"#d3dcf2",accent:"#eae480",panel:"#153779"},
];
export function socialDesign(content:EditorialOutputContent) {
  return {theme:"ink" as const,layout:"editorial" as const,typography:"sans" as const,brand:"",...content.design};
}
export function socialPalette(content:EditorialOutputContent) {
  const design=socialDesign(content);const theme=socialThemes.find(t=>t.id===design.theme)??socialThemes[0]!;
  const hex=(value:string|undefined,fallback:string)=>/^#[0-9a-f]{6}$/i.test(value??'')?value!:fallback;
  const colors=design.localPalette,background=hex(colors?.[2],theme.background),ink=hex(colors?.[0],theme.ink),accent=hex(colors?.[1],hex(design.accent,theme.accent));
  const mix=(a:string,b:string,ratio:number)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*ratio+parseInt(b.slice(i,i+2),16)*(1-ratio)).toString(16).padStart(2,'0')).join('');
  return {...theme,background,ink,accent,muted:colors?mix(ink,background,.65):theme.muted,panel:colors?mix(background,ink,.9):theme.panel};
}
export async function loadSocialFonts(content:EditorialOutputContent) {
  if(!document.fonts)return;
  const face=socialDesign(content).direction==='magazine'||socialDesign(content).typography==='serif'?'Merriweather':'Space Grotesk Variable';
  await Promise.all([document.fonts.load(`700 90px "${face}"`),document.fonts.load('400 36px "Space Grotesk Variable"'),document.fonts.load('400 28px "Share Tech Mono"')]);
}
export type SlideLayout = {
  heading:string[];headingSize:number;headingY:number;body:string[];bodySize:number;bodyY:number;
  example:string[];exampleY:number;exampleHeight:number;diagramY:number;withDiagram:boolean;
  visualY:number;visualHeight:number;code?:ReturnType<typeof codeLayout>;items:Array<{label:string[];detail:string[]}>;
};
export function layoutSlide(content:EditorialOutputContent,index:number,ctx:Pick<CanvasRenderingContext2D,'font'|'measureText'>):SlideLayout {
  const slide=content.slides?.[index];if(!slide)throw new Error("Falta la imagen.");
  const design=socialDesign(content);const face=design.typography==='serif'?'Merriweather':'Space Grotesk Variable';
  const diagram=slideDiagram(content,index);const withDiagram=!!(diagram.svg||diagram.graph?.nodes.length);
  const visual=slideVisual(slide);const measure=(s:string)=>ctx.measureText(s).width;
  const withItems=!withDiagram&&!slide.image&&['steps','comparison'].includes(visual.kind)&&!!visual.items?.length;
  const itemWidth=visual.kind==='comparison'?382:752;
  const items=withItems?visual.items!.slice(0,visual.kind==='comparison'?2:3).map(item=>{
    ctx.font=`700 ${visual.kind==='comparison'?36:30}px "Space Grotesk Variable"`;const label=wrapText(visual.kind==='steps'?item.label.replace(/^\s*\d+[.)]\s*/, ''):item.label,measure,itemWidth);
    ctx.font=`400 ${visual.kind==='comparison'?30:27}px "Space Grotesk Variable"`;const detail=wrapText(item.detail,measure,itemWidth);
    if(label.length>2||detail.length>(visual.kind==='comparison'?5:2))throw new Error("El texto del recurso visual no cabe. Acorta sus etiquetas o detalles.");
    return {label,detail};
  }):[];
  const visualHeight=withDiagram?diagram.svg?400:diagramLayout(diagram.graph!).height:slide.image?400:items.length?visual.kind==='comparison'?420:items.reduce((sum,item)=>sum+Math.max(104,item.label.length*36+item.detail.length*35+26)+18,0):0;
  const source=slide.example&&!withDiagram&&!slide.image&&!withItems?slide.example:'';
  // Earlier drafts used kind=code for natural-language prompts. Keep those readable as prose.
  const legacyPrompt=!slide.code&&/^(Crea|Redacta|Resume|Explica|Valida|Objetivo|Contexto|Tarea|Notas|Regla)(:|\s)/i.test(source);
  const code=source&&!legacyPrompt&&(visual.kind==='code'||slide.code)?codeLayout(source,ctx):undefined;
  ctx.font='400 32px "Share Tech Mono"';
  const example=code?.lines??(source?wrapText(source,measure,820):[]);
  if(!code&&example.length>6)throw new Error("El ejemplo no cabe. Acórtalo o divídelo en otra imagen.");
  const exampleHeight=code?.height??(example.length?Math.max(190,example.length*44+88):0);
  const panelHeight=visualHeight||exampleHeight;
  const bodyBottom=panelHeight?1170-panelHeight-48:1100;
  let headingSize=panelHeight?68:(slide.type==='cover'||index===0)?106:86;
  let heading:string[]=[];let body:string[]=[];let bodySize=panelHeight?32:40;let bodyY=0;const headingY=250;
  for(;headingSize>=48;headingSize-=2){
    ctx.font=`700 ${headingSize}px "${face}"`;heading=wrapText(slide.heading,measure,920);
    bodyY=headingY+(heading.length-1)*headingSize*1.1+headingSize*.3+56;
    for(bodySize=panelHeight?32:40;bodySize>=28;bodySize-=2){ctx.font=`400 ${bodySize}px "Space Grotesk Variable"`;body=wrapText(slide.body,measure,920);
      if(bodyY+body.length*bodySize*1.4<=bodyBottom)break;}
    if(heading.length<=4&&bodySize>=28)break;
  }
  if(headingSize<48){if(body.length>6)throw new Error("El texto no cabe en la imagen. Acórtalo o usa otra imagen del carrusel.");throw new Error("El título y la explicación no dejan espacio para el ejemplo. Acórtalos antes de descargar.");}
  const textBottom=bodyY+body.length*bodySize*1.4;
  const visualY=panelHeight?textBottom+48+(1170-textBottom-48-panelHeight)/2:0;
  return {heading,headingSize,headingY,body,bodySize,bodyY,example,exampleY:visualY,exampleHeight,diagramY:visualY,withDiagram,visualY,visualHeight,items,code};
}

export function drawItems(ctx:CanvasRenderingContext2D,slide:SocialSlide,layout:SlideLayout,palette:ReturnType<typeof socialPalette>){
  const visual=slideVisual(slide);let y=layout.visualY;
  layout.items.forEach((item,i)=>{
    const comparison=visual.kind==='comparison';const x=comparison?80+i*474:80;const width=comparison?446:920;
    const height=comparison?420:Math.max(104,item.label.length*36+item.detail.length*35+26);
    ctx.fillStyle=palette.panel;ctx.fillRect(x,y,width,height);ctx.fillStyle=palette.accent;
    if(comparison)ctx.fillRect(x,y,width,5);else {ctx.font='400 31px "Share Tech Mono"';ctx.fillText(String(i+1).padStart(2,'0'),x+24,y+48);}
    const textX=x+(comparison?28:92);const labelLine=comparison?44:36;ctx.font=`700 ${comparison?36:30}px "Space Grotesk Variable"`;ctx.fillStyle=palette.ink;
    item.label.forEach((line,j)=>ctx.fillText(line,textX,y+(comparison?66:48)+j*labelLine));
    ctx.font=`400 ${comparison?30:27}px "Space Grotesk Variable"`;ctx.fillStyle=palette.muted;
    item.detail.forEach((line,j)=>ctx.fillText(line,textX,y+(comparison?86:52)+item.label.length*labelLine+j*(comparison?40:35)));
    if(!comparison)y+=height+18;
  });
}
async function drawSvg(ctx:CanvasRenderingContext2D,svg:string,x:number,y:number,width:number,height:number){
  const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
  try{const image=await readImage(url);const scale=Math.min(width/image.width,height/image.height);ctx.drawImage(image,x+(width-image.width*scale)/2,y+(height-image.height*scale)/2,image.width*scale,image.height*scale);}
  finally{URL.revokeObjectURL(url);}
}
export async function exportSlide(content:EditorialOutputContent,index:number,_legacyAccent?:string):Promise<Blob>{
  await loadSocialFonts(content);
  const slide=content.slides?.[index];if(!slide)throw new Error("Falta la imagen.");
  const canvas=document.createElement("canvas");canvas.width=1080;canvas.height=1350;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Este navegador no permite exportar imágenes.");
  const layout=layoutSlide(content,index,ctx);const design=socialDesign(content);const palette=socialPalette(content);const visual=slideVisual(slide);
  const face=design.typography==='serif'?'Merriweather':'Space Grotesk Variable';
  ctx.fillStyle=palette.background;ctx.fillRect(0,0,1080,1350);
  if(design.layout==='frame'){ctx.strokeStyle=palette.accent;ctx.lineWidth=2;ctx.strokeRect(38,38,1004,1274);}
  ctx.fillStyle=palette.accent;ctx.fillRect(80,142,112,5);
  const type=slide.type??(index===0?'cover':'explain');
  const kicker=slide.kicker||({cover:'EL PROBLEMA',explain:'CÓMO FUNCIONA',example:'EN LA PRÁCTICA',closing:'COMPRUEBA EL RESULTADO'}[type]);
  ctx.font='400 25px "Share Tech Mono"';ctx.fillStyle=palette.accent;ctx.fillText(kicker.toUpperCase(),80,103);
  ctx.fillStyle=palette.muted;ctx.fillText(`${String(index+1).padStart(2,'0')} / ${String(content.slides?.length??1).padStart(2,'0')}`,915,103);
  if(slide.logo){if(!/^data:image\/(png|jpeg|webp);base64,/i.test(slide.logo))throw new Error('Usa un logo PNG, JPG o WebP.');const logo=await readImage(slide.logo);const scale=Math.min(72/logo.width,72/logo.height);ctx.drawImage(logo,924+(72-logo.width*scale)/2,108+(72-logo.height*scale)/2,logo.width*scale,logo.height*scale);}
  else await drawSvg(ctx,iconSvg(visual.icon,palette.accent),940,116,56,56);
  ctx.font=`700 ${layout.headingSize}px "${face}"`;ctx.fillStyle=palette.ink;
  layout.heading.forEach((line,i)=>ctx.fillText(line,80,layout.headingY+i*layout.headingSize*1.1));
  ctx.font=`400 ${layout.bodySize}px "Space Grotesk Variable"`;ctx.fillStyle=palette.ink;
  layout.body.forEach((line,i)=>ctx.fillText(line,80,layout.bodyY+i*layout.bodySize*1.4));
  if(layout.code)drawCode(ctx,slide,layout.code,layout.exampleY,palette);
  else if(layout.example.length){ctx.fillStyle=palette.panel;ctx.fillRect(80,layout.exampleY,920,layout.exampleHeight);ctx.fillStyle=palette.accent;
    ctx.fillRect(80,layout.exampleY,5,layout.exampleHeight);ctx.font='400 19px "Share Tech Mono"';ctx.fillText((visual.label||'EJEMPLO').toUpperCase(),120,layout.exampleY+32);
    ctx.font='400 32px "Share Tech Mono"';layout.example.forEach((line,i)=>ctx.fillText(line,120,layout.exampleY+76+i*44));}
  if(layout.withDiagram){const diagram=slideDiagram(content,index);
    if(diagram.svg)await drawSvg(ctx,diagram.svg,80,layout.diagramY,920,400);
    else if(diagram.graph)drawDiagram(ctx,diagram.graph,layout.diagramY,palette);
  }else if(slide.image){
    if(!/^data:image\/(png|jpeg|webp);base64,/i.test(slide.image))throw new Error("El formato de la ilustración no es compatible.");
    const image=await readImage(slide.image);const scale=Math.min(920/image.width,400/image.height);ctx.drawImage(image,80+(920-image.width*scale)/2,layout.visualY+(400-image.height*scale)/2,image.width*scale,image.height*scale);
  }else if(layout.items.length)drawItems(ctx,slide,layout,palette);
  ctx.fillStyle=palette.accent;ctx.fillRect(80,1227,920,2);ctx.font='400 23px "Share Tech Mono"';ctx.fillStyle=palette.muted;
  ctx.fillText(design.brand||'IDEAS PARA PONER EN PRÁCTICA',80,1280);
  const source=content.sources?.[0];if(source){try{ctx.font='400 19px "Share Tech Mono"';const host=new URL(source.url).hostname.replace(/^www\./,'').slice(0,58);ctx.fillText(`FUENTE / ${host}`,80,1307);}catch{}}
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("No se pudo crear el PNG.")),"image/png"));
}
