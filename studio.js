import * as T from "./vendor/three.js";
import { RGBELoader } from "./vendor/RGBELoader.js";
import { Reflector } from "./vendor/Reflector.js";

// Broad pools of raking light on the continuous studio floor.
// The back edge dissolves into the photographic environment at grazing angles.
export function studioFloor() {
  const stone = new T.MeshStandardMaterial({
    color: 0x57504b,
    roughness: 0.47,
    metalness: 0.34,
    transparent: true,
  });
  stone.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 studioPosition;\n" +
      shader.vertexShader.replace(
        "#include <worldpos_vertex>",
        "#include <worldpos_vertex>\n studioPosition=(modelMatrix*vec4(transformed,1.)).xyz;",
      );
    shader.fragmentShader =
      "varying vec3 studioPosition;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      vec2 xy=studioPosition.xz;
      float diagonal=xy.x*.63+xy.y*.78;
      float pool=exp(-dot((xy-vec2(-5.,1.))*vec2(.095,.16),(xy-vec2(-5.,1.))*vec2(.095,.16)));
      float blinds=smoothstep(-.65,.92,cos(diagonal*2.65));
      diffuseColor.rgb+=vec3(.38,.19,.074)*pool*(.22+.78*blinds);
      diffuseColor.a*=1.-smoothstep(13.,39.,length(xy));
    `,
      );
  };
  return stone;
}
// Local HDR radiance supplies directional highlights even while the camera moves.
export function lightStudio(scene, refresh) {
  new RGBELoader().load(
    new URL("./assets/studio.hdr", import.meta.url).href,
    (hdr) => {
      hdr.mapping = T.EquirectangularReflectionMapping;
      scene.environment = hdr;
      scene.background = hdr;
      scene.backgroundIntensity = 0.25;
      scene.backgroundBlurriness = 0.25;
      refresh();
    },
  );
  const rim = new T.DirectionalLight(0xb5e5ef, 2.2);
  rim.position.set(4, 7, -6);
  scene.add(rim);

  // A smoked mirror set flush with the stone exhibition base.
  const base = new T.Mesh(
    new T.CylinderGeometry(4.52, 4.64, 0.15, 112),
    new T.MeshStandardMaterial({
      color: 0x51463c,
      metalness: 0.76,
      roughness: 0.28,
    }),
  );
  base.position.y = -0.4;
  scene.add(base);
  const reflection = new Reflector(new T.CircleGeometry(4.51, 112), {
    textureWidth: 640,
    textureHeight: 480,
    multisample: 0,
    clipBias: 0.002,
    shader: {
      ...Reflector.ReflectorShader,
      fragmentShader: Reflector.ReflectorShader.fragmentShader.replace(
        "gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );",
        "gl_FragColor = vec4(vec3(.032,.028,.024) + min(base.rgb,vec3(2.0)) * .24, 1.0);",
      ),
    },
  });
  reflection.rotation.x = -Math.PI / 2;
  reflection.position.y = -0.319;
  scene.add(reflection);
  const trim = new T.Mesh(
    new T.TorusGeometry(4.51, 0.012, 8, 112),
    new T.MeshStandardMaterial({
      color: 0xc5a576,
      metalness: 0.86,
      roughness: 0.18,
    }),
  );
  trim.rotation.x = Math.PI / 2;
  trim.position.y = -0.312;
  scene.add(trim);
}
