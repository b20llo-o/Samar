"use client";
import { Bloom, DepthOfField, EffectComposer, Vignette } from "@react-three/postprocessing";
import { Effect } from "postprocessing";
import { useMemo } from "react";
import * as THREE from "three";
/** تلوين سينمائي: ظلال بنفسجية وضوء دافئ، وكتف ناعم للضوء كي لا تحترق الوجوه، وحبيبات خفيفة. */
class Grade extends Effect {
  constructor(night: number) {
    super("Grade", `uniform float nt;void mainImage(const in vec4 i,const in vec2 uv,out vec4 o){vec3 c=max(i.rgb,0.);c=mix(c,.62+.42*(1.-exp(-(c-.62)/.42)),step(.62,c));float l=dot(c,vec3(.2126,.7152,.0722));c+=vec3(.012,.008,.034)*(1.-smoothstep(0.,.22,l))*(1.+nt*.6);c*=mix(vec3(1.),vec3(1.045,1.,.95),smoothstep(.15,.7,l));l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,1.16),0.);c+=(fract(sin(dot(uv*917.+fract(time)*7.,vec2(12.9898,78.233)))*43758.5453)-.5)*.007;o=vec4(c,i.a);}`, { uniforms: new Map([["nt", new THREE.Uniform(night)]]) });
  }
}
/** تجهيز الصورة النهائية. focus: ما تركز عليه العدسة، فتنعم الخلفية البعيدة كما في لقطات الأفلام. */
export function Cinema({ night, focus, range = 5, bokeh = 2.4 }: { night: number; focus?: [number, number, number]; range?: number; bokeh?: number }) {
  const g = useMemo(() => new Grade(night), [night]);
  return <EffectComposer multisampling={4}>{focus ? <DepthOfField target={focus} focusRange={range} bokehScale={bokeh} resolutionScale={0.5} /> : <></>}<Bloom mipmapBlur intensity={0.62} radius={0.78} luminanceThreshold={0.6} luminanceSmoothing={0.35} /><primitive object={g} dispose={null} /><Vignette offset={0.28} darkness={0.5} /></EffectComposer>;
}
