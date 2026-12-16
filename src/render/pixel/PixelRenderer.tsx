import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { EffectComposer, Pixelation } from '@react-three/postprocessing';
import { useGameStore } from '../../store/useGameStore';
import { getPaletteTexture } from './palettes';
import { usePixelSettings } from './usePixelSettings';

const PIXEL_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const PIXEL_FRAGMENT_SHADER = `
  uniform sampler2D uTexture;
  uniform sampler2D uDepth;
  uniform sampler2D uPalette;
  uniform int uPaletteSize;
  uniform vec2 uResolution;
  uniform float uDitherStrength;
  uniform float uOutline;
  uniform float uChannelMode;
  varying vec2 vUv;

  float bayer4x4(vec2 pos) {
    int x = int(mod(pos.x, 4.0));
    int y = int(mod(pos.y, 4.0));
    int idx = y * 4 + x;
    if (idx == 0) return 0.0 / 16.0;
    if (idx == 1) return 8.0 / 16.0;
    if (idx == 2) return 2.0 / 16.0;
    if (idx == 3) return 10.0 / 16.0;
    if (idx == 4) return 12.0 / 16.0;
    if (idx == 5) return 4.0 / 16.0;
    if (idx == 6) return 14.0 / 16.0;
    if (idx == 7) return 6.0 / 16.0;
    if (idx == 8) return 3.0 / 16.0;
    if (idx == 9) return 11.0 / 16.0;
    if (idx == 10) return 1.0 / 16.0;
    if (idx == 11) return 9.0 / 16.0;
    if (idx == 12) return 15.0 / 16.0;
    if (idx == 13) return 7.0 / 16.0;
    if (idx == 14) return 13.0 / 16.0;
    return 5.0 / 16.0;
  }

  vec3 quantize(vec3 col) {
    if (uChannelMode > 0.5) {
      return floor(col * 7.0 + 0.5) / 7.0;
    }
    vec3 best = col;
    float bestDist = 1e9;
    for (int i = 0; i < 64; i++) {
      if (i >= uPaletteSize) break;
      vec3 p = texture2D(uPalette, vec2((float(i) + 0.5) / float(uPaletteSize), 0.5)).rgb;
      vec3 d = col - p;
      float dist = dot(d * d, vec3(0.299, 0.587, 0.114));
      if (dist < bestDist) {
        bestDist = dist;
        best = p;
      }
    }
    return best;
  }

  void main() {
    vec4 texel = texture2D(uTexture, vUv);

    if (uOutline > 0.5) {
      vec2 texelSize = 1.0 / uResolution;
      float dC = texture2D(uDepth, vUv).r;
      float dR = texture2D(uDepth, vUv + vec2(texelSize.x, 0.0)).r;
      float dL = texture2D(uDepth, vUv - vec2(texelSize.x, 0.0)).r;
      float dU = texture2D(uDepth, vUv + vec2(0.0, texelSize.y)).r;
      float dD = texture2D(uDepth, vUv - vec2(0.0, texelSize.y)).r;
      float edge = max(max(abs(dC - dR), abs(dC - dL)), max(abs(dC - dU), abs(dC - dD)));
      if (edge > 0.0025) {
        // 검정 대신 오브젝트 고유색의 가장 어두운 톤으로 외곽선
        gl_FragColor = vec4(texel.rgb * 0.35, 1.0);
        return;
      }
    }

    vec2 pixelCoord = floor(vUv * uResolution);
    float dither = (bayer4x4(pixelCoord) - 0.5) * uDitherStrength * 0.14;
    vec3 dithered = clamp(texel.rgb + dither, 0.0, 1.0);
    vec3 quantized = quantize(dithered);
    gl_FragColor = vec4(mix(texel.rgb, quantized, 0.72), texel.a);
  }
`;

interface LowResPassProps {
  pixelSize: number;
  onRegisterCapture?: (fn: (scale: 1 | 2) => string) => void;
}

