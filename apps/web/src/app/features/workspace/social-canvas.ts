import { Canvas, Circle, Ellipse, FabricImage, Line, Rect, Shadow, StaticCanvas, Textbox, util, type FabricObject } from "fabric/es";
import type { SocialArtDirection, SocialCanvasElement, SocialCanvasScene, SocialSlide } from "@polyedro/contracts";

import { editorialScene } from "./social-layout";
import { remapTextStyles } from "./text-style-remap";
import { snapBox, type Guide } from "./canvas-guides";
import { connectorPoints, routeConnectors } from "./carousel-system";

export type CanvasObject = FabricObject & { polyId?: string; polyRole?: string; polyType?: SocialCanvasElement["type"]; polyAssetPath?: string; polyDataUrl?: string; polyAnchor?: string; polyConnector?: {from:string;to:string} };

/** Flecha de diagrama: una línea con punta, dibujada en el sentido x1→x2. */
class ArrowLine extends Line {
  override _render(ctx:CanvasRenderingContext2D){
    super._render(ctx);
    const {x1,y1,x2,y2}=this.calcLinePoints();const angle=Math.atan2(y2-y1,x2-x1);const size=Math.max(14,(this.strokeWidth??4)*4);
    ctx.save();ctx.translate(x2,y2);ctx.rotate(angle);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-size,size*.55);ctx.lineTo(-size,-size*.55);ctx.closePath();
    ctx.fillStyle=typeof this.stroke==="string"?this.stroke:"#000";ctx.fill();ctx.restore();
  }
}
export type AssetResolver = (path:string)=>Promise<string>;
/** Compone una lámina. Pasa `all` para que use la escala tipográfica del carrusel completo. */
export function createSocialScene(slide:SocialSlide,index:number,total:number,palette:{background:string;ink:string;muted:string;accent:string;panel:string},direction:SocialArtDirection="swiss",all?:SocialSlide[],brand=""):SocialCanvasScene {
  return editorialScene(slide,index,total,palette,direction,all,brand);
}

export async function canvasObject(element:SocialCanvasElement,resolveAsset:AssetResolver):Promise<CanvasObject> {
  const common={left:element.x,top:element.y,opacity:element.opacity??1,originX:"left" as const,originY:"top" as const,angle:element.rotation??0};
  const stroke=element.strokeWidth?{stroke:element.stroke??"transparent",strokeWidth:element.strokeWidth}:{};
  let object:CanvasObject;
  if(element.type==="text"){
    const textbox=new Textbox(element.text??"",{...common,width:element.width,fontSize:element.fontSize??32,fontWeight:element.fontWeight??400,fontStyle:element.fontStyle??"normal",underline:element.underline??false,styles:util.stylesFromArray(element.textStyles??[],element.text??""),fontFamily:element.fontFamily??"Space Grotesk Variable",fill:element.fill??"#fff",lineHeight:element.lineHeight??1.08,breakWords:true,textAlign:element.textAlign??"left",charSpacing:element.charSpacing??0});
    object=textbox as CanvasObject;
  } else if(element.type==="rect"){
    object=new Rect({...common,...stroke,width:element.width,height:element.height,fill:element.fill??"#000",rx:element.radius??0,ry:element.radius??0}) as CanvasObject;
  } else if(element.type==="circle"){
    object=new Circle({...common,...stroke,radius:Math.max(1,element.width/2),fill:element.fill??"#000"}) as CanvasObject;
  } else if(element.type==="ellipse"){
    object=new Ellipse({...common,...stroke,rx:Math.max(1,element.width/2),ry:Math.max(1,element.height/2),fill:element.fill??"#000"}) as CanvasObject;
  } else if(element.type==="line"&&element.connector){
    object=new ArrowLine([element.x,element.y,element.x+element.width,element.y+element.height],{opacity:element.opacity??1,stroke:element.stroke??"#000",strokeWidth:element.strokeWidth??4,strokeLineCap:"round",fill:"transparent"}) as CanvasObject;
  } else if(element.type==="line"){
    object=new Line([0,0,element.width,element.height],{...common,stroke:element.stroke??"#000",strokeWidth:element.strokeWidth??4,strokeLineCap:"round",fill:element.fill??"transparent"}) as CanvasObject;
  } else if(element.type==="svg"){
    if(!element.svg)throw new Error("No se encontró el dibujo de esta capa.");
    const url="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(element.svg);
    object=await FabricImage.fromURL(url,{crossOrigin:"anonymous"},common) as CanvasObject;
    object.set({scaleX:element.width/Math.max(1,object.width),scaleY:element.height/Math.max(1,object.height)});
  } else {
    const src=element.localAssetId?await resolveAsset("local:"+element.localAssetId):element.dataUrl??(element.assetPath?await resolveAsset(element.assetPath):"");
    if(!src)throw new Error("No se encontró el archivo de esta imagen.");
    const source=await FabricImage.fromURL(src,{crossOrigin:"anonymous"},common);
    const frame=document.createElement('canvas');frame.width=512;frame.height=Math.max(1,Math.round(512*element.height/Math.max(1,element.width)));
    const context=frame.getContext('2d');if(!context)throw new Error("No se pudo preparar el encuadre de la imagen.");
    const sourceElement=source.getElement();
    const fit=element.imageFit??"contain";
    const scale=fit==='cover'?Math.max(frame.width/source.width,frame.height/source.height):Math.min(frame.width/source.width,frame.height/source.height);
    const width=source.width*scale,height=source.height*scale;
    context.drawImage(sourceElement,(frame.width-width)/2,(frame.height-height)/2,width,height);
    object=new FabricImage(frame,common) as CanvasObject;
    object.set({scaleX:element.width/Math.max(1,object.width),scaleY:element.height/Math.max(1,object.height),lockScalingFlip:true});
    object.setControlsVisibility({ml:false,mr:false,mt:false,mb:false});
  }
  if(element.shadow)object.set({shadow:new Shadow({color:element.shadow.color,blur:element.shadow.blur,offsetX:element.shadow.offsetX,offsetY:element.shadow.offsetY})});
  object.polyId=element.id;object.polyRole=element.role;object.polyType=element.type;object.polyAssetPath=element.assetPath;object.polyDataUrl=element.dataUrl;object.polyAnchor=element.anchor;object.polyConnector=element.connector;
  applyLayerState(object,element);
  return object;
}

