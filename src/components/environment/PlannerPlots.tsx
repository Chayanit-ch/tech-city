import { Sparkles } from "@react-three/drei";
import { BUILDING_PLOTS } from "../../data/buildings";
import { BUILDING_COMPONENTS, EmptyPlot } from "./BuildingModels";
import { useGameStore } from "../../store/gameStore";

export default function PlannerPlots() {
  const buildings = useGameStore((s) => s.missions.planner.buildings);

  return (
    <group>
      {BUILDING_PLOTS.map((plot) => {
        const placed = buildings.find((b) => b.plotId === plot.id);
        const BuildingComp = placed ? BUILDING_COMPONENTS[placed.type] : null;
        return (
          <group key={plot.id} position={plot.position}>
            {BuildingComp ? (
              <>
                <BuildingComp progress={1} />
                <Sparkles count={10} scale={[1.6, 2, 1.6]} size={2} speed={0.3} color="#39C6D8" position={[0, 1, 0]} />
              </>
            ) : (
              <EmptyPlot />
            )}
          </group>
        );
      })}
    </group>
  );
}