function LowResRenderTargetPass({ pixelSize, onRegisterCapture }: LowResPassProps) {
  const { gl, scene, camera, size } = useThree();
  const ditherStrength = usePixelSettings((s) => s.ditherStrength);
  const outline = usePixelSettings((s) => s.outline);
  const quantizeMode = usePixelSettings((s) => s.quantizeMode);
  const timeOfDay = useGameStore((s) => s.timeOfDay);

  const activePaletteId =
    timeOfDay === 'morning'
      ? 'dawn_hd'
      : timeOfDay === 'sunset'
        ? 'dusk_hd'
        : timeOfDay === 'night'
          ? 'night_hd'
          : 'snowy_hd';
  const { texture: paletteTex, size: paletteSize } = useMemo(
    () => getPaletteTexture(activePaletteId),
    [activePaletteId],
  );

  const lowW = Math.max(1, Math.floor(size.width / pixelSize));
  const lowH = Math.max(1, Math.floor(size.height / pixelSize));

  const renderTarget = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(lowW, lowH, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
      depthBuffer: true,
    });
    rt.depthTexture = new THREE.DepthTexture(lowW, lowH);
    return rt;
  }, []);

  useEffect(() => {
    renderTarget.setSize(lowW, lowH);
  }, [renderTarget, lowW, lowH]);

  useEffect(() => {
    return () => {
      renderTarget.dispose();
    };
  }, [renderTarget]);

  const { quadScene, quadCamera, quadMat } = useMemo(() => {
    const qs = new THREE.Scene();
    const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const qm = new THREE.ShaderMaterial({
      vertexShader: PIXEL_VERTEX_SHADER,
      fragmentShader: PIXEL_FRAGMENT_SHADER,
      uniforms: {
        uTexture: { value: renderTarget.texture },
        uDepth: { value: renderTarget.depthTexture },
        uPalette: { value: paletteTex },
        uPaletteSize: { value: paletteSize },
        uResolution: { value: new THREE.Vector2(lowW, lowH) },
        uDitherStrength: { value: ditherStrength },
        uOutline: { value: outline ? 1.0 : 0.0 },
        uChannelMode: { value: quantizeMode === 'channel' ? 1.0 : 0.0 },
      },
      depthTest: false,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), qm);
    qs.add(mesh);
    return { quadScene: qs, quadCamera: qc, quadMat: qm };
  }, [renderTarget]);

  useEffect(() => {
    quadMat.uniforms.uPalette.value = paletteTex;
    quadMat.uniforms.uPaletteSize.value = paletteSize;
    quadMat.uniforms.uResolution.value.set(lowW, lowH);
    quadMat.uniforms.uDitherStrength.value = ditherStrength;
    quadMat.uniforms.uOutline.value = outline ? 1.0 : 0.0;
    quadMat.uniforms.uChannelMode.value = quantizeMode === 'channel' ? 1.0 : 0.0;
  }, [quadMat, paletteTex, paletteSize, lowW, lowH, ditherStrength, outline, quantizeMode]);

  useEffect(() => {
    if (!onRegisterCapture) return;
    onRegisterCapture(() => {
      gl.setRenderTarget(renderTarget);
      gl.render(scene, camera);
      gl.setRenderTarget(null);
      gl.render(quadScene, quadCamera);
      return gl.domElement.toDataURL('image/png');
    });
  }, [onRegisterCapture, gl, scene, camera, renderTarget, quadScene, quadCamera]);

  useFrame(() => {
    // 지터 방지: 카메라 위치를 저해상도 텍셀 그리드에 미세 스냅 후 복원
    const prevX = camera.position.x;
    const prevY = camera.position.y;
    const prevZ = camera.position.z;
    const snapStep = 0.01;
    camera.position.set(
      Math.round(prevX / snapStep) * snapStep,
      Math.round(prevY / snapStep) * snapStep,
      Math.round(prevZ / snapStep) * snapStep,
    );
    camera.updateMatrixWorld();

    gl.setRenderTarget(renderTarget);
    gl.render(scene, camera);
    gl.setRenderTarget(null);
    gl.render(quadScene, quadCamera);

    camera.position.set(prevX, prevY, prevZ);
    camera.updateMatrixWorld();
  }, 1);

  return null;
}

export function PixelRenderer({
  onRegisterCapture,
}: {
  onRegisterCapture?: (fn: (scale: 1 | 2) => string) => void;
}) {
  const enabled = usePixelSettings((s) => s.enabled);
  const mode = usePixelSettings((s) => s.mode);
  const pixelSize = usePixelSettings((s) => s.pixelSize);
  const { gl, scene, camera } = useThree();

  useEffect(() => {
    if (!enabled && onRegisterCapture) {
      onRegisterCapture(() => {
        gl.render(scene, camera);
        return gl.domElement.toDataURL('image/png');
      });
    }
  }, [enabled, onRegisterCapture, gl, scene, camera]);

  if (!enabled) return null;

  if (mode === 'postprocess') {
    return (
      <EffectComposer>
        <Pixelation granularity={pixelSize} />
      </EffectComposer>
    );
  }

  return (
    <LowResRenderTargetPass
      pixelSize={pixelSize}
      onRegisterCapture={onRegisterCapture}
    />
  );
}
