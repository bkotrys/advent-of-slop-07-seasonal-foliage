import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildTree } from './tree';
import { makeRoof } from './rooftop';
import { foliage } from './foliage';
import { weather, collectSnow } from './weather';
import { climate, clamp, smooth } from './year';

function twilight(scene: T.Scene) {
  const sky = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    depthTest: false,
    uniforms: { winter: { value: 0 }, sun: { value: new T.Vector3(-0.43, 0.14, -0.89).normalize() } },
    vertexShader: `varying vec3 direction; void main(){direction=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 direction;uniform float winter;uniform vec3 sun;
      float hash(vec2 p){return fract(sin(dot(p,vec2(32.19,83.87)))*15631.59);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){vec3 d=normalize(direction);float h=max(0.,d.y);
        vec3 horizon=mix(vec3(.090,.057,.114),vec3(.086,.16,.24),winter);
        vec3 col=mix(horizon,vec3(.009,.026,.071),smoothstep(-.05,.72,h));
        float glow=pow(max(0.,dot(d,sun)),12.);col+=glow*mix(vec3(.30,.101,.106),vec3(.11,.18,.23),winter);
        vec2 p=d.xz/(h+.105);float haze=n(p*1.5)*.53+n(p*3.5)*.31+n(p*9.)*.16;
        col=mix(col,vec3(.044,.050,.092),smoothstep(.46,.73,haze)*.54*smoothstep(.0,.11,h));
        col=mix(vec3(.020,.029,.044),col,smoothstep(-.35,0.,d.y));gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const shell = new T.Mesh(new T.SphereGeometry(95, 40, 20), sky);
  shell.renderOrder = -10;
  scene.add(shell);
  return sky;
}

export function createWorld(canvas: HTMLCanvasElement, initial: number) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(),
    fog = new T.FogExp2('#28394e', 0.032);
  scene.fog = fog;
  const sky = twilight(scene);
  const env = new RoomEnvironment(),
    pmrem = new T.PMREMGenerator(renderer),
    environment = pmrem.fromScene(env, 0.055);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.24;
  env.dispose();
  pmrem.dispose();
  const tree = buildTree(),
    roof = makeRoof(scene, tree.roots);
  const clock = {
    fieldYear: { value: initial },
    fieldTime: { value: 0 },
    fieldWind: { value: 1 },
    fieldSnow: { value: 0 },
    fieldWet: { value: 0.42 },
  };
  const plant = foliage(tree.leaves, tree.shoots, clock);
  scene.add(tree.wood, plant);
  [tree.wood.material, roof.floorMat, roof.mossMat, roof.rock, roof.iron].forEach((m) =>
    collectSnow(m, clock.fieldSnow, clock.fieldWet),
  );
  const air = weather(scene);
  const hemi = new T.HemisphereLight('#c5dafa', '#565b6d', 1.19);
  scene.add(hemi);
  const key = new T.DirectionalLight('#ffd0a2', 2.07);
  key.position.set(-3, 7, 4);
  key.target.position.set(0, 1.7, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(1536, 1536);
  key.shadow.camera.left = key.shadow.camera.bottom = -5.3;
  key.shadow.camera.right = key.shadow.camera.top = 5.3;
  key.shadow.camera.far = 18;
  key.shadow.bias = -0.00032;
  key.shadow.normalBias = 0.014;
  scene.add(key, key.target);
  const rim = new T.DirectionalLight('#a4d4ff', 2.35);
  rim.position.set(2, 4, -4);
  scene.add(rim);
  function lamp(color: string, intensity: number, pos: [number, number, number]) {
    const l = new T.PointLight(color, intensity, 8);
    l.position.set(...pos);
    scene.add(l);
  }
  lamp('#28dce3', 23, [-2.55, 1.0, 1.3]);
  lamp('#ffa273', 14, [1.8, 0.72, 1.65]);
  lamp('#e64ba7', 20, [2.6, 2.1, -1.45]);
  const eye = new T.PerspectiveCamera(39, 1, 0.09, 116),
    controls = new OrbitControls(eye, canvas);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.11;
  controls.rotateSpeed = 0.62;
  controls.zoomSpeed = 0.75;
  controls.minDistance = 2.55;
  controls.maxDistance = 11.4;
  controls.minPolarAngle = 0.2 * Math.PI;
  controls.maxPolarAngle = 0.524 * Math.PI;
  controls.target.set(0, 1.96, 0);
  let homeDistance = 7.5;
  const resize = () => {
    const width = Math.max(1, canvas.clientWidth),
      height = Math.max(1, canvas.clientHeight),
      aspect = width / height;
    eye.aspect = aspect;
    eye.fov = clamp((2 * Math.atan(3.18 / (10.25 * aspect)) * 180) / Math.PI, 39, 78);
    eye.updateProjectionMatrix();
    const oldHome = homeDistance;
    homeDistance = clamp(Math.max(8.35, 3.72 / (Math.tan((eye.fov * Math.PI) / 360) * aspect)), 5.6, 10.25);
    if (eye.position.lengthSq() > 1)
      eye.position
        .sub(controls.target)
        .multiplyScalar(homeDistance / oldHome)
        .add(controls.target);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    air.pixels.value = renderer.domElement.height;
  };
  const home = () => {
    controls.target.set(0, 1.96, 0);
    eye.position.set(0.09, 0.115, 0.99).normalize().multiplyScalar(homeDistance).add(controls.target);
    controls.update();
  };
  const zoom = (factor: number) => {
    const d = eye.position.clone().sub(controls.target);
    eye.position
      .copy(controls.target)
      .add(d.setLength(clamp(d.length() * factor, controls.minDistance, controls.maxDistance)));
    controls.update();
  };
  resize();
  home();
  new ResizeObserver(resize).observe(canvas);
  canvas.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-', 'Home'].includes(e.key)) return;
    e.preventDefault();
    if (e.key === 'Home') {
      home();
      return;
    }
    if ('+=-'.includes(e.key)) {
      zoom(e.key === '-' ? 1.2 : 1 / 1.2);
      return;
    }
    const sphere = new T.Spherical().setFromVector3(eye.position.clone().sub(controls.target));
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') sphere.theta += e.key === 'ArrowLeft' ? -0.13 : 0.13;
    else
      sphere.phi = clamp(
        sphere.phi + (e.key === 'ArrowUp' ? -0.09 : 0.09),
        controls.minPolarAngle,
        controls.maxPolarAngle,
      );
    eye.position.setFromSpherical(sphere).add(controls.target);
    controls.update();
  });
  const snowTarget = (temp: number) => 1 - smooth(-4.3, 2.4, temp);
  let groundSnow = snowTarget(climate(initial).temperature),
    lastYear = initial;
  let wet = 0.42,
    seconds = 0;
  // Reuse the shadow and reflection maps while their contents move less than a few pixels.
  renderer.shadowMap.autoUpdate = false;
  let shadowYear = -10,
    shadowTime = -10,
    reflectionTime = -10;
  const mirrorCamera = new T.Matrix4(),
    mirror = roof.water.onBeforeRender;
  roof.water.onBeforeRender = function (...args) {
    if (
      !mirrorCamera.equals(eye.matrixWorld) ||
      seconds - reflectionTime > 0.16 ||
      Math.abs(lastYear - shadowYear) > 0.006 ||
      renderer.shadowMap.needsUpdate
    ) {
      mirrorCamera.copy(eye.matrixWorld);
      reflectionTime = seconds;
      mirror.apply(this, args);
    }
  };
  T.DefaultLoadingManager.onLoad = () => {
    shadowYear = -10;
    reflectionTime = -10;
  };
  const warm = new T.Color('#ffd2ab'),
    cold = new T.Color('#e0efff');
  canvas.dataset.renderer = 'webgl2';
  return {
    home,
    zoom,
    draw: (p: number, dt: number, motion: boolean) => {
      const c = climate(p),
        advance = Math.max(0, p - lastYear);
      lastYear = p;
      seconds += motion ? dt : 0;
      const front = (0.78 + 0.22 * Math.sin(p * 15.71 + 0.7)) * (0.82 + 0.18 * Math.cos(p * 6.28));
      const rain = c.rain * front * smooth(0.14, 0.29, c.rain * front),
        snow = c.snow * front,
        target = snowTarget(c.temperature) * (0.84 + 0.16 * front);
      groundSnow += (target - groundSnow) * (1 - Math.exp(-advance * (target > groundSnow ? 11 : 6.5)));
      wet += (clamp(0.17 + rain * 0.97 + groundSnow * 0.23) - wet) * (1 - Math.exp(-advance * 8 - dt * 0.08));
      clock.fieldYear.value = p;
      clock.fieldTime.value = seconds;
      clock.fieldWind.value = motion ? c.wind : 0;
      clock.fieldSnow.value = groundSnow;
      clock.fieldWet.value = wet;
      air.clock.value = seconds;
      air.wind.value = c.wind;
      air.rain.value = motion ? rain : 0;
      air.snow.value = motion ? snow : 0;
      air.summer.value = motion ? c.flies : 0;
      roof.wm.uniforms.wet!.value = wet;
      roof.wm.uniforms.tick!.value = seconds;
      roof.wm.uniforms.rain!.value = motion ? rain : 0;
      roof.floorMat.roughness = 0.77 - 0.37 * wet;
      sky.uniforms.winter!.value = 1 - smooth(-2, 15, c.temperature);
      key.color.copy(warm).lerp(cold, sky.uniforms.winter!.value);
      if (Math.abs(p - shadowYear) > 0.006 || seconds - shadowTime > 0.2) {
        renderer.shadowMap.needsUpdate = true;
        shadowTime = seconds;
        shadowYear = p;
        reflectionTime = -10;
      }
      fog.density = 0.026 + 0.012 * c.mist + 0.007 * rain;
      controls.update();
      renderer.render(scene, eye);
      return { snow: groundSnow, rain, snowing: snow, zoom: homeDistance / controls.getDistance() };
    },
  };
}
