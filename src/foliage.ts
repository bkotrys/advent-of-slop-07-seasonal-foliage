import * as T from 'three';
import type { Leaf, Shoot } from './tree';
import leafMap from './materials/maple-leaf.webp';

const common = `
uniform float fieldYear, fieldTime, fieldWind, fieldSnow;
attribute vec3 budBase, extension;
attribute vec4 variation;
float annual(float y){return mod(y+0.62,4.0);}
float extensionGrowth(float y){
  float a=max(0.0,floor((y+0.62)/4.0))+smoothstep(.06,.98,annual(y));
  return .22+1.04*(1.0-exp(-.82*a));
}
vec3 branchPoint(vec3 at,vec3 shoot,float fraction,float year,float t){
  vec3 e=shoot*extensionGrowth(year)*fraction;
  float gust=sin(t*1.15+at.x*1.27+at.z*.62)+.32*sin(t*2.26+at.y);
  e.y+=.020*gust*fraction*fieldWind*length(shoot);
  e.x+=.014*gust*fraction*fieldWind*length(shoot);
  return at+e;
}`;
const leafHeader =
  common +
  `
attribute float bladeSize;
varying vec3 leafPigment;
vec3 drift(float t,float shade,float heading){
  float advance=(.11+.09*shade)*t;
  return vec3(advance+.115*(sin(t*(2.+shade)+heading)-sin(heading)),0.,advance*.43+sin(t*1.6)*.1);
}
float soil(vec2 p){float r=length(p);return .24+.30*max(0.,1.-pow(r/2.27,1.6));}
float landing(float height){float rough=height/.83;return rough+(1.-exp(-1.45*(rough+.64)))/1.45;}
void leafPose(vec3 local, out vec3 point, out vec3 norm){
  float seed=variation.x, shade=variation.y, heading=variation.z, tilt=variation.w;
  float a=annual(fieldYear), emergence=.03+seed*.37, g=smoothstep(emergence,emergence+.54,a);
  float ageing=smoothstep(2.10+.27*seed,2.52+.27*seed,a);
  float detach=2.57+.79*seed+.07*shade;
  float elapsed=max(0.,a-detach)*25.;
  vec3 attached=branchPoint(budBase,extension,1.,fieldYear,fieldTime);
  vec3 origin=attached;
  float flutter=sin(fieldTime*(1.4+shade)+budBase.x*1.3+seed*6.28)*(.055+.017*fieldWind);
  float angle=heading, lift=tilt+flutter;
  float after=a>detach?1.:0.;
  if(after>.5){
    float stop=landing(attached.y-soil(attached.xz));
    vec2 atBed=(attached+drift(stop,shade,heading)).xz;
    if(length(atBed)>2.27)stop=landing(attached.y+.073);
    else stop=landing(attached.y-soil(atBed));
    float t=min(elapsed,stop);
    origin+=drift(t,shade,heading);
    float ground=length(origin.xz)<2.27?soil(origin.xz):-.073;
    float drop=t*.83-(.83/1.45)*(1.-exp(-t*1.45));
    origin.y=max(ground+.005+shade*.008,attached.y-drop);
    float falling=1.-smoothstep(stop-.40,stop,t);
    angle+=t*(1.7+shade);
    lift=mix(.025,sin(t*3.+heading)*.85,falling);
    g*=1.-smoothstep(3.56+seed*.17,3.99,a);
  }
  vec3 forward=normalize(vec3(cos(angle),lift,sin(angle)));
  vec3 right=vec3(-sin(angle),0.,cos(angle));
  vec3 up=normalize(cross(right,forward));
  float curl=(1.-g)*.63+.12+.10*sin(seed*19.);
  float x=local.x*(.11+.89*g);
  vec3 offset=right*x+forward*local.y+up*(curl*abs(local.x)*.8-.19*local.y*local.y+flutter*local.y*local.y);
  point=origin+offset*bladeSize*g;
  norm=normalize(up+right*sign(local.x)*curl*.38+forward*(.18*local.y));
  vec3 young=mix(vec3(.29,.25,.045),vec3(.46,.23,.12),shade);
  vec3 green=mix(vec3(.029,.136,.026),vec3(.18,.37,.054),shade);
  vec3 amber=mix(vec3(.70,.185,.010),vec3(.90,.36,.030),shade);
  vec3 scarlet=mix(vec3(.57,.022,.005),vec3(.93,.111,.011),shade);
  vec3 pigment=mix(young,green,smoothstep(.22,1.04,a));
  pigment=mix(pigment,amber,smoothstep(.0,.6,ageing));
  pigment=mix(pigment,scarlet,smoothstep(.35,.98,ageing));
  if(after>.5)pigment=mix(pigment,vec3(.072,.038,.014),.82*smoothstep(1.,8.,elapsed));
  leafPigment=pigment*(.74+.26*smoothstep(1.9,4.,budBase.y));
}
`;
export interface TreeTime {
  fieldYear: { value: number };
  fieldTime: { value: number };
  fieldWind: { value: number };
  fieldSnow: { value: number };
}
function instanced(base: T.BufferGeometry, starts: number[], ends: number[], variations: number[], n: number) {
  const g = new T.InstancedBufferGeometry();
  g.index = base.index;
  for (const [k, v] of Object.entries(base.attributes)) g.setAttribute(k, v);
  for (const [key, data, size] of [
    ['budBase', starts, 3],
    ['extension', ends, 3],
    ['variation', variations, 4],
  ] as const)
    g.setAttribute(key, new T.InstancedBufferAttribute(Float32Array.from(data), size));
  g.instanceCount = n;
  return g;
}
function bind(mat: T.Material, clock: TreeTime, header: string, pose: string, pigment = false, depth = false) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, clock);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + header);
    const call = 'vec3 livePosition,liveNormal; ' + pose + '(position,livePosition,liveNormal);';
    if (depth)
      s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', call + ' vec3 transformed=livePosition;');
    else
      s.vertexShader = s.vertexShader
        .replace('#include <beginnormal_vertex>', call + ' vec3 objectNormal=liveNormal;')
        .replace('#include <begin_vertex>', 'vec3 transformed=livePosition;');
    if (pigment && !depth) {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <common>',
        '#include <common>\nvarying vec3 leafPigment;',
      );
      s.fragmentShader = s.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb *= leafPigment;',
      );
    }
  };
  mat.customProgramCacheKey = () => pose + (depth ? 'Depth' : 'Surface');
}
export function foliage(leaves: Leaf[], shoots: Shoot[], clock: TreeTime) {
  const group = new T.Group(),
    p: number[] = [],
    e: number[] = [],
    v: number[] = [],
    sizes: number[] = [];
  for (const l of leaves) {
    p.push(...l.base.toArray());
    e.push(...l.stem.toArray());
    v.push(l.seed, l.shade, l.angle, l.lift);
    sizes.push(l.size * 1.61);
  }
  const blade = new T.PlaneGeometry(1, 1, 4, 5);
  // In the macro texture the petiole joins the twig at u=.45, v=.08.
  blade.translate(0.05, 0.42, 0);
  const geometry = instanced(blade, p, e, v, leaves.length);
  geometry.setAttribute('bladeSize', new T.InstancedBufferAttribute(Float32Array.from(sizes), 1));
  const map = new T.TextureLoader().load(leafMap);
  map.anisotropy = 8;
  map.colorSpace = T.NoColorSpace;
  const mat = new T.MeshStandardMaterial({
    map,
    side: T.DoubleSide,
    alphaTest: 0.33,
    roughness: 0.7,
    metalness: 0,
  });
  bind(mat, clock, leafHeader, 'leafPose', true);
  const canopy = new T.Mesh(geometry, mat);
  canopy.frustumCulled = false;
  canopy.castShadow = true;
  canopy.receiveShadow = true;
  const depth = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    map,
    alphaTest: 0.33,
    side: T.DoubleSide,
  });
  bind(depth, clock, leafHeader, 'leafPose', false, true);
  canopy.customDepthMaterial = depth;
  group.add(canopy);
  const sp: number[] = [],
    se: number[] = [],
    sv: number[] = [];
  for (const s of shoots) {
    sp.push(...s.base.toArray());
    se.push(...s.extension.toArray());
    sv.push(s.seed, 0, s.angle, 0);
  }
  const header =
    common +
    `
  void stemPose(vec3 pos,out vec3 point,out vec3 norm){
    float along=pos.y+.5;vec3 dir=normalize(extension),side=normalize(cross(dir,vec3(0.,1.,0.))),up=cross(side,dir);
    point=branchPoint(budBase,extension,along,fieldYear,fieldTime)+(side*pos.x+up*pos.z)*.009;
    norm=normalize(side*pos.x+up*pos.z+.0001*dir);
  }`;
  const stemMat = new T.MeshStandardMaterial({ color: '#846145', roughness: 0.82 });
  bind(stemMat, clock, header, 'stemPose');
  const stems = new T.Mesh(instanced(new T.CylinderGeometry(0.29, 0.7, 1, 4), sp, se, sv, shoots.length), stemMat);
  stems.frustumCulled = false;
  group.add(stems);
  const budMat = new T.MeshStandardMaterial({ color: '#975441', roughness: 0.63 });
  const budHeader =
    common +
    `void budPose(vec3 pos,out vec3 point,out vec3 norm){
    vec3 d=normalize(extension),side=normalize(cross(d,vec3(0.,1.,0.))),up=cross(side,d);
    float bud=.008+.009*(1.-smoothstep(.08,.74,annual(fieldYear)));
    point=branchPoint(budBase,extension,1.,fieldYear,fieldTime)+d*bud+(d*pos.y*1.8+side*pos.x*.65+up*pos.z*.65)*bud;
    norm=normalize(d*pos.y*.55+side*pos.x+up*pos.z);
  }`;
  bind(budMat, clock, budHeader, 'budPose');
  const buds = new T.Mesh(instanced(new T.IcosahedronGeometry(1, 0), sp, se, sv, shoots.length), budMat);
  buds.frustumCulled = false;
  group.add(buds);
  return group;
}
