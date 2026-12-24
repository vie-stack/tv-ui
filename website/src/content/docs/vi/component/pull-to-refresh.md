---
title: Pull to Refresh
description: Kéo trang xuống từ đầu bằng ngón tay hoặc chuột để tải nội dung mới.
group: Component
order: 75
---

`PullToRefresh` bọc quanh một trang: ngón tay (hoặc chuột) kéo trang xuống từ đầu sẽ đưa vào một vòng chấm sáng dần theo cú kéo, báo "Release to refresh" khi qua ngưỡng, và xoay trong lúc `onRefresh` của bạn chạy, trang được giữ bên dưới cho đến khi xong. Nó được xây dựng trên [Pull to Refresh](/base/pull-to-refresh) của base. Trên TV nó không làm gì: remote không kéo được, nên hãy gắn một phím của riêng bạn vào `refresh()`.

## Import

```tsx
import { PullToRefresh } from "@tv-ui/component/pull-to-refresh";
import { pullToRefresh } from "@tv-ui/adapter-solidtv/pull-to-refresh";
```

Đây là subpath tự chọn: ứng dụng không import nó thì không mang theo chút nào. Cú kéo đến từ extension `pullToRefresh` của adapter (xem [Adapter](#adapter)).

## Cách dùng

Kéo danh sách xuống từ đầu và thả ra khi đã qua vạch: một tập mới xuất hiện ở đầu danh sách.

<tv-preview name="component/pull-to-refresh/usage"></tv-preview>

```tsx
const [items, setItems] = createSignal(episodes);

const refresh = async () => {
  const fresh = await fetchEpisodes();
  setItems(fresh);
};

<PullToRefresh width={900} height={700} onRefresh={refresh}>
  <List orientation="vertical" gap={8} autofocus>
    <For each={items()} keyed={(item) => item.id}>
      {(item) => <Button width={880}>{item().title}</Button>}
    </For>
  </List>
</PullToRefresh>;
```

`onRefresh` trả về một promise: trang được giữ ở chiều cao của chỉ báo, các chấm xoay, cho đến khi promise xong, rồi bật về. Hãy đặt key cho các hàng theo id, để mục mới giữ nguyên các hàng đã có và focus ở chỗ cũ.

Ứng dụng bật nó bằng extension, sau drag scrolling. Với `@tv-ui/app`, thêm nó vào hàm khởi động:

```tsx
import { startSolidTV } from "@tv-ui/app/solidtv";
import { pullToRefresh } from "@tv-ui/adapter-solidtv/pull-to-refresh";

const { render } = await startSolidTV({
  add: [pullToRefresh()],
});
```

Với `@tv-ui/adapter-viestack`, import nó từ `@tv-ui/adapter-viestack/pull-to-refresh` và thêm vào `add` của `startVieStack` theo cùng cách.

### Từ một phím

Remote không kéo được. `control` đưa cho ứng dụng hàm `refresh()`, làm đúng như một cú kéo thả ra khi đã qua ngưỡng: OK trên nút Refresh hiện chỉ báo, chạy `onRefresh` và giữ danh sách cho đến khi xong.

<tv-preview name="component/pull-to-refresh/fromAKey"></tv-preview>

```tsx
let control: PullToRefreshControl | undefined;

<List orientation="vertical" gap={24} autofocus>
  <Button onPress={() => control?.refresh()}>Refresh</Button>
  <PullToRefresh
    width={900}
    height={580}
    onRefresh={refresh}
    control={(c) => (control = c)}
  >
    <Feed />
  </PullToRefresh>
</List>;
```

### Làm mới do ứng dụng bắt đầu

`refreshing` hiện chỉ báo được giữ trong lúc ứng dụng tự tải (lần tải đầu của một màn hình), và cho nó bật về khi chuyển thành `false`:

```tsx
const [loading, setLoading] = createSignal(true);

<PullToRefresh refreshing={loading()} onRefresh={refresh}>
  <Feed />
</PullToRefresh>;
```

### Nhãn theo ngôn ngữ của ứng dụng

Chữ hiển thị được đọc tại nơi vẽ, nên hãy lấy nó từ `t()` của ứng dụng: đổi ngôn ngữ sẽ đổi chữ ngay tại chỗ, kể cả giữa lúc đang kéo:

<tv-preview name="component/pull-to-refresh/labels"></tv-preview>

```tsx
const { t } = createI18n(languages);

<PullToRefresh
  onRefresh={refresh}
  labels={{
    pull: t("refresh.pull"), // "Kéo để làm mới"
    release: t("refresh.release"), // "Thả để làm mới"
    refreshing: t("refresh.busy"), // "Đang làm mới…"
  }}
>
  <Feed />
</PullToRefresh>;
```

Không có `labels`, nó hiển thị "Pull to refresh", "Release to refresh" và "Refreshing…" (`PULL_TO_REFRESH_LABELS`).

### Cùng với overscroll

Khi extension [overscroll](/docs/overscroll) cũng được bật, cú kéo giữ phần đầu trang: kéo xuống từ đó là kéo để làm mới, và trang không bao giờ vượt quá đầu của nó. Cuối trang vẫn nảy, các danh sách khác cũng vậy. Không có overscroll, cú kéo vẫn hoạt động như thế.

## Props

Mọi prop của [Pull to Refresh base](/base/pull-to-refresh#props) trừ `dot` và `dotRingSize`, cộng thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `onRefresh` | `() => unknown` | | Được gọi khi cú kéo thả ra đã qua ngưỡng, hoặc khi gọi `refresh()`. Trả về một promise: trang được giữ cho đến khi nó xong. |
| `refreshing` | `boolean` | | `true` hiện chỉ báo được giữ (ứng dụng tự bắt đầu làm mới); `false` thả nó ra khi promise của `onRefresh` đã xong. |
| `threshold` | `number` | `indicatorHeight` | Trang phải bị kéo bao xa, tính bằng pixel, để thả ra là làm mới. |
| `maxPull` | `number` | 2,5 lần `threshold` | Trang đi xuống xa nhất bao nhiêu. |
| `indicatorHeight` | `number` | 2,25 lần vòng chấm (gấp đôi cỡ chữ `typography.sm`) | Chiều cao của chỉ báo: nơi trang được giữ trong lúc làm mới. |
| `disabled` | `boolean` | `false` | Không cú kéo nào bắt đầu; `refresh()` và `refreshing` vẫn hiện nó. |
| `indicator` | `(state) => Element` | | Vẽ chỉ báo của riêng bạn trong một box cao `indicatorHeight` phía trên trang (xem [trang base](/base/pull-to-refresh#chỉ-báo-của-riêng-bạn)). |
| `labels` | `{ pull?, release?, refreshing? }` | Tiếng Anh | Chữ cho từng giai đoạn, đọc tại nơi vẽ. |
| `color` | `Color` | `colors.foreground` | Màu các chấm. |
| `showLabel` | `boolean` | `true` | Hiện chữ bên cạnh các chấm. |
| `onPhaseChange` | `(phase) => void` | | Được gọi với mỗi giai đoạn mới: `idle`, `pull`, `armed`, `refreshing`, `settle`. |
| `control` | `(control) => void` | | Đưa ra `{ refresh() }`. Chỉ đọc một lần. |
| `width`, `height` | `number` | của stage | Box bao quanh trang; nó cắt phần cú kéo di chuyển. |

## Trạng thái

| Trạng thái | Hiển thị |
| --- | --- |
| idle | Không có gì hiện; trang ở đúng chỗ. |
| `pull` | Trang theo ngón tay 1:1 lúc đầu, rồi ít dần (không bao giờ quá `maxPull`); vòng chấm phía trên sáng một chấm cho mỗi phần tám đường đến ngưỡng, kèm "Pull to refresh". |
| `armed` | Mọi chấm đều sáng, "Release to refresh". |
| `refreshing` | Trang được giữ ở `indicatorHeight`; các chấm đuổi nhau như của [Spinner](/components/spinner), "Refreshing…". |
| `settle` | Trang bật về chỗ cũ, mỗi khung hình gần hơn, không vọt quá. |
| giảm chuyển động | Trang đến chỗ giữ hoặc chỗ cũ ngay lập tức; cú kéo vẫn theo ngón tay. |

## Focus và phím remote

Nó không nhận focus và không nhận phím: các danh sách của trang vẫn giữ remote, và cú kéo không bao giờ di chuyển focus. Remote không kéo được; hãy gọi `refresh()` từ một phím hoặc một nút của riêng bạn.

## Chuột và con trỏ

Khi [usePointer](/base/pointer) đang chạy và extension được bật, một lần nhấn ở bất kỳ đâu trong box (trên một thẻ, một nút, giữa chúng) rồi di chuyển xuống trong khi mọi danh sách dọc bên dưới đang ở đầu là một cú kéo: nó không nhấn gì và không danh sách nào cuộn. Kéo lên, kéo ngang (một rail sẽ được kéo), hoặc kéo từ một danh sách đã cuộn xuống thì cuộn như trước. Với `pullToRefresh({ input: "touch" })` chỉ ngón tay hoặc bút mới kéo được; chuột kéo như trước. Chuột hiện `grabbing` trong lúc kéo.

## Cảm ứng

Cú kéo của ngón tay bắt đầu khi vượt qua ngưỡng kéo (10 pixel CSS), chủ yếu hướng xuống. Trang di chuyển mỗi khung hình một lần, đến chỗ ngón tay vừa ở một chút trước, như một danh sách bị kéo, nên nó di chuyển đều trên điện thoại. Ngón tay đi ngược lên quá chỗ bắt đầu thì kết thúc cú kéo và cuộn tiếp trang từ đó. Ngón tay thứ hai kết thúc cú kéo mà không làm mới, trình duyệt lấy mất lần chạm cũng vậy. Không còn hiệu ứng nhấn nào trên thẻ nơi ngón tay bắt đầu.

## Trợ năng

- "Refreshing…" (`labels.refreshing`) được đọc khi một lần làm mới bắt đầu, từ cú kéo hoặc `refresh()`.
- Khi `onRefresh` xong, hãy thông báo nội dung mới hoặc chuyển focus đến nó.
- Hãy có một phím hoặc một nút gọi `refresh()`: remote, bàn phím và công tắc không kéo được.

## Adapter

Nó cần extension `pullToRefresh` của adapter (`@tv-ui/adapter-solidtv/pull-to-refresh`, `@tv-ui/adapter-viestack/pull-to-refresh`; `HostAdapter.pullTarget`); không có nó thì không gì kéo được và `refresh()` vẫn hoạt động. Thêm nó sau `scroll` và `dragScroll`. Nó hoạt động như nhau trên cả hai adapter, có hay không có `overscroll`, và giữ phần đầu trang của overscroll dù chúng được thêm theo thứ tự nào.

## Theme token

`colors.foreground` (các chấm), `mutedForeground` (nhãn); `typography.fontFamily`, `sm` (nhãn, và cỡ vòng chấm: gấp đôi cỡ chữ của nó); `spacing.sm` (giữa vòng chấm và nhãn); `motion.reduced`.
