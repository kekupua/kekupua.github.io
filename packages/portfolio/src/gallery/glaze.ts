import { ShaderMaterial, type Texture } from "three";

// Approximate skylight and two softboxes in view space. No environment map,
// scene capture or transmission pass on the phone. Keep the GLB's artwork,
// animated normals and a little background visible through the gel.
export function glaze(paint: Texture) {
  return new ShaderMaterial({
    uniforms: { paint: { value: paint } },
    transparent: true,
    vertexShader: `
      #include <common>
      #include <morphtarget_pars_vertex>
      varying vec2 vUv;
      varying vec3 vNormal;
      void main() {
        #include <beginnormal_vertex>
        #include <morphnormal_vertex>
        #include <begin_vertex>
        #include <morphtarget_vertex>
        vUv = uv;
        vNormal = normalMatrix * objectNormal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D paint;
      varying vec2 vUv;
      varying vec3 vNormal;
      void main() {
        vec3 n = normalize(vNormal);
        vec3 albedo = texture2D(paint, vUv).rgb;
        vec3 light = normalize(vec3(-.52,.78,.36));
        float rim = 1. - clamp(n.z,0.,1.);
        float darkInk = 1. - smoothstep(.01,.18,albedo.g);
        vec3 gel = albedo * (.66 + .48 * dot(n,light));
        // The lower edge gathers transmitted light just inside the silhouette.
        float band = exp(-25.*pow(abs(rim-.62),2.));
        gel += (1.-darkInk) * (vec3(.09,.64,.53)*band*max(.0,-n.y+.16)
            + vec3(.16,.42,.48)*rim*rim);
        vec3 r = reflect(vec3(0,0,-1), n);
        float sky = max(0.,dot(r,normalize(vec3(-.64,.73,.24))));
        float strip = max(0.,dot(r,normalize(vec3(.64,.51,-.6))));
        float spec = .26*pow(sky,7.) + .96*pow(sky,100.) + .68*pow(strip,32.);
        gel += vec3(1.,1.,.96)*(spec + .56*pow(rim,4.));
        gl_FragColor = vec4(gel, mix(.9, 1., max(rim,darkInk)));
        #include <colorspace_fragment>
      }`,
  });
}
