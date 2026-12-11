import { Component, ElementRef, EventEmitter, Input, OnChanges, OnDestroy, Output, ViewChild } from "@angular/core";
import type { SocialCanvasScene } from "@polyedro/contracts";
import { type AssetResolver, mountSocialCanvas } from "./social-canvas";

@Component({
  selector: "poly-social-canvas", standalone: true,
  template: '<div class="canvas-frame"><canvas #surface aria-label="Lienzo editable: selecciona, mueve o redimensiona elementos; haz doble clic para editar texto"></canvas></div>',
  styles: [':host{display:block;min-width:0}.canvas-frame{width:100%;max-width:100%;margin:auto;line-height:0;touch-action:pan-y}.canvas-frame canvas{display:block;max-width:100%;box-shadow:3px 3px 0 #171d1926}'],
})
export class SocialCanvasComponent implements OnChanges, OnDestroy {
  @Input({ required:true }) scene!: SocialCanvasScene;
  @Input({ required:true }) resolveAsset!: AssetResolver;
  @Output() sceneChanged = new EventEmitter<SocialCanvasScene>();
  @Output() interaction = new EventEmitter<void>();
  @Output() moving = new EventEmitter<boolean>();
  @Output() failed = new EventEmitter<string>();
  @Output() selected = new EventEmitter<string|null>();
  @ViewChild("surface", { static:true }) surface!: ElementRef<HTMLCanvasElement>;
  private mounted?: Awaited<ReturnType<typeof mountSocialCanvas>>;
  private mountedScene?: SocialCanvasScene;
  private revision=0;
  private mounting:Promise<void>=Promise.resolve();

  ngOnChanges() {
    if (!this.scene || this.scene === this.mountedScene) return;
    const revision=++this.revision;
    const scene=this.scene;
    this.mounting=this.mounting.then(async()=>{
      if(revision!==this.revision)return;
      try {
        if(this.mounted){await this.mounted.sync(scene);this.mountedScene=scene;return;}
        const mounted=await mountSocialCanvas(this.surface.nativeElement,scene,this.resolveAsset,updated=>{
          this.mountedScene=updated;this.sceneChanged.emit(updated);
        },id=>this.selected.emit(id),()=>this.interaction.emit());
        mounted.canvas.on("object:moving",()=>this.moving.emit(true));
        mounted.canvas.on("object:scaling",()=>this.moving.emit(true));
        mounted.canvas.on("object:rotating",()=>this.moving.emit(true));
        mounted.canvas.on("mouse:up",()=>this.moving.emit(false));
        if(revision!==this.revision){await mounted.dispose();return;}
        this.mounted=mounted;this.mountedScene=scene;
      } catch(error) { this.failed.emit(error instanceof Error?error.message:"No se pudo abrir el lienzo"); }
    });
  }
  selection(){return this.mounted?.selection();}
  bounds(){return this.mounted?.bounds();}
  format(patch:Record<string,unknown>){this.mounted?.format(patch);}
  editText(id:string){this.mounted?.editText(id);}
  select(id:string){this.mounted?.select(id);}
  clear(){this.mounted?.canvas.discardActiveObject();this.mounted?.canvas.requestRenderAll();}
  replaceText(id:string,original:string,replacement:string,start:number,end:number){return this.mounted?.replaceText(id,original,replacement,start,end)??false;}
  ngOnDestroy(){++this.revision;void this.mounting.then(async()=>{if(this.mounted)await this.mounted.dispose();});}
}
