// The search block with its opt-in filter chips: the styled Tabs join the block.
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { SearchPanel } from "@tv-ui/block/search";
import { SearchFilters } from "@tv-ui/block/search/filters";

createRenderer().render(() => <SearchPanel query="" onQueryChange={() => {}} results={[]} filters={<SearchFilters items={[{ value: "all", label: "All" }]} />} />);
