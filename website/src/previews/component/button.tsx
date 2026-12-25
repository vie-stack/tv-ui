// Live versions of the examples on docs/component/button.
import { Button, Icon, List } from "@tv-ui/component";
import { search } from "@tv-ui/component/icons";

export const usage = () => <Button autofocus onPress={() => console.log("play")}>Play</Button>;

export const variants = () => (
  <List autofocus>
    <Button variant="primary">Play</Button>
    <Button variant="secondary">Add to list</Button>
    <Button variant="ghost">Trailer</Button>
    <Button variant="danger">Remove</Button>
  </List>
);

export const sizes = () => (
  <List autofocus align="center">
    <Button size="sm">Skip intro</Button>
    <Button size="md">Play</Button>
    <Button size="lg">Start watching</Button>
  </List>
);

export const icon = () => (
  <Button autofocus icon={(size) => <Icon icon={search} size={size} />}>
    Search
  </Button>
);

export const accessibility = () => (
  <Button autofocus variant="ghost" label="Back to home">
    Back
  </Button>
);