/** Capas de fondo de plantilla: bloqueadas salvo que el usuario las desbloquee. */
export function isLocked(element:SocialCanvasElement):boolean {
  if(element.locked!==undefined)return element.locked;
  if(element.connector)return true;
  return element.role==="folio"||element.role==="template"||element.type==="rect"&&element.width===1080;
}
function applyLayerState(object:CanvasObject,element:SocialCanvasElement){
  const locked=isLocked(element);
  object.set({visible:!element.hidden,selectable:!locked,evented:!locked&&!element.hidden});
}

/** Piezas de la plantilla (no las capas que añadió la persona ni la decoración repetida). */
const templatePiece=(element:SocialCanvasElement)=>!!element.role&&!["custom","layout-decoration","background","template"].includes(element.role);
const near=(a:number|undefined,b:number|undefined)=>Math.abs((a??0)-(b??0))<.5;
/** ¿La persona cambió esta pieza? Posición, tamaño, giro o formato del texto. */
function changedByUser(before:SocialCanvasElement,after:SocialCanvasElement){
  if(!near(before.x,after.x)||!near(before.y,after.y)||!near(before.width,after.width)||!near(before.rotation,after.rotation))return true;
  if(before.type!=="text")return false;
  return !near(before.fontSize,after.fontSize)||before.fontFamily!==after.fontFamily||(before.fill??"")!==(after.fill??"")||(before.textAlign??"left")!==(after.textAlign??"left")||JSON.stringify(before.textStyles??[])!==JSON.stringify(after.textStyles??[]);
}

export function sceneFromObjects(scene:SocialCanvasScene,objects:CanvasObject[]):SocialCanvasScene {
  const previous=new Map(scene.elements.map(item=>[item.id,item]));
  return routeConnectors({...scene,elements:objects.map((object):SocialCanvasElement|undefined=>{
    const base=previous.get(object.polyId??"");if(!base)return undefined;
    if(base.connector)return base;
    const box=object as Textbox;
    const next:SocialCanvasElement={...base,x:object.left,y:object.top,width:object.width*object.scaleX,height:object.height*object.scaleY,
      rotation:object.angle,opacity:object.opacity,
      ...(base.type==="text"?{text:box.text,fontSize:box.fontSize,fontFamily:box.fontFamily,fontWeight:Number.isFinite(Number(box.fontWeight))?Number(box.fontWeight):box.fontWeight==="bold"?700:400,fontStyle:box.fontStyle||"normal",underline:box.underline,fill:typeof box.fill==='string'?box.fill:base.fill,textAlign:box.textAlign as SocialCanvasElement['textAlign'],lineHeight:box.lineHeight,charSpacing:box.charSpacing,textStyles:util.stylesToArray(box.styles,box.text) as SocialCanvasElement["textStyles"]}:{})};
    if(!base.edited&&templatePiece(base)&&changedByUser(base,next))next.edited=true;
    return next;
  }).filter((item):item is SocialCanvasElement=>item!==undefined)});
}

