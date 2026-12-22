// A ranking rail: what its numbers add to a rail (block-rail holds none of it).
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { RankRail } from "@tv-ui/block/rank-rail";

createRenderer().render(() => <RankRail title="Top 10" items={[{ id: 1, title: "A" }]} />);
