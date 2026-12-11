import type { SocialCode, SocialSlide } from '@polyedro/contracts';

export const codeLanguages: SocialCode['language'][] = ['dart','javascript','typescript','java','python','sql','json','html','css','bash','http','text'];
export function slideCode(slide: SocialSlide): SocialCode {
  if (slide.code) return slide.code;
  const example = slide.example ?? '';
  const language = /\b(Column|Row|Widget|Text)\s*\(/.test(example) ? 'dart' : /^(GET|POST|PUT|DELETE|HTTP\/)/m.test(example) ? 'http' :
    /\b(SELECT|INSERT|UPDATE|CREATE TABLE)\b/i.test(example) ? 'sql' : /\b(const|let|function|=>)\b/.test(example) ? 'javascript' : 'text';
  return {language};
}

/** Keep source lines and indentation intact. Wrapping code changes its meaning, especially in Python. */
export function codeLayout(source: string, ctx: Pick<CanvasRenderingContext2D,'font'|'measureText'>) {
  const lines = source.replace(/\r\n?/g,'\n').replace(/\t/g,'  ').split('\n');
  if (lines.length > 12) throw new Error('El código tiene más de 12 líneas. Divide el ejemplo en otra imagen.');
  let size = 38;
  for (; size >= 28; size -= 2) {
    ctx.font = `400 ${size}px "Share Tech Mono"`;
    if (lines.every(line => ctx.measureText(line).width <= 814) && lines.length*size*1.38+114<=620) break;
  }
  if (size < 28) throw new Error('Una línea de código es demasiado larga. Divídela con saltos válidos para ese lenguaje.');
  const lineHeight = size * 1.38;
  return {lines,size,lineHeight,height:Math.max(340,lines.length*lineHeight+114)};
}

export type CodeToken = {text:string;kind:'plain'|'string'|'keyword'|'number'|'comment'|'call'};
/** Highlight only; never format, execute, or rewrite generated code. */
export function codeTokens(line:string, language:SocialCode['language']):CodeToken[] {
  if(language==='text'||language==='http')return [{text:line,kind:'plain'}];
  const pattern=/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\/\/.*$|--.*$|#[^\n]*$|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][\w$]*\b)/g;
  const keywords=/^(const|let|var|final|return|await|async|class|if|else|for|while|import|from|def|in|new|void|public|private|static|true|false|null|None|SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|CREATE|TABLE|JOIN|AND|OR)$/i;
  const tokens:CodeToken[]=[];let position=0;
  for(const match of line.matchAll(pattern)) {
    const start=match.index!;if(start>position)tokens.push({text:line.slice(position,start),kind:'plain'});
    const text=match[0];const rest=line.slice(start+text.length);
    const comment=text.startsWith('//')||language==='sql'&&text.startsWith('--')||['python','bash'].includes(language)&&text.startsWith('#');
    const kind=comment?'comment':/^["'`]/.test(text)?'string':/^\d/.test(text)?'number':keywords.test(text)?'keyword':/^\s*\(/.test(rest)?'call':'plain';
    tokens.push({text,kind});position=start+text.length;
  }
  if(position<line.length)tokens.push({text:line.slice(position),kind:'plain'});
  return tokens;
}

export function drawCode(ctx:CanvasRenderingContext2D,slide:SocialSlide,layout:ReturnType<typeof codeLayout>,y:number,palette:{panel:string;ink:string;accent:string;muted:string;id:string}) {
  const code=slideCode(slide);const dark=palette.id!=='paper';
  ctx.fillStyle=palette.panel;ctx.fillRect(80,y,920,layout.height);
  ctx.fillStyle=palette.accent;ctx.fillRect(80,y,920,4);
  ctx.font='400 22px "Share Tech Mono"';ctx.fillStyle=palette.muted;
  ctx.fillText(code.language.toUpperCase(),108,y+43);
  if(code.context){ctx.textAlign='right';ctx.fillText(code.context,972,y+43,680);ctx.textAlign='left';}
  ctx.font=`400 ${layout.size}px "Share Tech Mono"`;
  const contentY=y+96+(layout.height-114-layout.lines.length*layout.lineHeight)/2;
  const colors={plain:palette.ink,string:dark?'#e6df99':'#8a3c24',keyword:dark?'#b6cdf4':'#244e82',number:palette.accent,comment:palette.muted,call:palette.accent};
  layout.lines.forEach((line,index)=>{
    const baseline=contentY+index*layout.lineHeight;
    if(code.focusLines?.includes(index+1)){
      ctx.fillStyle=dark?'rgba(255,255,255,.08)':'rgba(41,41,30,.07)';ctx.fillRect(80,baseline-layout.size,920,layout.lineHeight);
      ctx.fillStyle=palette.accent;ctx.fillRect(80,baseline-layout.size,4,layout.lineHeight);
    }
    ctx.fillStyle=palette.muted;ctx.textAlign='right';ctx.fillText(String(index+1).padStart(2,'0'),132,baseline);ctx.textAlign='left';
    let x=158;
    for(const token of codeTokens(line,code.language)){ctx.fillStyle=colors[token.kind];ctx.fillText(token.text,x,baseline);x+=ctx.measureText(token.text).width;}
  });
}
