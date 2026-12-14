import { Canvas, Circle, Control, controlsUtils, Ellipse, FabricImage, Line, Rect, Shadow, StaticCanvas, Textbox, util, type FabricObject } from "fabric/es";
import type { SocialArtDirection, SocialBlendMode, SocialCanvasElement, SocialCanvasScene, SocialShadowPreset, SocialSlide } from "@polyedro/contracts";

import { editorialScene } from "./social-layout";
import { remapTextStyles } from "./text-style-remap";
import { snapBox, type Guide } from "./canvas-guides";
import { connectorPoints, routeConnectors } from "./carousel-system";

export type CanvasObject = FabricObject & { polyId?: string; polyRole?: string; polyType?: SocialCanvasElement["type"]; polyAssetPath?: string; polyDataUrl?: string; polyAnchor?: string; polyConnector?: {from:string;to:string} };

/** Sanitiza un SVG generado por la IA antes de renderizarlo en el lienzo. */
export function sanitizeSvg(raw: string): string {
  let cleaned = raw
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "")
    .trim();
  if (!/^<svg[\s>]/i.test(cleaned)) {
    cleaned = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${cleaned}</svg>`;
  } else if (!/xmlns\s*=/i.test(cleaned)) {
    cleaned = cleaned.replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  return cleaned;
}

function compositeOp(mode?: SocialBlendMode): GlobalCompositeOperation {
  return !mode || mode === "normal" ? "source-over" : mode;
}

export function resolveShadow(element: SocialCanvasElement): { color: string; blur: number; offsetX: number; offsetY: number } | undefined {
  if (element.shadow) return element.shadow;
  const presets: Record<Exclude<SocialShadowPreset, "none">, { color: string; blur: number; offsetX: number; offsetY: number }> = {
    "soft-card": { color: "rgba(18,16,14,0.14)", blur: 26, offsetX: 0, offsetY: 12 },
    "studio-cutout": { color: "rgba(15,12,10,0.32)", blur: 34, offsetX: 8, offsetY: 18 },
    "sticky-note": { color: "rgba(15,12,10,0.28)", blur: 18, offsetX: 4, offsetY: 12 },
    "hard-offset": { color: "rgba(18,16,14,0.92)", blur: 0, offsetX: 7, offsetY: 7 },
  };
  return element.shadowPreset && element.shadowPreset !== "none" ? presets[element.shadowPreset] : undefined;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [20, 20, 20];
  return [parseInt(clean.slice(0, 2), 16), parseInt(clean.slice(2, 4), 16), parseInt(clean.slice(4, 6), 16)];
}

/** Tintas por defecto de cada filtro de imprenta (se pueden cambiar en el panel). */
export const FILTER_INKS: Partial<Record<NonNullable<SocialCanvasElement["imageFilter"]>, [string, string]>> = {
  duotone: ["#161514", "#E85527"],
  risograph: ["#2257D4", "#FF48B0"],
  lino: ["#1F3FD1", "#F3EEE2"],
  bitmap: ["#1F4FD8", "#F3EEE2"],
  "halftone-ink": ["#E3392A", "#F3EEE2"],
  posterize: ["#15130F", "#F6C21C"],
};

/** Ruido determinista: la misma imagen siempre sale con el mismo grano. */
const grainAt = (x: number, y: number) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (((h ^ (h >>> 16)) >>> 0) / 4294967295);
};

export function applyImageFilterPixels(ctx: CanvasRenderingContext2D, w: number, h: number, element: Pick<SocialCanvasElement, "imageFilter" | "duotoneColors">) {
  const filter = element.imageFilter;
  if (!filter || filter === "none") return;
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const lumAt = (i: number) => (0.299 * d[i]! + 0.587 * d[i + 1]! + 0.114 * d[i + 2]!) / 255;
  const [inkA, inkB] = element.duotoneColors ?? FILTER_INKS[filter] ?? ["#161514", "#E85527"];
  const A = hexToRgb(inkA), B = hexToRgb(inkB);
  // El tamaño del "punto" crece con la imagen para que la trama se vea igual en cualquier escala.
  const unit = Math.max(1, Math.round(Math.min(w, h) / 420));

  if (filter === "bw-contrast" || filter === "halftone-bw") {
    const contrast = filter === "halftone-bw" ? 1.55 : 1.32;
    const step = 4;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (d[i + 3]! === 0) continue;
        const lum = 0.299 * d[i]! + 0.587 * d[i + 1]! + 0.114 * d[i + 2]!;
        let v = Math.min(255, Math.max(0, (lum - 128) * contrast + 128));
        if (filter === "halftone-bw") {
          const dot = ((x % step) - step / 2) ** 2 + ((y % step) - step / 2) ** 2;
          const threshold = (1 - v / 255) * (step * step * 0.45);
          v = dot < threshold ? Math.max(18, v * 0.45) : Math.min(248, v * 1.12);
        }
        d[i] = d[i + 1] = d[i + 2] = v;
      }
    }
  } else if (filter === "duotone") {
    const [dr, dg, db] = A, [lr, lg, lb] = B;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3]! === 0) continue;
      const t = lumAt(i);
      d[i] = Math.round(dr + (lr - dr) * t);
      d[i + 1] = Math.round(dg + (lg - dg) * t);
      d[i + 2] = Math.round(db + (lb - db) * t);
    }
  } else if (filter === "risograph") {
    // Dos tintas que se superponen (multiplicar) con registro desplazado, trama y grano de papel.
    const src = new Uint8ClampedArray(d);
    const off = 3 * unit, offY = Math.round(off * .6), cell = 5 * unit;
    const dens = (x: number, y: number, ink: 0 | 1) => {
      x = Math.min(w - 1, Math.max(0, Math.round(x))); y = Math.min(h - 1, Math.max(0, Math.round(y)));
      const i = (y * w + x) * 4;
      if (src[i + 3]! < 8) return 0;
      const r = src[i]! / 255, g = src[i + 1]! / 255, b = src[i + 2]! / 255;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      // Tinta A carga las sombras; tinta B los medios tonos y los colores cálidos.
      const v = ink === 0 ? Math.pow(1 - lum, 1.15) * 1.08 : Math.min(1, (1 - lum) * 0.7 + Math.max(0, r - b) * 0.9 + Math.max(0, r - g) * 0.3);
      const angle = ink === 0 ? 0.26 : 1.31;
      const cx = x * Math.cos(angle) - y * Math.sin(angle), cy = x * Math.sin(angle) + y * Math.cos(angle);
      const fx = (cx / cell) % 1, fy = (cy / cell) % 1;
      const dist = Math.hypot((fx < 0 ? fx + 1 : fx) - .5, (fy < 0 ? fy + 1 : fy) - .5);
      const dot = dist < Math.sqrt(Math.max(0, v) / Math.PI) ? 1 : 0;
      return Math.min(1, Math.max(0, dot * 0.92 + (grainAt(x, y + ink * 9973) - .5) * 0.22) * src[i + 3]! / 255);
    };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const a = dens(x, y, 0), b = dens(x + off, y - offY, 1);
        const alpha = 1 - (1 - a) * (1 - b);
        if (alpha < .02) { d[i + 3] = 0; continue; }
        for (let c = 0; c < 3; c++) {
          const over = 255 * (1 - a * (1 - A[c]! / 255)) * (1 - b * (1 - B[c]! / 255));
          d[i + c] = Math.max(0, Math.min(255, (over - (1 - alpha) * 255) / alpha));
        }
        d[i + 3] = Math.round(alpha * 255 * .94);
      }
    }
  } else if (filter === "lino" || filter === "bitmap" || filter === "halftone-ink") {
    // Una sola tinta sobre el papel del fondo: lo claro se vuelve transparente.
    const lum = new Float32Array(w * h);
    for (let p = 0, i = 0; p < w * h; p++, i += 4) lum[p] = d[i + 3]! < 8 ? 1 : Math.min(1, Math.max(0, (lumAt(i) - .5) * 1.35 + .5));
    if (filter === "bitmap") {
      // Difusión de error (Floyd–Steinberg) en bloques para que el puntito se vea.
      const bw = Math.ceil(w / unit), bh = Math.ceil(h / unit), g = new Float32Array(bw * bh);
      for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) g[by * bw + bx] = lum[Math.min(h - 1, by * unit) * w + Math.min(w - 1, bx * unit)]!;
      for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
        const k = by * bw + bx, old = g[k]!, nv = old < .5 ? 0 : 1, err = old - nv; g[k] = nv;
        if (bx + 1 < bw) g[k + 1]! += err * 7 / 16;
        if (by + 1 < bh) { if (bx > 0) g[k + bw - 1]! += err * 3 / 16; g[k + bw]! += err * 5 / 16; if (bx + 1 < bw) g[k + bw + 1]! += err / 16; }
      }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) lum[y * w + x] = g[Math.floor(y / unit) * bw + Math.floor(x / unit)]!;
    }
    const cell = 7 * unit;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = y * w + x, i = p * 4;
        const origA = d[i + 3]! / 255;
        let ink = 0;
        if (filter === "bitmap") ink = lum[p]! < .5 ? 1 : 0;
        else if (filter === "halftone-ink") {
          const ang = 0.785, cx = x * Math.cos(ang) - y * Math.sin(ang), cy = x * Math.sin(ang) + y * Math.cos(ang);
          const fx = ((cx / cell) % 1 + 1) % 1 - .5, fy = ((cy / cell) % 1 + 1) % 1 - .5;
          ink = Math.hypot(fx, fy) < Math.sqrt((1 - lum[p]!) / Math.PI) ? 1 : 0;
        } else {
          // Linóleo: umbral con vetas horizontales de gubia y motas de papel.
          const gouge = Math.sin(y / (2.2 * unit) + grainAt(Math.floor(x / (18 * unit)), 7) * 6) * .06;
          const speck = grainAt(x, y) < .08 ? .35 : 0;
          ink = lum[p]! + gouge + speck + (grainAt(x >> 1, y >> 1) - .5) * .16 < .52 ? 1 : 0;
        }
        if (!ink || origA === 0) { d[i + 3] = 0; continue; }
        d[i] = A[0]; d[i + 1] = A[1]; d[i + 2] = A[2]; d[i + 3] = Math.round(255 * origA);
      }
    }
  } else if (filter === "photocopy") {
    for (let y = 0; y < h; y++) {
      const streak = grainAt(0, Math.floor(y / 3)) < .04 ? .12 : 0;
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (d[i + 3]! === 0) continue;
        let v = (lumAt(i) - .5) * 2.4 + .5 + (grainAt(x, y) - .5) * .35 - streak + (grainAt(Math.floor(x / 40), 3) - .5) * .08;
        v = v < .42 ? .06 : v < .6 ? .5 : .97;
        d[i] = d[i + 1] = d[i + 2] = Math.round(v * 255);
      }
    }
  } else if (filter === "posterize") {
    // Cartel serigráfico: tres planos (tinta oscura, color y papel).
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3]! === 0) continue;
      const t = lumAt(i);
      const [r, g, b] = t < .36 ? A : t < .68 ? B : [246, 239, 224];
      d[i] = r!; d[i + 1] = g!; d[i + 2] = b!;
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("No se pudo cargar la máscara SVG."));
    img.src = src;
  });
}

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
  const common={left:element.x,top:element.y,opacity:element.opacity??1,originX:"left" as const,originY:"top" as const,angle:element.rotation??0,globalCompositeOperation:compositeOp(element.blendMode)};
  const stroke=element.strokeWidth?{stroke:element.stroke??"transparent",strokeWidth:element.strokeWidth}:{};
  let object:CanvasObject;
  if(element.type==="text"){
    const textStroke=element.textStroke&&element.textStroke.width>0
      ? {stroke:element.textStroke.color,strokeWidth:element.textStroke.width,strokeLineJoin:"round" as const,paintFirst:"stroke" as const}
      : {};
    const textbox=new Textbox(element.text??"",{...common,...textStroke,width:element.width,fontSize:element.fontSize??32,fontWeight:element.fontWeight??400,fontStyle:element.fontStyle??"normal",underline:element.underline??false,styles:util.stylesFromArray(element.textStyles??[],element.text??""),fontFamily:element.fontFamily??"Space Grotesk Variable",fill:element.fill??"#fff",lineHeight:element.lineHeight??1.08,breakWords:true,textAlign:element.textAlign??"left",charSpacing:element.charSpacing??0});
    object=textbox as CanvasObject;
  } else if(element.type==="rect"){
    object=new Rect({...common,...stroke,width:element.width,height:element.height,fill:element.fill??"#000",rx:element.radius??0,ry:element.radius??0}) as CanvasObject;
  } else if(element.type==="circle"){
    object=new Circle({...common,...stroke,radius:Math.max(1,element.width/2),fill:element.fill??"#000"}) as CanvasObject;
  } else if(element.type==="ellipse"){
    object=new Ellipse({...common,...stroke,rx:Math.max(1,element.width/2),ry:Math.max(1,element.height/2),fill:element.fill??"#000"}) as CanvasObject;
  } else if(element.type==="line"&&element.connector){
    object=new ArrowLine([element.x,element.y,element.x+element.width,element.y+element.height],{opacity:element.opacity??1,globalCompositeOperation:compositeOp(element.blendMode),stroke:element.stroke??"#000",strokeWidth:element.strokeWidth??4,strokeLineCap:"round",fill:"transparent"}) as CanvasObject;
  } else if(element.type==="line"){
    object=new Line([0,0,element.width,element.height],{...common,stroke:element.stroke??"#000",strokeWidth:element.strokeWidth??4,strokeLineCap:"round",fill:element.fill??"transparent"}) as CanvasObject;
  } else if(element.type==="svg"){
    if(!element.svg)throw new Error("No se encontró el dibujo de esta capa.");
    const url="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(sanitizeSvg(element.svg));
    object=await FabricImage.fromURL(url,{crossOrigin:"anonymous"},common) as CanvasObject;
    object.set({scaleX:element.width/Math.max(1,object.width),scaleY:element.height/Math.max(1,object.height)});
  } else {
    const src=element.localAssetId
      ? await resolveAsset("local:"+element.localAssetId)
      : element.dataUrl ?? (element.assetPath ? (element.assetPath.startsWith("/") ? element.assetPath : await resolveAsset(element.assetPath)) : "");
    if(!src)throw new Error("No se encontró el archivo de esta imagen.");
    const source=await FabricImage.fromURL(src,{crossOrigin:"anonymous"},common);
    const frame=document.createElement('canvas');
    // Resolución real (hasta 1600px) para preservar nitidez editorial al exportar 2x.
    const targetW=Math.min(1600,Math.max(800,Math.round(element.width*1.5)));
    frame.width=targetW;
    frame.height=Math.max(1,Math.round(targetW*element.height/Math.max(1,element.width)));
    const context=frame.getContext('2d');if(!context)throw new Error("No se pudo preparar el encuadre de la imagen.");
    const sourceElement=source.getElement();
    const fit=element.imageFit??"contain";
    const pad=element.dieCutBorder?Math.max(6,Math.round(element.dieCutBorder.width*(frame.width/Math.max(1,element.width)))):0;
    const innerW=Math.max(1,frame.width-pad*2),innerH=Math.max(1,frame.height-pad*2);
    const scale=fit==='cover'?Math.max(innerW/source.width,innerH/source.height):Math.min(innerW/source.width,innerH/source.height);
    const width=source.width*scale,height=source.height*scale;
    const drawX=(frame.width-width)/2,drawY=(frame.height-height)/2;

    if(element.dieCutBorder&&pad>0){
      const sil=document.createElement('canvas');sil.width=frame.width;sil.height=frame.height;
      const sctx=sil.getContext('2d');
      if(sctx){
        sctx.drawImage(sourceElement,drawX,drawY,width,height);
        sctx.globalCompositeOperation='source-in';
        sctx.fillStyle=element.dieCutBorder.color||'#FFFFFF';
        sctx.fillRect(0,0,sil.width,sil.height);
        const steps=16;
        for(let a=0;a<steps;a++){
          const rad=(a/steps)*Math.PI*2;
          context.drawImage(sil,Math.cos(rad)*pad,Math.sin(rad)*pad);
        }
      }
    }
    if(element.imageFilter&&element.imageFilter!=="none"){
      // El filtro se imprime solo sobre la foto: el borde del sticker queda debajo como papel.
      const ink=document.createElement('canvas');ink.width=frame.width;ink.height=frame.height;
      const ictx=ink.getContext('2d');
      if(ictx){
        ictx.drawImage(sourceElement,drawX,drawY,width,height);
        applyImageFilterPixels(ictx,frame.width,frame.height,element);
        if(element.dieCutBorder&&pad>0){
          // Dentro de la silueta, el papel es el color del borde (si no, la tinta clara se vería transparente).
          const paper=document.createElement('canvas');paper.width=frame.width;paper.height=frame.height;
          const pctx=paper.getContext('2d');
          if(pctx){
            pctx.drawImage(sourceElement,drawX,drawY,width,height);
            pctx.globalCompositeOperation='source-in';
            pctx.fillStyle=element.dieCutBorder.color||'#FFFFFF';
            pctx.fillRect(0,0,paper.width,paper.height);
            context.drawImage(paper,0,0);
          }
        }
        context.drawImage(ink,0,0);
      }
    } else {
      context.drawImage(sourceElement,drawX,drawY,width,height);
    }
    if(element.clipSvg){
      try {
        const maskUrl="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(sanitizeSvg(element.clipSvg));
        const maskImg=await loadHtmlImage(maskUrl);
        context.globalCompositeOperation="destination-in";
        context.drawImage(maskImg,0,0,frame.width,frame.height);
        context.globalCompositeOperation="source-over";
      } catch {
        // Si la máscara SVG falla, conserva la imagen completa sin romper la escena.
      }
    }
    object=new FabricImage(frame,common) as CanvasObject;
    object.set({scaleX:element.width/Math.max(1,object.width),scaleY:element.height/Math.max(1,object.height),lockScalingFlip:true});
    object.setControlsVisibility({ml:false,mr:false,mt:false,mb:false});
  }
  const shadow=resolveShadow(element);
  if(shadow)object.set({shadow:new Shadow({color:shadow.color,blur:shadow.blur,offsetX:shadow.offsetX,offsetY:shadow.offsetY})});
  object.polyId=element.id;object.polyRole=element.role;object.polyType=element.type;object.polyAssetPath=element.assetPath;object.polyDataUrl=element.dataUrl;object.polyAnchor=element.anchor;object.polyConnector=element.connector;
  applyLayerState(object,element);
  styleControls(object);
  return object;
}

/** Capas de fondo de plantilla o acabado global: bloqueadas salvo que el usuario las desbloquee. */
export function isLocked(element:SocialCanvasElement):boolean {
  if(element.locked!==undefined)return element.locked;
  if(element.connector)return true;
  return element.role==="folio"||element.role==="template"||element.role==="finish"||element.type==="rect"&&element.width===1080;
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
      const scale=active.scaleY;active.set({width:Math.round(active.width*active.scaleX),fontSize:Math.max(6,Math.round(active.fontSize*scale)),scaleX:1,scaleY:1});
      for(const line of Object.values(active.styles))for(const style of Object.values(line))if(style.fontSize)style.fontSize=Math.round(style.fontSize*scale);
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
          const shadow=resolveShadow(layer);
          const textStroke=layer.textStroke&&layer.textStroke.width>0
            ? {stroke:layer.textStroke.color,strokeWidth:layer.textStroke.width,strokeLineJoin:"round" as const,paintFirst:"stroke" as const}
            : {stroke:null,strokeWidth:0};
          existing.set({left:layer.x,top:layer.y,width:layer.width,angle:layer.rotation??0,opacity:layer.opacity??1,globalCompositeOperation:compositeOp(layer.blendMode),shadow:shadow?new Shadow(shadow):null,...textStroke,fill:layer.fill,fontSize:layer.fontSize,fontWeight:layer.fontWeight,fontFamily:layer.fontFamily,fontStyle:layer.fontStyle??'normal',underline:layer.underline??false,textAlign:layer.textAlign??"left",lineHeight:layer.lineHeight??1.08,charSpacing:layer.charSpacing??0});
          if(existing.text!==layer.text){existing.set('text',layer.text??'');existing.set('styles',util.stylesFromArray(layer.textStyles??[],layer.text??''));}
          else existing.set('styles',util.stylesFromArray(layer.textStyles??[],layer.text??''));
          existing.initDimensions();existing.selectionStart=Math.min(range.start,existing._text.length);existing.selectionEnd=Math.min(range.end,existing._text.length);existing.setCoords();
        }else if(existing&&before&&before.type===layer.type&&before.localAssetId===layer.localAssetId&&before.assetPath===layer.assetPath&&before.dataUrl===layer.dataUrl&&before.svg===layer.svg&&before.imageFit===layer.imageFit&&before.clipSvg===layer.clipSvg&&before.imageFilter===layer.imageFilter&&JSON.stringify(before.duotoneColors)===JSON.stringify(layer.duotoneColors)&&JSON.stringify(before.dieCutBorder)===JSON.stringify(layer.dieCutBorder)){
          const shadow=resolveShadow(layer);
          existing.set({left:layer.x,top:layer.y,angle:layer.rotation??0,opacity:layer.opacity??1,globalCompositeOperation:compositeOp(layer.blendMode),shadow:shadow?new Shadow(shadow):null,fill:layer.fill,stroke:layer.stroke,strokeWidth:layer.strokeWidth??0});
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

/* ---------- Aspecto de la selección: borde fino de marca, asas pequeñas y rotación aparte ---------- */
// Girar va debajo del objeto (como en Canva): arriba queda el mini menú de acciones.
const SELECT_ACCENT="#FF6B35";
function renderHandle(ctx:CanvasRenderingContext2D,left:number,top:number){
  ctx.save();
  ctx.beginPath();ctx.arc(left,top,5.5,0,Math.PI*2);
  ctx.fillStyle="#FFFFFF";ctx.shadowColor="rgba(0,0,0,.35)";ctx.shadowBlur=4;ctx.fill();
  ctx.shadowBlur=0;ctx.lineWidth=1.5;ctx.strokeStyle=SELECT_ACCENT;ctx.stroke();
  ctx.restore();
}
function renderSideHandle(this:Control,ctx:CanvasRenderingContext2D,left:number,top:number,_style:unknown,object:FabricObject){
  // Asas laterales en forma de píldora, giradas con el objeto.
  ctx.save();ctx.translate(left,top);ctx.rotate(util.degreesToRadians(object.angle??0));
  const vertical=this.x!==0;const w=vertical?6:16,h=vertical?16:6;
  ctx.beginPath();ctx.roundRect(-w/2,-h/2,w,h,3);
  ctx.fillStyle="#FFFFFF";ctx.shadowColor="rgba(0,0,0,.35)";ctx.shadowBlur=4;ctx.fill();
  ctx.shadowBlur=0;ctx.lineWidth=1.5;ctx.strokeStyle=SELECT_ACCENT;ctx.stroke();
  ctx.restore();
}
function renderRotateHandle(ctx:CanvasRenderingContext2D,left:number,top:number){
  ctx.save();
  ctx.beginPath();ctx.arc(left,top,11,0,Math.PI*2);
  ctx.fillStyle="#FFFFFF";ctx.shadowColor="rgba(0,0,0,.35)";ctx.shadowBlur=6;ctx.fill();
  ctx.shadowBlur=0;ctx.lineWidth=1.5;ctx.strokeStyle=SELECT_ACCENT;ctx.stroke();
  // Flecha circular
  ctx.beginPath();ctx.arc(left,top,5,-Math.PI*0.15,Math.PI*1.35);ctx.lineWidth=1.6;ctx.strokeStyle="#1A1A1A";ctx.stroke();
  const ex=left+5*Math.cos(-Math.PI*0.15),ey=top+5*Math.sin(-Math.PI*0.15);
  ctx.beginPath();ctx.moveTo(ex+2.6,ey-1.2);ctx.lineTo(ex,ey);ctx.lineTo(ex+0.6,ey+2.8);ctx.stroke();
  ctx.restore();
}
function styleControls(object:CanvasObject){
  object.set({borderColor:SELECT_ACCENT,borderScaleFactor:1.5,borderOpacityWhenMoving:0.5,padding:4,transparentCorners:false,cornerSize:14,touchCornerSize:28});
  const controls=object.controls??{};
  const next:Record<string,Control>={};
  for(const [key,control] of Object.entries(controls)){
    if(key==="mtr"){
      next[key]=new Control({x:0,y:0.5,offsetY:32,withConnection:false,cursorStyleHandler:controlsUtils.rotationStyleHandler,actionHandler:controlsUtils.rotationWithSnapping,actionName:"rotate",sizeX:24,sizeY:24,render:renderRotateHandle});
    }else{
      const side=key==="ml"||key==="mr"||key==="mt"||key==="mb";
      next[key]=new Control({...control,render:side?renderSideHandle:renderHandle});
    }
  }
  object.controls=next;
}
