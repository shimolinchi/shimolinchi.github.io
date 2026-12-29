import { useLoader } from "@react-three/fiber";
import { Loader } from "three";
import { GLTFLoader, MeshoptDecoder, type GLTF } from "three-stdlib";
import { gunzipSync } from "three/examples/jsm/libs/fflate.module.js";
import { models } from "./resources";

type Model = keyof typeof models;
const parser = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder());

class ModelLoader extends Loader<GLTF> {
  load(name: Model, done: (model: GLTF) => void, _progress?: unknown, fail?: (error: unknown) => void) {
    models[name]().then(({ default: data }) => {
      const binary = atob(data);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i);
      return parser.parseAsync(gunzipSync(bytes).buffer as ArrayBuffer, "");
    }).then(done, fail);
  }
}

export function useModel(name: Model) {
  return useLoader(ModelLoader, name);
}

export function preloadModel(model: Model) {
  useLoader.preload(ModelLoader, model);
}
