import * as T from 'three';
import { seeded } from './tree';

const noise = `
float roofHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float roofNoise(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(roofHash(i),roofHash(i+vec2(1,0)),f.x),mix(roofHash(i+vec2(0,1)),roofHash(i+1.),f.x),f.y);
}`;

// Snow builds up only on upward-facing surfaces. Scale and orientation are in world space.
export function collectSnow(material: T.MeshStandardMaterial, snow: { value: number }) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.snowCover = snow;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float snowCover;\nvarying vec3 snowPoint; varying float upward;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nsnowPoint=(modelMatrix*vec4(position,1.)).xyz; upward=normalize(mat3(modelMatrix)*normal).y; transformed+=normal*(.030*snowCover*snowCover*smoothstep(.1,.95,upward));',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float snowCover; varying vec3 snowPoint; varying float upward;\n' + noise,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec2 p=snowPoint.xz+snowPoint.y*.46;
        float uneven=.52*roofNoise(p*3.)+.28*roofNoise(p*17.)+.20*roofNoise(p*55.);
        float settledSnow=smoothstep(.64,.88,snowCover*.87+upward*.37-uneven*.54);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.68,.80)*(.86+.14*uneven),settledSnow);`,
      );
  };
  material.customProgramCacheKey = () => 'snow accumulation';
}

export function weather(scene: T.Scene) {
  const rng = seeded(4617);
  const uniforms = {
    clock: { value: 0 },
    rain: { value: 0 },
    snow: { value: 0 },
    wind: { value: 0 },
    pixels: { value: 900 },
    summer: { value: 0 },
  };
  const shared = `uniform float clock,rain,snow,wind,pixels,summer;
  attribute float id; varying float opacity;
  vec3 downpour(vec3 p,float speed,float drift){
    float h=mod(p.y-clock*speed,6.8); float travel=6.8-h;
    return vec3(mod(p.x+travel*drift+7.,14.)-7.,h-.05,p.z+travel*drift*.35);
  }`;
  function particles(type: 'rain' | 'snow' | 'flies', count: number) {
    const pos: number[] = [],
      ids: number[] = [],
      tails: number[] = [];
    for (let i = 0; i < count; i++) {
      const x = (rng() - 0.5) * (type === 'flies' ? 7.5 : 14),
        y = rng() * 6.8,
        z = (rng() - 0.5) * (type === 'flies' ? 6 : 12),
        id = rng();
      for (let j = 0; j < (type === 'rain' ? 2 : 1); j++) {
        pos.push(x, y, z);
        ids.push(id);
        tails.push(j);
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geometry.setAttribute('id', new T.Float32BufferAttribute(ids, 1));
    geometry.setAttribute('tail', new T.Float32BufferAttribute(tails, 1));
    const motion =
      type === 'rain'
        ? `
      vec3 p=downpour(position,4.8+id*2.,wind*.045); p+=vec3(-wind*.007,.12,-wind*.004)*tail;
      opacity=.32*smoothstep(id,id+.11,rain);
    `
        : type === 'snow'
          ? `
      vec3 p=downpour(position,.36+id*.42,wind*.13);
      p.x+=sin(clock*.9+position.y*2.+id*7.)*.19;p.z+=cos(clock*.6+id*14.)*.23;
      opacity=.79*smoothstep(id,id+.10,snow);
    `
          : `
      vec3 p=position;p.y=.45+position.y*.49+.18*sin(clock*.44+id*9.);
      p.x+=.26*sin(clock*.56+id*12.);p.z+=.24*cos(clock*.37+id*22.);
      opacity=summer*.84*smoothstep(.33,.77,sin(clock*1.2+id*55.));
    `;
    const material = new T.ShaderMaterial({
      uniforms,
      depthTest: true,
      depthWrite: false,
      transparent: true,
      vertexShader:
        shared +
        `attribute float tail;void main(){` +
        motion +
        `
        vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(pixels*(.010+.006*id)/max(.5,-mv.z),1.,6.);
        if(opacity<.004)gl_Position=vec4(2.,2.,2.,1.);}
      `,
      fragmentShader:
        `varying float opacity;void main(){` +
        (type === 'rain'
          ? 'gl_FragColor=vec4(.60,.79,.90,opacity);'
          : `float r=length(gl_PointCoord-.5)*2.; if(r>1.)discard;
        gl_FragColor=vec4(` +
            (type === 'snow' ? 'vec3(.86,.93,.98)' : 'vec3(.83,1.,.40)') +
            `,opacity*(1.-smoothstep(.32,1.,r)));`) +
        '}',
    });
    const mesh = type === 'rain' ? new T.LineSegments(geometry, material) : new T.Points(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = 3;
    scene.add(mesh);
  }
  particles('rain', 700);
  particles('snow', 1400);
  particles('flies', 38);
  return uniforms;
}
