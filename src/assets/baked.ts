import well from './generated/well.webp';
import wellNormal from './generated/well_normal.webp';
import lantern from './generated/lantern.webp';
import lanternNormal from './generated/lantern_normal.webp';
import clock from './generated/clock.webp';
import clockNormal from './generated/clock_normal.webp';
import tatami from './generated/tatami.webp';
import tatamiNormal from './generated/tatami_normal.webp';
import pillar from './generated/pillar.webp';
import pillarNormal from './generated/pillar_normal.webp';
import {watercolor} from '../render/watercolor';
import {StudioAssetLoader} from '../shared/AssetLoader';
const loader=new StudioAssetLoader();
const sources:Record<string,string>={well,lantern,clock,tatami,pillar,wellNormal,lanternNormal,clockNormal,tatamiNormal,pillarNormal};
export const baked:Record<string,HTMLImageElement|null>={};
export const assetsReady=Promise.all(Object.entries(sources).map(async([id,source])=>{baked[id]=await loader.loadSpriteOrNull(source);}));
const washes:Record<string,{image:HTMLImageElement,normal:HTMLImageElement|null|undefined,canvas:HTMLCanvasElement}>={};
export function drawBaked(c:CanvasRenderingContext2D,id:string,x:number,y:number,size:number,quality=true){
 const img=baked[id];if(!img)return false;const normal=baked[id+'Normal'];
 const scale = size / Math.max(img.naturalWidth, img.naturalHeight);
 const width = img.naturalWidth * scale, height = img.naturalHeight * scale;
 if (quality && (!washes[id] || washes[id].image !== img || washes[id].normal !== normal)) {
  washes[id] = {image:img,normal,canvas:watercolor(img,normal)};
 }
 c.drawImage(quality ? washes[id].canvas : img, x-width/2, y-height*.64, width, height);
 return true;
}
