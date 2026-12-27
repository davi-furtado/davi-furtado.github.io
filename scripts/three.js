// Só as partes do three.js usadas em js/robot.js e js/blocks.js; o resto fica fora do arquivo final
export {
  Box3,
  CanvasTexture,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  FrontSide,
  Group,
  HemisphereLight,
  Mesh,
  MeshDepthMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  ShadowMaterial,
  Vector2,
  Vector3,
  WebGLRenderer
} from 'three'
export { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
export { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
export { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
