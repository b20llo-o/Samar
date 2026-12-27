import * as THREE from "three";
export const NOISE = "float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}";
/**
 * اللهب: ألسنة منفصلة لكل منها ارتفاع يعلو ويهبط، تلتوي بضوضاء صاعدة وتميل مع الريح، ملوّنة بأربع طبقات صريحة.
 * k: قوة النار من جمر (0) إلى لهب عالٍ (1). lean: ميل الريح. spark: دفقة عند إضافة حطبة.
 */
export function flameMaterial() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 0.8 }, lean: { value: 0 }, spark: { value: 0 } }, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `varying vec2 u;uniform float t,k,lean,spark;${NOISE}
  float tongue(vec2 p,float i){float h=h2(vec2(i,3.)),beat=.5+.5*sin(t*(2.1+h*2.3)+i*2.4)*sin(t*(1.1+h)+i);float H=(.30+.62*h2(vec2(i,8.)))*(.62+.5*beat)*(1.-.35*abs(i-3.)/3.);float y=p.y/H;if(y>1.)return -1.;
    float c=(i-3.)*.2+lean*.55*p.y*p.y+(n2(vec2(i*5.,p.y*3.2-t*2.4))-.5)*.62*p.y+.05*sin(t*3.+i*2.+p.y*7.);float w=(.17+.07*h)*pow(max(0.,1.-y),.8)*(.7+.6*sin(3.14*min(1.,y+.22)));return 1.-abs(p.x-c)/max(w,.001);}
  void main(){float grow=mix(.34,1.,k)+spark*.22;vec2 p=vec2(u.x*2.-1.,u.y/grow);float wide=mix(.72,1.,k);p.x/=wide;float f=-1.,g=-1.;for(int i=0;i<7;i++){float q=tongue(p,float(i));f=max(f,q);g=max(g,tongue(vec2(p.x*1.04,p.y*1.7),float(i)));}
   float bed=1.-length(p*vec2(1.45,5.2));f=max(f,bed);g=max(g,bed-.25);float lick=n2(vec2(p.x*5.,p.y*5.-t*3.4));f+=(lick-.62)*smoothstep(.15,.8,p.y)*.9;if(f<.05)discard;
   float core=g-p.y*.75-.08;vec3 c=f<.24?vec3(.70,.10,.025):vec3(.96,.27,.035);if(f>.5||g>.12)c=vec3(1.,.47,.07);if(core>.34)c=vec3(1.,.70,.17);if(core>.62)c=vec3(1.,.88,.42);if(core>.8&&p.y<.34)c=vec3(1.,.96,.74);gl_FragColor=vec4(c*mix(.86,.98,k),1.);
#include <colorspace_fragment>
}` });
}
/** جمر ينبض: يلمع مع الريح ويخفت كلما خفت النار. */
export const glowOf = (t: number, i: number, heat: number, wind: number) => 0.45 + heat * 0.7 + 0.25 * Math.sin(t * (1.3 + (i % 3) * 0.4) + i * 1.9) + wind * 0.5;
