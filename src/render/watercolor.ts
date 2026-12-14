import { WORLD } from "../engine/model";
/** Deterministic pigment and ink compositing of the Blender color/normal passes.
 * This is a cached Canvas compositor, not a Freestyle or Grease Pencil export. */
const pigment = (x:number,y:number) => {const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);};
export function watercolor(image:HTMLImageElement,normal?:HTMLImageElement|null):HTMLCanvasElement {
 const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
 const c=canvas.getContext('2d');if(!c)throw Error('Canvas unavailable');c.drawImage(image,0,0);
 const pixels=c.getImageData(0,0,canvas.width,canvas.height),source=new Uint8ClampedArray(pixels.data),w=canvas.width,h=canvas.height;
 let normals:Uint8ClampedArray|null=null;
 if(normal){c.clearRect(0,0,w,h);c.drawImage(normal,0,0,w,h);normals=c.getImageData(0,0,w,h).data;}
 const luminance=(x:number,y:number)=>{const n=(Math.max(0,Math.min(h-1,y))*w+Math.max(0,Math.min(w-1,x)))*4;return(source[n]*.3+source[n+1]*.59+source[n+2]*.11)*source[n+3]/255;};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4;if(source[i+3]===0)continue;
  const dx=luminance(x+1,y)-luminance(x-1,y),dy=luminance(x,y+1)-luminance(x,y-1);
  let edge=Math.min(1,Math.hypot(dx,dy)/130);
  if(normals&&x+1<w&&y+1<h){const n=i+4,m=i+w*4;edge=Math.max(edge,Math.min(1,(Math.abs(normals[i]-normals[n])+Math.abs(normals[i+1]-normals[m+1]))/100)*.6);}
  const granulation=.94+pigment(x,y)*.09+pigment(Math.floor(x/7),Math.floor(y/7))*.045;
  const ink=edge*.48*(.7+pigment(x+53,y)*.3);
  for(let channel=0;channel<3;channel++){
   const paper=[245,235,208][channel],pen=[63,65,53][channel];
   const wash=(source[i+channel]*.87+paper*.13)*granulation;
   pixels.data[i+channel]=wash*(1-ink)+pen*ink;
  }
  pixels.data[i+3]=source[i+3]*(.95+pigment(x+7,y+9)*.05);
 }
 c.clearRect(0,0,w,h);c.putImageData(pixels,0,0);return canvas;
}
let grain:HTMLCanvasElement|undefined;
const patterns=new WeakMap<CanvasRenderingContext2D,CanvasPattern>();
export function paperGrain(c:CanvasRenderingContext2D){
 if(!grain){grain=document.createElement('canvas');grain.width=grain.height=192;const g=grain.getContext('2d');if(!g)return;g.fillStyle='#faf5e6';g.fillRect(0,0,192,192);
  for(let i=0;i<1100;i++){const x=pigment(i,1)*192,y=pigment(i,2)*192;g.strokeStyle=i%3?'#b8ad8833':'#ffffffaa';g.lineWidth=.3+pigment(i,3)*.45;g.beginPath();g.moveTo(x,y);g.lineTo(x+1+pigment(i,4)*5,y+pigment(i,5)*2-1);g.stroke();}}
 let pattern=patterns.get(c);if(!pattern){pattern=c.createPattern(grain,'repeat')??undefined;if(!pattern)return;patterns.set(c,pattern);}
 c.save();c.globalCompositeOperation='multiply';c.globalAlpha=.32;c.fillStyle=pattern;c.fillRect(0,0,WORLD.w,WORLD.h);c.restore();
}
