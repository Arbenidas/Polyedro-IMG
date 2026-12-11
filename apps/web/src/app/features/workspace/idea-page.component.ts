import { Component, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import type { CarouselPalette, Dossier, OutputKind } from "@polyedro/contracts";
import { AppHeaderComponent } from "../../shared/app-header.component";
import { WorkProgress } from "../../shared/work-progress";
import { WorkProgressComponent } from "../../shared/work-progress.component";
import { EXPECTED_WAIT_SECONDS } from "../../shared/wait-copy";
import { WorkspaceService, type SavedTopic } from "./workspace.service";
import { LocalVisualsService } from "./local-visuals.service";
import { VideoLengthPickerComponent } from "./video-length-picker.component";
import { DraftLauncherService } from "./draft-launcher.service";
import { OUTPUT_KIND_LABELS } from "./output-kinds";
import { PalettePickerComponent } from "./palette-picker.component";
import { loadPalette, savePalette } from "./palette-picker";

type ResearchStage = { step: string; label?: string; progress?: number; sources?: Array<{ title: string; url: string }> };

@Component({selector:"poly-idea-page",standalone:true,imports:[FormsModule,RouterLink,AppHeaderComponent,WorkProgressComponent,VideoLengthPickerComponent,PalettePickerComponent],templateUrl:"./idea-page.component.html",styleUrls:["./workspace.css","./idea-page.component.css"]})
export class IdeaPageComponent {
  readonly brandId=this.route.snapshot.paramMap.get("brandId")??"local-brand";
  readonly input=signal(this.route.snapshot.queryParamMap.get("topic")??"");
  readonly kind=signal<OutputKind>("social");readonly format=signal<"single"|"carousel">("carousel");readonly articleMode=signal<"article"|"guide">("article");
  readonly depth=signal<"short"|"explainer">("short");
  readonly instruction=signal("");readonly busy=signal(false);readonly error=signal("");
  readonly phase=signal<"idle"|"research">("idle");
  readonly localModels=signal<string[]>([]);readonly localModel=signal("qwen3.5:9b");
  readonly savedTopic=signal<SavedTopic|null>(null);readonly dossier=signal<Dossier|null>(null);
  readonly local=this.workspace.local;
  readonly thinking=signal(true);
  /** Colores que eligió la persona para el carrusel; sin paleta, la IA decide. */
  readonly palette=signal<CarouselPalette|undefined>(undefined);
  readonly work=new WorkProgress();
  readonly verifiedProgress=signal(false);
  readonly choices=[{kind:"script" as const,label:OUTPUT_KIND_LABELS.script,detail:"Corto o explicativo de 8–10 minutos"},{kind:"social" as const,label:OUTPUT_KIND_LABELS.social,detail:"Una idea, varias imágenes"},{kind:"blog" as const,label:OUTPUT_KIND_LABELS.blog,detail:"Una explicación más completa"}];
  /** Título del borrador que se está preparando tras investigar la idea. */
  readonly launched=signal("");
  private operation:AbortController|null=null;
  constructor(private readonly route:ActivatedRoute,private readonly router:Router,private readonly workspace:WorkspaceService,private readonly localVisuals:LocalVisualsService,private readonly drafts:DraftLauncherService){
    const query=this.route.snapshot.queryParamMap;
    if(query.get('kind')&&['social','script','blog'].includes(query.get('kind')!))this.kind.set(query.get('kind') as OutputKind);
    if(query.get('format')==='single'||query.get('format')==='carousel')this.format.set(query.get('format') as 'single'|'carousel');
    if(query.get('articleMode')==='guide'||query.get('articleMode')==='article')this.articleMode.set(query.get('articleMode') as 'article'|'guide');
    if(query.get('depth')==='explainer'||query.get('depth')==='short')this.depth.set(query.get('depth') as 'short'|'explainer');
    this.palette.set(loadPalette(this.brandId));
    this.localModel.set(this.localVisuals.selectedModel());
    if(this.local)void this.loadLocalModels();
  }
  private async loadLocalModels(){try{const status=await this.localVisuals.status();const models=status.models??[];this.localModels.set(models);if(models.length&&!models.includes(this.localModel())){this.localModel.set(models[0]!);this.localVisuals.selectModel(models[0]!);}}catch{/* The status is also surfaced by the research request. */}}
  kindLabel(){return this.choices.find(choice=>choice.kind===this.kind())?.label??"tu pieza";}
  selectLocalModel(model:string){if(!model)return;this.localVisuals.selectModel(model);this.localModel.set(model);this.savedTopic.set(null);}
  setPalette(palette:CarouselPalette|undefined){this.palette.set(palette);savePalette(this.brandId,palette);}
  chooseKind(kind:OutputKind){this.kind.set(kind);void this.persistFormat();}
  async persistFormat(){await this.router.navigate([], {relativeTo:this.route,queryParams:{kind:this.kind(),format:this.format(),articleMode:this.articleMode(),depth:this.depth()},queryParamsHandling:'merge',replaceUrl:true});}
  cancel(){this.operation?.abort();}
  setInput(value:string){this.input.set(value);this.savedTopic.set(null);this.dossier.set(null);this.error.set("");this.launched.set("");}

  /**
   * Busca, muestra las fuentes que van llegando y guarda la ficha. Después crea la
   * pieza elegida directamente; «Solo investigar» abre la ficha para leerla antes.
   */
  async research(then:"draft"|"topic"="draft"){
    const material=this.input().trim();if(this.busy()||!material)return;
    let createAfter=false;
    this.busy.set(true);this.phase.set("research");this.error.set("");this.savedTopic.set(null);this.dossier.set(null);const controller=new AbortController();this.operation=controller;
    this.verifiedProgress.set(false);this.work.start({title:"Investigando",expectedSeconds:EXPECTED_WAIT_SECONDS.research,autoAdvance:false,steps:[
      {id:"search",label:this.local?"Buscando en tu índice del Mac…":"Buscando fuentes públicas…"},
      {id:"index",label:"Revisando las fuentes guardadas"},
      {id:"web",label:"Leyendo páginas originales"},
      {id:"explain",label:"Organizando la explicación"},
      {id:"save",label:"Guardando en tu biblioteca"},
    ]});
    try {
      const kind=this.kind();
      const dossier=await this.workspace.investigateStream(this.brandId,material,true,event=>this.onEvent(event),controller.signal,this.thinking(),
        {kind,format:kind==='blog'?this.articleMode():kind==='script'?this.depth():this.format(),instruction:this.instruction().trim()||undefined});
      if(!dossier.summary.trim())throw new Error(dossier.warning||"No se pudo recuperar información suficiente. Intenta de nuevo en un momento.");
      this.work.step("save","Guardando en tu biblioteca");
      const topic=await this.workspace.saveDossier(this.brandId,dossier,{id:this.route.snapshot.queryParamMap.get("topicId")??undefined});
      this.savedTopic.set(topic);this.dossier.set(dossier);
      this.work.finish(then==="draft"?"Investigación lista. Preparando tu pieza.":"Listo. Abriendo la ficha.");
      if(then==="topic")await this.router.navigate(["/brands",this.brandId,"topics",topic.id],{queryParams:{kind:this.kind(),format:this.format(),articleMode:this.articleMode()}});
      else createAfter=true;
    }catch(e){if(!(e instanceof DOMException&&e.name==='AbortError'))this.error.set(e instanceof Error?e.message:"No se pudo investigar.");}
    finally{this.busy.set(false);this.phase.set("idle");this.operation=null;this.work.stop();}
    if(createAfter)this.create();
  }

  /** Crea la pieza elegida con la investigación ya guardada; la tarjeta de progreso la sigue hasta el editor. */
  create(){
    const topic=this.savedTopic();const dossier=this.dossier();
    if(this.busy()||!topic||!dossier)return;
    const kind=this.kind();const format=kind==='blog'?this.articleMode():this.format();
    this.drafts.launch({brandId:this.brandId,title:dossier.title,label:kind==='blog'&&format==='guide'?'Guía':OUTPUT_KIND_LABELS[kind],kind,format,depth:kind==='script'?this.depth():undefined,instruction:this.instruction(),...(kind==='social'&&this.palette()?{palette:this.palette()}:{}),prepare:async()=>topic});
    this.launched.set(dossier.title);
  }

  private onEvent(event:ResearchStage){
    if(typeof event.progress==='number'&&Number.isFinite(event.progress)){this.verifiedProgress.set(true);this.work.report(event.progress,event.label);}
    else if(event.label)this.work.step(event.step,event.label);
    this.work.addSources(event.sources);
  }
}