export async function renderSocialScene(scene:SocialCanvasScene,resolveAsset:AssetResolver,multiplier=1):Promise<Blob> {
  const families=new Set<string>(["Space Grotesk Variable","Share Tech Mono"]);
  for(const element of scene.elements)if(element.type==="text"){if(element.fontFamily)families.add(element.fontFamily);for(const run of element.textStyles??[])if(run.style.fontFamily)families.add(run.style.fontFamily);}
  await Promise.all([...families].flatMap(family=>[
    document.fonts.load(`700 90px "${family}"`),
    document.fonts.load(`400 30px "${family}"`),
  ]));
  const canvas=new StaticCanvas(document.createElement("canvas"),{width:scene.width,height:scene.height,backgroundColor:scene.background});
  try{
    for(const element of scene.elements)if(!element.hidden)canvas.add(await canvasObject(element,resolveAsset));
    canvas.renderAll();
    const data=canvas.toDataURL({format:"png",multiplier});
    return await (await fetch(data)).blob();
  }finally{await canvas.dispose();}
}

export async function mountSocialCanvas(element:HTMLCanvasElement,scene:SocialCanvasScene,resolveAsset:AssetResolver,onChange:(scene:SocialCanvasScene)=>void,onSelect:(id:string|null)=>void,onInteraction:()=>void=()=>{}) {
  const families=new Set(scene.elements.filter(e=>e.type==='text').map(e=>e.fontFamily??'Space Grotesk Variable'));
  await Promise.all([...families].flatMap(family=>[document.fonts.load(`400 32px "${family}"`),document.fonts.load(`700 90px "${family}"`)]));
  const canvas=new Canvas(element,{width:scene.width,height:scene.height,backgroundColor:scene.background,preserveObjectStacking:true,selection:false});
  let current=scene;let updating=false;let disposed=false;let syncRevision=0;
  const resize=()=>{const width=(element.closest(".canvas-frame") as HTMLElement|null)?.clientWidth??570;canvas.setDimensions({width,height:width*current.height/current.width});canvas.setZoom(width/current.width);canvas.requestRenderAll();onInteraction();};
  try { for(const layer of scene.elements)canvas.add(await canvasObject(layer,resolveAsset)); }
  catch(error){await canvas.dispose();throw error;}
  resize();const observer=new ResizeObserver(resize);observer.observe(element.closest(".canvas-frame")??element);
  const imageScales=new WeakMap<FabricObject,{x:number;y:number}>();
  const commit=()=>{
    if(updating||disposed)return;
    const active=canvas.getActiveObject();
    if(active instanceof Textbox&&(active.scaleX!==1||active.scaleY!==1)){
      const scale=active.scaleY;active.set({width:active.width*active.scaleX,fontSize:active.fontSize*scale,scaleX:1,scaleY:1});
      for(const line of Object.values(active.styles))for(const style of Object.values(line))if(style.fontSize)style.fontSize*=scale;
      active.initDimensions();active.setCoords();
    }
    current=sceneFromObjects(current,canvas.getObjects() as CanvasObject[]);onChange(current);onInteraction();
  };
  canvas.on("before:transform",event=>{
    const target=event.transform.target as CanvasObject;
    if(target.polyType==='image')imageScales.set(target,{x:target.scaleX??1,y:target.scaleY??1});
  });
  canvas.on("object:scaling",event=>{
    const target=event.target as CanvasObject|undefined;
    if(!target||target.polyType!=='image')return;
    const initial=imageScales.get(target)??{x:target.scaleX??1,y:target.scaleY??1};
    const scaleX=(target.scaleX??1)/initial.x,scaleY=(target.scaleY??1)/initial.y;
    const scale=Math.abs(scaleX-1)>=Math.abs(scaleY-1)?scaleX:scaleY;
    target.set({scaleX:initial.x*scale,scaleY:initial.y*scale});target.setCoords();
  });
  // Guías inteligentes: ajuste a bordes y centros de la lámina y de otras capas.
  let guides:Guide[]=[];
  // Lo que acompaña a una pieza (la etiqueta de un nodo) se mueve con ella y las flechas la siguen.
  const lastPosition=new WeakMap<FabricObject,{left:number;top:number}>();
  canvas.on("mouse:down",event=>{const target=event.target as CanvasObject|undefined;if(target)lastPosition.set(target,{left:target.left??0,top:target.top??0});});
  const follow=(target:CanvasObject)=>{
    const last=lastPosition.get(target)??{left:target.left??0,top:target.top??0};
    const dx=(target.left??0)-last.left,dy=(target.top??0)-last.top;lastPosition.set(target,{left:target.left??0,top:target.top??0});
    const objects=canvas.getObjects() as CanvasObject[];
    if(dx||dy)for(const child of objects)if(child.polyAnchor&&child.polyAnchor===target.polyId){child.set({left:(child.left??0)+dx,top:(child.top??0)+dy});child.setCoords();}
    const boxes=new Map(objects.map(o=>[o.polyId,o]));
    for(const line of objects){
      if(!line.polyConnector||![line.polyConnector.from,line.polyConnector.to].includes(target.polyId??""))continue;
      const from=boxes.get(line.polyConnector.from),to=boxes.get(line.polyConnector.to);if(!from||!to)continue;
      const box=(o:CanvasObject)=>({x:o.left??0,y:o.top??0,width:(o.width??0)*(o.scaleX??1),height:(o.height??0)*(o.scaleY??1)});
      const route=connectorPoints(box(from),box(to));line.set(route);line.setCoords();
    }
  };
  canvas.on("object:moving",event=>{
    const target=event.target as CanvasObject|undefined;if(!target)return;
    const box=target.getBoundingRect();
    const others=canvas.getObjects().filter(o=>o!==target&&o.visible&&(o as CanvasObject).polyRole!=="template"&&!(o.width>=current.width*.98&&o.height>=current.height*.98)).map(o=>o.getBoundingRect());
    const snap=snapBox(box,others,{width:current.width,height:current.height},6/Math.max(.05,canvas.getZoom()));
    if(snap.dx||snap.dy){target.set({left:(target.left??0)+snap.dx,top:(target.top??0)+snap.dy});target.setCoords();}
    guides=snap.guides;
    follow(target);
  });
  canvas.on("object:scaling",event=>{const target=event.target as CanvasObject|undefined;if(target)follow(target);});
  canvas.on("after:render",()=>{
    if(!guides.length)return;
    const ctx=canvas.getContext();const vt=canvas.viewportTransform;
    ctx.save();ctx.transform(vt[0],vt[1],vt[2],vt[3],vt[4],vt[5]);
    ctx.strokeStyle="#e64b22";ctx.lineWidth=1.5/Math.max(.05,canvas.getZoom());ctx.setLineDash([]);
    for(const guide of guides){ctx.beginPath();if(guide.axis==="x"){ctx.moveTo(guide.at,0);ctx.lineTo(guide.at,current.height);}else{ctx.moveTo(0,guide.at);ctx.lineTo(current.width,guide.at);}ctx.stroke();}
    ctx.restore();
  });
  canvas.on("mouse:up",()=>{if(guides.length){guides=[];canvas.requestRenderAll();}});
  canvas.on("object:modified",commit);canvas.on("text:changed",commit);
  canvas.on("text:selection:changed",onInteraction);canvas.on("text:editing:entered",onInteraction);canvas.on("text:editing:exited",onInteraction);
  canvas.on("selection:created",event=>{onSelect((event.selected?.[0] as CanvasObject|undefined)?.polyId??null);onInteraction();});
  canvas.on("selection:updated",event=>{onSelect((event.selected?.[0] as CanvasObject|undefined)?.polyId??null);onInteraction();});
  canvas.on("selection:cleared",()=>onSelect(null));
  const object=(id:string)=>canvas.getObjects().find(o=>(o as CanvasObject).polyId===id) as CanvasObject|undefined;
  const syncCaret=(target:Textbox)=>{const input=target.hiddenTextarea;if(target.isEditing&&input&&input.value===target.text){const range=target.fromStringToGraphemeSelection(input.selectionStart,input.selectionEnd,input.value);target.selectionStart=range.selectionStart;target.selectionEnd=range.selectionEnd;}};
  const selection=()=>{const active=canvas.getActiveObject();if(active instanceof Textbox)syncCaret(active);const target=canvas.getActiveObject() as CanvasObject|undefined;const text=target instanceof Textbox?target:undefined;return {id:target?.polyId,text:text?.text,start:text?.selectionStart??0,end:text?.selectionEnd??0,editing:text?.isEditing??false,style:text?text.getSelectionStyles(text.selectionStart,text.selectionEnd,true)[0]:undefined};};
  const bounds=()=>{const target=canvas.getActiveObject();if(!target)return null;const b=target.getBoundingRect(),r=canvas.upperCanvasEl.getBoundingClientRect(),z=canvas.getZoom();return {left:r.left+b.left*z,top:r.top+b.top*z,width:b.width*z,height:b.height*z};};
  const format=(patch:Record<string,unknown>)=>{
    const target=canvas.getActiveObject();if(!(target instanceof Textbox))return;
    syncCaret(target);const range=target.isEditing&&target.selectionStart!==target.selectionEnd;
    const blockKeys=['textAlign','lineHeight','charSpacing'];
    const word=Object.fromEntries(Object.entries(patch).filter(([key])=>!blockKeys.includes(key)));
    if(range)target.setSelectionStyles(word);else{target.set(word);for(const line of Object.values(target.styles))for(const style of Object.values(line))for(const key of Object.keys(word))delete (style as Record<string,unknown>)[key];}
    target.set(Object.fromEntries(Object.entries(patch).filter(([key])=>blockKeys.includes(key))));
    target.initDimensions();target.setCoords();canvas.requestRenderAll();commit();if(target.isEditing)target.hiddenTextarea?.focus({preventScroll:true});
  };
  const editText=(id:string)=>{const target=object(id);if(target instanceof Textbox){canvas.setActiveObject(target);target.enterEditing();target.hiddenTextarea?.focus();onInteraction();}};
  // A native click also supports browser accessibility click actions which omit mousedown.
  const click=(event:MouseEvent)=>{const target=canvas.findTarget(event).target;if(target?.selectable&&target!==canvas.getActiveObject()){canvas.setActiveObject(target);canvas.requestRenderAll();}else if(!target){canvas.discardActiveObject();canvas.requestRenderAll();}};
  const doubleClick=(event:MouseEvent)=>{const target=canvas.findTarget(event).target as CanvasObject|undefined;if(target?.polyId)editText(target.polyId);};
  const nativeSelection=()=>{const target=canvas.getActiveObject();if(target instanceof Textbox&&document.activeElement===target.hiddenTextarea)onInteraction();};
  document.addEventListener('selectionchange',nativeSelection);
  canvas.upperCanvasEl.addEventListener('click',click);canvas.upperCanvasEl.addEventListener('dblclick',doubleClick);
  const select=(id:string)=>{const target=object(id);if(target?.selectable){canvas.setActiveObject(target);canvas.requestRenderAll();onSelect(id);onInteraction();}};
  const replaceText=(id:string,original:string,replacement:string,start:number,end:number)=>{
    const target=object(id);if(!(target instanceof Textbox)||target.text!==original)return false;
    // insertChars shifts surviving grapheme styles across line breaks. Each new grapheme inherits the replaced fragment.
    // Inherit explicit word formatting; base font/color continue to follow the block.
    const inherited=target.getSelectionStyles(start,Math.min(end,start+1))[0];
    const full=start===0&&end===target._text.length;
    const styles=full?remapTextStyles(original,replacement,target.getSelectionStyles(0,target._text.length)):util.string.graphemeSplit(replacement).map(()=>({...inherited}));
    target.insertChars(replacement,styles,start,end);
    target.setCoords();canvas.requestRenderAll();commit();return true;
  };
  const sync=async(next:SocialCanvasScene)=>{
    const revision=++syncRevision;updating=true;
    try {
      const families=new Set(next.elements.filter(e=>e.type==='text').flatMap(e=>[e.fontFamily??'Space Grotesk Variable',...(e.textStyles??[]).map(run=>run.style.fontFamily).filter((f):f is string=>!!f)]));
      await Promise.all([...families].flatMap(family=>[document.fonts.load(`400 32px "${family}"`),document.fonts.load(`700 90px "${family}"`)]));
      if(disposed||revision!==syncRevision)return;
      const previous=new Map(current.elements.map(e=>[e.id,e]));
      for(const existing of [...canvas.getObjects()] as CanvasObject[])if(!next.elements.some(e=>e.id===existing.polyId))canvas.remove(existing);
      for(const [index,layer] of next.elements.entries()){
        let existing=object(layer.id);const before=previous.get(layer.id);
        if(before&&JSON.stringify(before)===JSON.stringify(layer)&&existing){canvas.moveObjectTo(existing,index);continue;}
        if(existing instanceof Textbox&&layer.type==='text'){
          const range={start:existing.selectionStart,end:existing.selectionEnd,editing:existing.isEditing};
          existing.set({left:layer.x,top:layer.y,width:layer.width,angle:layer.rotation??0,opacity:layer.opacity??1,fill:layer.fill,fontSize:layer.fontSize,fontWeight:layer.fontWeight,fontFamily:layer.fontFamily,fontStyle:layer.fontStyle??'normal',underline:layer.underline??false,textAlign:layer.textAlign??"left",lineHeight:layer.lineHeight??1.08,charSpacing:layer.charSpacing??0});
          if(existing.text!==layer.text){existing.set('text',layer.text??'');existing.set('styles',util.stylesFromArray(layer.textStyles??[],layer.text??''));}
          else existing.set('styles',util.stylesFromArray(layer.textStyles??[],layer.text??''));
          existing.initDimensions();existing.selectionStart=Math.min(range.start,existing._text.length);existing.selectionEnd=Math.min(range.end,existing._text.length);existing.setCoords();
        }else if(existing&&before&&before.type===layer.type&&before.localAssetId===layer.localAssetId&&before.assetPath===layer.assetPath&&before.dataUrl===layer.dataUrl&&before.svg===layer.svg&&before.imageFit===layer.imageFit){
          existing.set({left:layer.x,top:layer.y,angle:layer.rotation??0,opacity:layer.opacity??1,fill:layer.fill,stroke:layer.stroke,strokeWidth:layer.strokeWidth??0});
          if(existing instanceof FabricImage)existing.set({scaleX:layer.width/Math.max(1,existing.width),scaleY:layer.height/Math.max(1,existing.height)});
          else if(existing instanceof Circle)existing.set({radius:layer.width/2,scaleX:1,scaleY:layer.height/Math.max(1,layer.width)});
          else if(existing instanceof Ellipse)existing.set({rx:layer.width/2,ry:layer.height/2,scaleX:1,scaleY:1});
          else if(existing instanceof Line)existing.set(layer.connector?{x1:layer.x,y1:layer.y,x2:layer.x+layer.width,y2:layer.y+layer.height}:{x1:0,y1:0,x2:layer.width,y2:layer.height});
          else existing.set({width:layer.width,height:layer.height,scaleX:1,scaleY:1,...(existing instanceof Rect?{rx:layer.radius??0,ry:layer.radius??0}:{})});
          existing.setCoords();
        }else{
          const selected=!!existing&&canvas.getActiveObject()===existing;
          const replacement=await canvasObject(layer,resolveAsset);
          if(disposed||revision!==syncRevision)return;
          if(existing)canvas.remove(existing);canvas.add(replacement);existing=replacement;if(selected)canvas.setActiveObject(replacement);
        }
        if(existing){applyLayerState(existing,layer);if(existing===canvas.getActiveObject()&&(layer.hidden||isLocked(layer)))canvas.discardActiveObject();canvas.moveObjectTo(existing,index);}
      }
      if(disposed||revision!==syncRevision)return;
      current=next;canvas.backgroundColor=next.background;resize();canvas.requestRenderAll();onInteraction();
    }finally{if(revision===syncRevision)updating=false;}
  };
  return {canvas,commit,sync,selection,bounds,format,editText,select,replaceText,dispose:async()=>{disposed=true;updating=true;++syncRevision;observer.disconnect();document.removeEventListener('selectionchange',nativeSelection);canvas.upperCanvasEl.removeEventListener("click",click);canvas.upperCanvasEl.removeEventListener("dblclick",doubleClick);await canvas.dispose();}};
}
