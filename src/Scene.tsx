import Lab from "./Lab";
import { ContactShadows } from "@react-three/drei";
import Character from "./Character";
import { KeyboardAndMouse, Monitor } from "./DeskEquipment";
import Hotspot from "./Hotspot";
import Notebook from "./Notebook";
import Trophy from "./Trophy";

export default function Scene({ dark }: { dark: boolean }) {
  return (
    <group>
      <ContactShadows position={[0, 0, 0]} frames={3} resolution={512}
        scale={10} opacity={0.52} blur={1.5} far={2.6} color="#233454" />
      <Lab dark={dark} />

      <Hotspot id="person">
        <Character />
      </Hotspot>

      <Hotspot id="agencode">
        <Monitor />
      </Hotspot>

      <Hotspot id="computer">
        <KeyboardAndMouse />
      </Hotspot>

      <Hotspot id="notebook">
        <Notebook />
      </Hotspot>

      <Hotspot id="trophy">
        <Trophy />
      </Hotspot>
    </group>
  );
}
