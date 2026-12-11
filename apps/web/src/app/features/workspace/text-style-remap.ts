import { util } from 'fabric/es';

/** Map styles of unchanged word/whitespace fragments after a complete rewrite.
 * Fabric selection offsets count graphemes (and newlines), not UTF-16 code units.
 */
export function remapTextStyles<T extends object>(before:string,after:string,styles:T[]):T[]{
  const tokenize=(text:string)=>{let offset=0;return (text.match(/\s+|[^\s]+/gu)??[]).map(value=>{const length=util.string.graphemeSplit(value).length;const token={value,start:offset,length};offset+=length;return token;});};
  const a=tokenize(before),b=tokenize(after),out=util.string.graphemeSplit(after).map(()=>({}) as T);
  const pairs:Array<[number,number]>=[];
  if(a.length*b.length<=500_000){
    const cols=b.length+1,table=new Uint16Array((a.length+1)*cols);
    for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)table[i*cols+j]=a[i]!.value===b[j]!.value?1+table[(i+1)*cols+j+1]!:Math.max(table[(i+1)*cols+j]!,table[i*cols+j+1]!);
    let i=0,j=0;while(i<a.length&&j<b.length){if(a[i]!.value===b[j]!.value){pairs.push([i++,j++]);}else if(table[(i+1)*cols+j]!>=table[i*cols+j+1]!)i++;else j++;}
  }else{let next=0;for(let j=0;j<b.length;j++){const i=a.findIndex((token,index)=>index>=next&&token.value===b[j]!.value);if(i>=0){pairs.push([i,j]);next=i+1;}}}
  for(const [i,j] of pairs)for(let k=0;k<a[i]!.length;k++)out[b[j]!.start+k]={...styles[a[i]!.start+k]};
  return out;
}
