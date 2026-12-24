---
title: Pull to Refresh
description: Pull to refresh không style quanh một trang, gồm cú kéo, ngưỡng, lúc giữ và lúc bật về.
group: Base
order: 55
---

`PullToRefresh` bọc quanh một trang: ngón tay (hoặc chuột) kéo trang xuống từ đầu sẽ đưa vào một chỉ báo phía trên, đi theo cú kéo và bị hãm lại như dây chun, và thả ra khi đã qua ngưỡng sẽ gọi `onRefresh`, trang được giữ ở chiều cao của chỉ báo cho đến khi promise xong. Nó giữ hành vi và vẽ một vòng chấm theo giao diện bạn đưa vào, hoặc một chỉ báo của riêng bạn. [Pull to Refresh](/components/pull-to-refresh) có style thêm giao diện của theme và một nhãn.

## Import

```tsx
import { PullToRefresh } from "@tv-ui/base/pull-to-refresh";
```

## Cách dùng

<tv-preview name="base/pull-to-refresh/usage"></tv-preview>

```tsx
<PullToRefresh
  width={900}
  height={640}
  onRefresh={refresh}
  dot={{ color: "#fafafaff" }}
>
  <List orientation="vertical" gap={8} autofocus>
    <For each={items()} keyed={(item) => item.id}>
      {(item) => <Row item={item()} />}
    </For>
  </List>
</PullToRefresh>;
```

Cú kéo đến từ extension `pullToRefresh` của adapter (`@tv-ui/adapter-solidtv/pull-to-refresh`); không có nó thì không gì kéo được.

### Chỉ báo của riêng bạn

`indicator` vẽ những gì hiện phía trên trang, trong một box cao `indicatorHeight` trượt vào cùng trang. Nó nhận trạng thái của cú kéo, mỗi phần đều reactive: `phase()`, `shown()` (trang đang xuống bao xa), `progress()` (0 đến 1 tiến tới ngưỡng), `label()` (chữ của giai đoạn) và `width()`, `height()` của box.

<tv-preview name="base/pull-to-refresh/customIndicator"></tv-preview>

```tsx
const indicator = (state: PullToRefreshState) => (
  <Box
    width={state.width()}
    height={state.height()}
    direction="column"
    justify="center"
    align="center"
    gap={12}
  >
    <Box width={300} height={8} color={track}>
      <Box
        width={state.phase() === "refreshing" ? 300 : 300 * state.progress()}
        height={8}
        color={accent}
      />
    </Box>
    <Text fontSize={24} lineHeight={32} color={subtle}>
      {state.label()}
    </Text>
  </Box>
);

<PullToRefresh onRefresh={refresh} indicatorHeight={120} indicator={indicator}>
  <Rows />
</PullToRefresh>;
```

`PullToRefreshDots` là vòng chấm mặc định đứng riêng, để đặt cạnh chữ của riêng bạn.

## Props

