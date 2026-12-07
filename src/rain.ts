// Shared by falling drops and the reflecting roof. Each cell schedules successive
// impacts, so a ring starts exactly where its drop touched the water.
export const rainCellSize = 0.54;
export const rainGLSL = `
const float rainCellSize=${rainCellSize.toFixed(2)};
float rainHash(vec2 p){
  vec3 h=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
  h+=dot(h,h.yzx+19.19);return fract((h.x+h.y)*h.z);
}
float rainSeed(vec2 cell){return rainHash(cell+39.1);}
float rainSequence(vec2 cell,float time){
  return time*(.76+.29*rainSeed(cell))+rainHash(cell-3.8);
}
vec2 impactPoint(vec2 cell,float sequence){
  vec2 key=cell+mod(sequence,271.)*vec2(2.73,-1.79);
  vec2 offset=vec2(rainHash(key+17.7),rainHash(key-36.3));
  return (cell+.30+.40*offset)*rainCellSize;
}`;
