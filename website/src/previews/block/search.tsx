// Live versions of the examples on docs/block/search.
import { createMemo, createSignal } from "solid-js";
import { SearchPanel } from "@tv-ui/block/search";
import { SearchFilters } from "@tv-ui/block/search/filters";
import { posters } from "./data";

export const usage = () => {
  const [query, setQuery] = createSignal("");
  const results = createMemo(() => posters.filter((p) => p.title.toLowerCase().includes(query().toLowerCase())));
  return <SearchPanel width={1600} height={840} columns={4} query={query()} onQueryChange={setQuery} results={results()} onSelect={(item) => console.log("open", item.title)} />;
};

export const filters = () => {
  const [query, setQuery] = createSignal("");
  const [kind, setKind] = createSignal("all");
  const results = createMemo(() => posters.filter((p, i) => p.title.toLowerCase().includes(query().toLowerCase()) && (kind() === "all" || (kind() === "movie") === (i % 2 === 0))));
  return (
    <SearchPanel
      width={1600}
      height={840}
      query={query()}
      onQueryChange={setQuery}
      results={results()}
      filters={
        <SearchFilters
          items={[
            { value: "all", label: "All" },
            { value: "movie", label: "Movies" },
            { value: "tv", label: "TV shows" },
          ]}
          value={kind()}
          onValueChange={setKind}
        />
      }
    />
  );
};