Mọi prop của [Box](/base/host#box) trừ `children`, cộng thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `children` | `Element` | | Trang mà cú kéo đẩy xuống: một `List` dọc, hoặc nội dung bất kỳ. |
| `onRefresh` | `() => unknown` | | Được gọi khi cú kéo thả ra đã qua ngưỡng, hoặc khi gọi `refresh()`. Trả về một promise: trang được giữ cho đến khi nó xong. |
| `refreshing` | `boolean` | | `true` hiện chỉ báo được giữ (ứng dụng tự bắt đầu làm mới); `false` thả nó ra khi promise của `onRefresh` đã xong. |
| `threshold` | `number` | `indicatorHeight` | Trang phải bị kéo bao xa, tính bằng pixel, để thả ra là làm mới. |
| `maxPull` | `number` | 2,5 lần `threshold` (`PULL_MAX`) | Trang đi xuống xa nhất bao nhiêu. |
| `indicatorHeight` | `number` | `96` | Chiều cao của chỉ báo: nơi trang được giữ trong lúc làm mới. |
| `disabled` | `boolean` | `false` | Không cú kéo nào bắt đầu; `refresh()` và `refreshing` vẫn hiện nó. |
| `indicator` | `(state: PullToRefreshState) => Element` | | Vẽ chỉ báo thay cho vòng chấm mặc định. |
| `labels` | `{ pull?, release?, refreshing? }` | `PULL_TO_REFRESH_LABELS` | Chữ của từng giai đoạn (`state.label()`) và chữ được đọc, đọc tại nơi dùng. |
| `dot` | `BoxStyle` | | Giao diện các chấm của vòng mặc định (màu của chúng). |
| `dotRingSize` | `number` | `indicatorHeight / 2` | Cỡ vòng chấm mặc định. |
| `onPhaseChange` | `(phase: PullPhase) => void` | | Được gọi với mỗi giai đoạn mới. |
| `control` | `(control: PullToRefreshControl) => void` | | Đưa ra `{ refresh() }`. Chỉ đọc một lần. |
| `width`, `height` | `number` | của stage | Box bao quanh trang; nó cắt phần cú kéo di chuyển. |

Các giai đoạn (`PullPhase`): `idle` (nghỉ), `pull` (chưa tới ngưỡng), `armed` (đã qua ngưỡng: thả ra để làm mới), `refreshing` (được giữ trong lúc ứng dụng làm mới), `settle` (đang bật về).

## Trạng thái

| Trạng thái | Hiển thị |
| --- | --- |
| idle | Chỉ báo ở alpha 0; trang ở đúng chỗ. |
| `pull`, `armed` | Trang xuống `shown()` pixel: theo cú kéo 1:1 lúc đầu, rồi ít dần, không bao giờ quá `maxPull` (dây chun của overscroll); vòng mặc định sáng một chấm cho mỗi phần tám đường đến ngưỡng. |
| `refreshing` | Trang được giữ ở `indicatorHeight`; vòng mặc định xoay như một [Spinner](/base/spinner). |
| `settle` | Một lò xo tắt dần tới hạn đưa trang về chỗ cũ (của overscroll), mỗi khung hình gần hơn, không vọt quá. |
| giảm chuyển động | Lò xo đến nơi ngay lập tức. |

## Focus và phím remote

Nó không nhận focus và không nhận phím. Remote không kéo được: hãy gọi `refresh()` của `control` từ một phím của riêng bạn.

## Chuột và con trỏ

Khi [usePointer](/base/pointer) đang chạy và extension được bật, một lần nhấn ở bất kỳ đâu trong box rồi di chuyển xuống trong khi mọi danh sách dọc bên dưới (bên trong box) đang ở đầu là một cú kéo: nó không nhấn gì, và không danh sách nào cuộn hay overscroll theo. Kéo lên, kéo ngang, hoặc kéo từ một danh sách đã cuộn xuống thì cuộn như trước. Cú kéo giữ mọi lần di chuyển của nó cho đến khi thả ra, kể cả khi ra ngoài box.

## Cảm ứng

Ngón tay bắt đầu kéo khi vượt qua ngưỡng kéo, chủ yếu hướng xuống; trang theo nó mỗi khung hình một lần, như một danh sách bị kéo. Ngón tay đi ngược lên quá chỗ bắt đầu thì kết thúc cú kéo và cuộn tiếp trang từ đó. Ngón tay thứ hai, hoặc trình duyệt lấy mất lần chạm, kết thúc cú kéo mà không làm mới.

## Trợ năng

`labels.refreshing` ("Refreshing…") được đọc khi một lần làm mới bắt đầu. Khi xong, hãy thông báo nội dung mới hoặc chuyển focus đến nó.

## Adapter

Nó cần `HostAdapter.pullTarget`, từ extension `pullToRefresh` của adapter (`@tv-ui/adapter-solidtv/pull-to-refresh`, `@tv-ui/adapter-viestack/pull-to-refresh`; `pullToRefresh({ input: "touch" })` cho riêng ngón tay). Không có nó, trang được vẽ như bình thường và chỉ `refresh()` và `refreshing` hiện chỉ báo. Các lò xo chạy trên khung hình của adapter (`motion`), nếu không thì trên animation frame của trình duyệt.

## Theme token

Không có. [Pull to Refresh](/components/pull-to-refresh) có style đọc theme.
