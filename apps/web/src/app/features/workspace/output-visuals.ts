import type { EditorialOutputContent, SocialIcon, SocialSlide, SocialVisual } from "@polyedro/contracts";
import { Code, Layers, Route, Database, Shield, Terminal, LayoutPanelTop, Check } from "lucide";

export const socialIcons: Array<{id:SocialIcon;label:string}> = [
  {id:"code",label:"Código"},{id:"layers",label:"Capas"},{id:"route",label:"Flujo"},{id:"database",label:"Datos"},
  {id:"shield",label:"Seguridad"},{id:"terminal",label:"Terminal"},{id:"layout",label:"Interfaz"},{id:"check",label:"Comprobación"},
];
const icons = {code:Code,layers:Layers,route:Route,database:Database,shield:Shield,terminal:Terminal,layout:LayoutPanelTop,check:Check};

export function slideVisual(slide:SocialSlide):SocialVisual {
  if(slide.visual)return slide.visual;
  const text=`${slide.heading} ${slide.body}`.toLowerCase();
  const icon:SocialIcon = /seguridad|permiso|autenti/.test(text)?"shield":/base de datos|sql|repositorio/.test(text)?"database":
    /interfaz|widget|pantalla|layout/.test(text)?"layout":/arquitectura|capa|dependencia/.test(text)?"layers":
    /petici[oó]n|respuesta|http|flujo/.test(text)?"route":/comando|terminal|compila/.test(text)?"terminal":slide.type==="closing"?"check":"code";
  return {kind:slide.example?"code":"icon",icon,items:[]};
}

/** Per-slide assets follow their slide when it is moved. The old top-level graph remains readable. */
export function slideDiagram(content:EditorialOutputContent,index:number) {
  const slide=content.slides?.[index];
  if(slide?.diagram||slide?.diagramSvg||slide?.diagramScene)return {graph:slide.diagram,svg:slide.diagramSvg,scene:slide.diagramScene};
  return index===0?{graph:content.diagram,svg:content.diagramSvg,scene:content.diagramScene}:{};
}

export function iconSvg(icon:SocialIcon,color:string):string {
  const node=icons[icon]??icons.code;
  const shapes=node.map(([tag,attrs])=>`<${tag} ${Object.entries(attrs).map(([key,value])=>`${key}="${value}"`).join(" ")}/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${shapes}</svg>`;
}

export async function readImage(source:string):Promise<HTMLImageElement> {
  const image=new Image();
  await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error("No se pudo leer la imagen."));image.src=source;});
  return image;
}

/** Keep illustrations small enough to persist with the existing 200KB output contract. */
export async function compactIllustration(source:string,maxCharacters=60000):Promise<string> {
  if(!/^data:image\/(png|jpeg|webp);base64,/i.test(source))throw new Error("Usa una imagen PNG, JPG o WebP.");
  const image=await readImage(source);const canvas=document.createElement("canvas");const ctx=canvas.getContext("2d");
  if(!ctx)throw new Error("No se pudo preparar la imagen.");
  for(const size of [840,640,512,448,384,320]) {
    const scale=Math.min(1,size/Math.max(image.width,image.height));canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    for(const quality of [.82,.68,.54,.4,.3]) {const data=canvas.toDataURL("image/webp",quality);if(data.length<=maxCharacters)return data;}
  }
  throw new Error("La imagen no cabe junto a las demás referencias. Quita otra ilustración o prueba con una imagen más sencilla.");
}
