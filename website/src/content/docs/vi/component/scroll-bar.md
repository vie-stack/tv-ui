---
title: Scroll Bar
description: Thanh cuộn tự chọn, vẽ trong ứng dụng, cho các danh sách mà chuột cuộn trên máy tính hoặc với remote có con trỏ.
group: Component
order: 24
---

`ScrollBar` vẽ một thanh cuộn cho một [List](/components/list) ngay trong canvas của ứng dụng: một rãnh dọc theo viewport của danh sách và một con chạy dài bằng phần nội dung đang hiện, nằm ở vị trí tương ứng với quãng danh sách đã cuộn. Chuột kéo con chạy, một cú click trên rãnh lật một trang, còn con lăn hoặc bàn di chuột cuộn danh sách theo từng điểm ảnh. Nó dành cho các ứng dụng chạy cả trên trình duyệt máy tính hoặc với remote có con trỏ: thanh hiện khi con trỏ đang được dùng và ẩn sau một phím remote, nên một TV chỉ điều khiển bằng remote sẽ không bao giờ thấy nó. Đây là [Scroll Bar](/base/scroll-bar) của base với giao diện của theme.

Nó là tính năng tự chọn: nằm trong subpath riêng, và ứng dụng không import nó thì không mang theo chút mã nào của nó.

## Import

```tsx
import {
  ScrollBar,
  ScrollBarProvider,
  scrollBar,
} from "@tv-ui/component/scroll-bar";
```

Nó cần extension `scroll` của adapter. Với `@tv-ui/adapter-solidtv`:

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { scroll } from "@tv-ui/adapter-solidtv/scroll";

const { render } = createRendererWith([scroll]);
```

## Cách dùng

Đưa cho thanh node của danh sách (từ `ref` của nó) và vị trí của thanh: một thanh dọc ở cạnh phải của hộp mà danh sách cuộn bên trong, cao bằng hộp đó. Di chuột lên danh sách, hoặc lăn con lăn:

<tv-preview name="component/scroll-bar/usage"></tv-preview>

```tsx
const [list, setList] = createSignal<HostNode>();

<Box width={900} height={560} clip>
  <List ref={setList} orientation="vertical" gap={8} autofocus>
    {settings.map((label) => (
      <Switch label={label} width={840} justify="space-between" />
    ))}
  </List>
  <ScrollBar target={list} x={884} height={560} show="always" />
</Box>;
```

Danh sách vẫn cuộn theo focus như trước: remote không bao giờ tới được thanh. Thanh đi theo danh sách dù nó di chuyển bằng cách nào: theo focus, bằng con lăn hay bằng cách kéo.

### Một hàng

`orientation="horizontal"` đặt thanh dưới một hàng. Không có `width`, thanh dài bằng viewport của hàng:

<tv-preview name="component/scroll-bar/row"></tv-preview>

```tsx
const [row, setRow] = createSignal<HostNode>();

<Box width={1400} height={140}>
  <List ref={setRow} autofocus>
    {episodes.map((episode) => (
      <Button>{episode.title}</Button>
    ))}
  </List>
  <ScrollBar
    target={row}
    orientation="horizontal"
    y={100}
    width={1400}
    show="always"
  />
</Box>;
```

### Chỉ khi có con trỏ

Mặc định (`show="pointer"`), thanh hiện khi chuột di chuyển hoặc con lăn quay, và mờ đi ở phím remote kế tiếp. Bấm một phím mũi tên ở đây, rồi di chuột:

<tv-preview name="component/scroll-bar/pointer"></tv-preview>

```tsx
<ScrollBar target={list} x={884} height={560} />;
```

`show="scroll"` chỉ hiện thanh khi danh sách đang di chuyển (và thêm `hideDelay` mili giây sau đó, mặc định 1000) hoặc khi con trỏ nằm trên thanh, kể cả khi remote cuộn. `show="always"` luôn hiện. Không chế độ nào vẽ thanh khi mọi thứ đều vừa.

### Trong một block

Các block cuộn một danh sách nhận prop `scrollBar`: [ContentRail](/blocks/rail), [ContinueWatchingRail](/blocks/continue-watching), [CardGrid](/blocks/grid), [EpisodeList](/blocks/episodes) và [SettingsList](/blocks/settings-list). Truyền `scrollBar()`: block tự đặt thanh vào chỗ, đè lên cạnh phải của danh sách dọc. Mặc định một hàng (một rail) không vẽ thanh: nó vẫn nhận con lăn kèm Shift, cú vuốt ngang và remote. `scrollBar({ horizontal: true })` vẽ một thanh dưới các thẻ của nó. Block chỉ biết kiểu của prop, nên block không có thanh thì không mang theo mã của thanh.

```tsx
const bar = scrollBar({ horizontal: true });

<ContentRail
  title="Trending now"
  width={1856}
  items={titles}
  scrollBar={bar}
/>;
```

`scrollBar(options)` nhận mọi prop của `ScrollBar` trừ `target`, `orientation`, `x`, `y`, `width` và `height`, thêm `placement`. Tính năng này là một hàm của một slot (danh sách, hướng của nó và viewport của nó trong container), và màn hình của bạn cũng có thể gọi nó:

<tv-preview name="component/scroll-bar/feature"></tv-preview>

```tsx
const bar = scrollBar({ show: "always" });
const [list, setList] = createSignal<HostNode>();

<Box width={900} height={560} clip>
  <List ref={setList} orientation="vertical" gap={8} autofocus>
    {settings.map((label) => (
      <Button width={840}>{label}</Button>
    ))}
  </List>
  {bar({
    target: list,
    orientation: "vertical",
    x: 0,
    y: 0,
    width: 900,
    height: 560,
  })}
</Box>;
```

### Tắt tất cả

`ScrollBarProvider` là công tắc chung cho cả ứng dụng (và giữ [thanh mặc định](#mọi-màn-hình-cuộn-được-theo-mặc-định)): mọi thanh bên dưới nó chỉ được vẽ khi `enabled` bật, và nó theo thay đổi ngay lập tức, nên một tùy chọn "Hiện thanh cuộn" có thể bật tắt nó. Khi tắt, không thanh nào được vẽ và không thanh nào nhận con trỏ; con lăn và bàn di chuột vẫn cuộn.

```tsx
import { ScrollBarProvider } from "@tv-ui/component/scroll-bar";

const [showBars, setShowBars] = createSignal(true);

<ScrollBarProvider enabled={showBars()}>
  <App />
</ScrollBarProvider>;
```

Không có provider thì các thanh đều bật.

### Mọi màn hình cuộn được theo mặc định

Đưa thanh cuộn của ứng dụng một lần, qua `bar` của provider, và mọi block bên dưới sẽ vẽ nó cho list của mình khi không có `scrollBar` riêng: trang của một tựa phim ([Title Detail](/blocks/title-detail)), một lưới hoặc một danh sách cài đặt có `height`, kết quả tìm kiếm, và các hàng phim, danh sách tập (nhận con lăn và thao tác vuốt, không vẽ thanh). Khi đó mỗi màn hình cao hơn cửa sổ cuộn như một trang bằng con lăn, thanh cuộn, kéo và vuốt; các phím vẫn di chuyển focus và trang đi theo nó; một trang vừa khung thì không xê dịch. Màn hình của riêng bạn đọc cùng thanh đó bằng `useScrollBar()` từ `@tv-ui/component` và vẽ nó cho list trang của mình:

```tsx
const touchScreen =
  navigator.maxTouchPoints > 0 || matchMedia("(any-pointer: coarse)").matches;
const bars = desktop
  ? scrollBar({ drag: true })
  : touchScreen
    ? scrollBar({ drag: true, show: "scroll" })
    : undefined;

<ScrollBarProvider bar={bars}>
  <App />
</ScrollBarProvider>;

// Trong một màn hình: list trang và thanh của ứng dụng.
const bar = useScrollBar();
const [page, setPage] = createSignal<HostNode>();

<Box width={stage.width} height={stage.height}>
  <List
    ref={setPage}
    orientation="vertical"
    padding={[0, 0, 64, 0]}
    scroll="edge"
  >
    {rows}
  </List>
  {bar()?.({
    target: page,
    orientation: "vertical",
    x: 0,
    y: 0,
    width: stage.width,
    height: stage.height,
  })}
</Box>;
```

Một list trang ở đầu màn hình nhận khoảng lề hai bên của màn hình (`spacing.xl`, 64) làm padding cuối: khi cuộn tới cuối bằng bất kỳ cách nào, dưới hàng cuối của nó còn đúng khoảng trống như hai bên.

`scrollBar` riêng của một block thắng thanh mặc định. Một lưới dọc hoặc danh sách cài đặt không có `height` thì không nhận thanh mặc định: nó không tự cuộn, trang bao quanh nó cuộn.

### Chỉ trên máy tính hoặc màn hình cảm ứng

Một ứng dụng TV cũng chạy trên trình duyệt máy tính, hoặc trên điện thoại, máy tính bảng hay laptop có màn hình cảm ứng, chỉ đưa thanh cuộn ở đó, như [ứng dụng OTT](/blocks/ott-demo). Nhận ra màn hình cảm ứng qua khả năng của thiết bị (`navigator.maxTouchPoints`, `any-pointer: coarse`), không bao giờ qua user agent hay kích thước; một laptop có cả chuột và màn hình cảm ứng nhận cả hai. Trên TV `bars` là undefined: provider không thêm gì, và mọi block vẽ đúng như khi không có nó.

```tsx
const tv = /Web0S|Tizen|SMART-TV/i.test(navigator.userAgent);
const desktop = !tv && matchMedia("(hover: hover) and (pointer: fine)").matches;

export const bars = desktop ? scrollBar() : undefined;

<ContentRail items={titles} width={1856} scrollBar={bars} />;
```

### Remote đi tiếp từ đâu sau con trỏ

Sau khi chuột, một lần kéo hay một lần vuốt đã cuộn một danh sách, focus của remote có thể đang khuất. Phím mũi tên vẫn đi tiếp từ nó, như thể nó đang hiện: **Down** từ một thẻ mà hàng của nó đã bị cuộn khỏi màn hình sẽ focus hàng bên dưới, và **Right** từ một thẻ đã bị cuộn ra khỏi hàng của nó sẽ focus thẻ kế bên, mỗi mục được cuộn vào tầm nhìn đúng chỗ các phím mũi tên lẽ ra để nó. Không có gì cuộn ngược lại trước, và chỉ cần một phím. Một phím đi vào danh sách khác mà con trỏ đã cuộn (Down vào một hàng đã bị cuộn ngang) sẽ focus mục danh sách đó còn nhớ và cuộn nó về đúng chỗ. **OK** trên một mục có focus đang khuất sẽ đưa nó trở lại tầm nhìn và không nhấn gì, để thứ bạn nhấn là thứ bạn thấy; một phím mũi tên không còn chỗ để đi cũng làm vậy. Focus không bao giờ bị khuất.

Ứng dụng có thể chọn để remote đi tiếp từ thứ đang hiện, bằng phần mở rộng `nearestVisible` của adapter, đặt sau `scroll` (ứng dụng dựng trên `@tv-ui/app` có sẵn nó theo mặc định). Nó đổi ba điều, và trong cả ba trường hợp không có gì cuộn ngược lại:

- **Một phím đi vào danh sách mà con trỏ đã cuộn** sẽ rơi vào mục hiện trọn vẹn gần focus nó đi ra nhất (cùng cột, nếu không thì mục gần vùng nhìn nhất), và danh sách đó không cuộn.
- **Một phím mũi tên từ một hàng mà con trỏ đã cuộn khuất.** Khi con lăn, thanh cuộn, một lần kéo hay một lần vuốt đã cuộn một trang, một lưới hay bất kỳ danh sách dọc nào khiến hàng đang có focus không còn hiện trọn vẹn, phím mũi tên kế tiếp sẽ focus một hàng đang hiện trọn vẹn, và trang đứng yên ở chỗ con trỏ để lại:

| Hàng có focus đang ở | Phím | Focus đi tới |
| --- | --- | --- |
| phía trên vùng nhìn | **Down** hoặc **Up** | hàng hiện trọn vẹn đầu tiên, ở trên cùng |
| phía dưới vùng nhìn | **Up** hoặc **Down** | hàng hiện trọn vẹn cuối cùng, ở dưới cùng |
| phía trên hoặc dưới | **Left** hoặc **Right** | cùng hàng như với Up và Down: hàng gần hàng cũ nhất |

Một hàng chỉ được tính là đang hiện khi các mục của nó hiện trọn vẹn: một hàng bị mép trên hay mép dưới cắt sẽ bị bỏ qua để lấy hàng kế tiếp vào trong. Một phím chỉ ra xa vùng nhìn (Up khi hàng có focus ở phía trên) cũng rơi vào hàng gần hàng cũ nhất, không vào một hàng đang khuất: vòng focus luôn hiện ở chỗ bạn thấy được, gần chỗ bạn rời nó nhất, và lần nhấn sau đi tiếp từ đó. Trong hàng đó, focus đi tới chỗ một phím đi vào hàng sẽ rơi vào nếu mục đó hiện trọn vẹn (lưới giữ cột của focus, thanh tab giữ tab đang chọn, nên mùa phim đang hiện không đổi), nếu không thì tới mục hiện trọn vẹn gần cột của focus cũ nhất (một hàng mà con trỏ đã cuộn ngang). Một lưới dài đã tạo mọi hàng đang hiện, nên những hàng nó chưa tạo không bao giờ được xét.

- **Một phím mũi tên dọc theo danh sách mà con trỏ đã cuộn focus ra ngoài.** Khi con lăn, thanh cuộn, một lần kéo hay một lần vuốt đã cuộn hàng đang giữ focus (hay bất kỳ danh sách nào, theo chiều của chính nó) khiến thẻ có focus không còn hiện trọn vẹn, phím mũi tên kế tiếp dọc theo danh sách đó (**Left** hoặc **Right** trong một hàng) sẽ rơi vào thẻ hiện trọn vẹn gần nó nhất, và hàng đứng yên ở chỗ con trỏ để lại:

| Thẻ có focus đang ở | Phím | Focus đi tới |
| --- | --- | --- |
| trước đầu vùng nhìn | **Left** hoặc **Right** | thẻ hiện trọn vẹn đầu tiên |
| sau cuối vùng nhìn | **Left** hoặc **Right** | thẻ hiện trọn vẹn cuối cùng |

Lần nhấn đầu chỉ đặt focus xuống: nó đặt vòng focus lên một thẻ bạn đang thấy và không đi xa hơn, nên bạn không bao giờ bị nhảy qua thứ đang hiện trên màn hình, và lần nhấn sau đi tiếp từ đó. **Up** và **Down** vẫn rời hàng như mọi khi. Một hàng mà thẻ có focus vẫn hiện trọn vẹn thì các phím vẫn chạy như trước.

Một danh sách có focus cố định (`fixedFocus`) giữ focus ở một chỗ, nên trong cả ba trường hợp nó lấy thẻ (hay hàng) hiện trọn vẹn gần chỗ đó nhất: danh sách khi đó chỉ dịch vài pixel để đặt thẻ đúng vào chỗ, và focus mask trượt tới đó, không nhảy qua nhảy lại. Với `scrollPastEnd`, một hàng mà con lăn đã cuộn tới tận cuối sẽ rơi vào thẻ cuối cùng, đã nằm sẵn ở chỗ đó.

Khi không có hàng nào hiện trọn vẹn, cách mặc định được giữ: phím đi một bước từ focus và cuộn tới đó, như trong một hàng không có thẻ nào hiện trọn vẹn. Khi focus đã trở lại, các phím mũi tên di chuyển và cuộn như mọi khi. Với `focusVisible` của adapter, vòng focus bị ẩn dưới con trỏ sẽ hiện lại trên hàng mà phím rơi vào, ngay trong lần nhấn đó.

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { scroll } from "@tv-ui/adapter-solidtv/scroll";
import { nearestVisible } from "@tv-ui/adapter-solidtv/focus-entry";

const { render } = createRendererWith([scroll, nearestVisible]);
```

Nó chỉ chạy ở phím đầu tiên sau một lần con trỏ cuộn, và ứng dụng không import nó thì không phải mang nó theo. Một TV không có con trỏ không chạy phần nào của nó. Dù theo cách nào, hover cũng không bao giờ dời focus.

## Con lăn và bàn di chuột

Khi danh sách có thanh cuộn, con lăn và bàn di chuột cuộn danh sách đó theo từng điểm ảnh, như một trang web, thay vì chuyển focus từng bước:

- Một nấc con lăn chuột chuyển động mượt trong 200 ms; dòng và trang (`deltaMode` 1 và 2) được đổi sang điểm ảnh trước. Các nấc tới khi danh sách còn đang di chuyển được cộng dồn.
- Delta của bàn di chuột được bám theo ngay khi tới, kể cả quán tính của nền tảng. Danh sách di chuyển một lần mỗi khung hình, tới chỗ mà mọi sự kiện của khung hình đó cộng lại.
- Danh sách dọc nhận con lăn lên xuống. Một hàng nhận cú vuốt ngang, hoặc con lăn khi giữ Shift.
- Danh sách trong cùng dưới con trỏ nhận một cử chỉ trước (một hàng trong một trang nhận cú vuốt ngang, trang nhận con lăn lên xuống) và giữ nó tới khi cử chỉ kết thúc. Ở cuối, nó dừng lại, không giật; cử chỉ kế tiếp chuyển sang danh sách bao quanh.
- Điểm cuối là nơi phím điều khiển tự cuộn tới: mục cuối hiện trọn, sau nó là hai lần khoảng `gap` của danh sách (không có gì khi danh sách nằm trong một hộp `clip`, mép hộp là điểm cuối). Khi đó con trượt chạm cuối rãnh.
- Khi con trỏ đang cuộn, focus giữ nguyên chỗ. Phím mũi tên đầu tiên sau đó đi tiếp từ focus, dù nó có đang hiện hay không, và cuộn mục nó rơi vào vào tầm nhìn; **OK** trên một mục có focus đang khuất đưa nó trở lại tầm nhìn một cách mượt mà, và không làm gì khác.
- Khi giảm chuyển động (cài đặt của nền tảng, hoặc `motion.reduced` của theme), các nấc, các trang và lần đưa trở lại đó nhảy thẳng thay vì chuyển động mượt.

`wheel={false}` để con lăn lại cho các danh sách, khi đó chúng chuyển focus từng bước như các phím mũi tên.

## Kéo để cuộn

`drag` cho con trỏ nắm lấy danh sách và kéo nó, như một carousel trên trang web. Mặc định nó tắt. Bật nó cho một app desktop, cùng extension `dragScroll` của adapter đặt sau `scroll`:

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { scroll } from "@tv-ui/adapter-solidtv/scroll";
import { dragScroll } from "@tv-ui/adapter-solidtv/drag-scroll";

const { render } = createRendererWith([scroll, dragScroll]);
const bars = scrollBar({ drag: true });

<ContentRail items={titles} width={1856} scrollBar={bars} />;
```

- Nhấn lên danh sách rồi di chuyển: khi con trỏ đã đi quá 6 pixel, đó là một lần kéo. Nội dung bám theo con trỏ 1:1, không gì bị nhấn và focus không dời đi; con trỏ hiện `grabbing`. Một lần nhấn di chuyển ít hơn vẫn click như trước. Trước khi nhấn, con trỏ là `pointer` trên một mục (click sẽ bấm nó) và `grab` trên phần còn lại của danh sách.
- Thả ra khi đang di chuyển: danh sách trôi tiếp và chậm dần (tốc độ lấy từ 100 ms cuối, giảm theo hàm mũ), tới cuối thì tốc độ giảm đều về 0 nên không bao giờ dừng khựng giữa chừng, và dừng đúng một pixel nguyên, hoặc ở đầu mà nó chạm tới, không vượt qua. Mỗi khung hình của đoạn trôi đi ít hơn khung trước một chút. Một lần nhấn khi nó đang trôi làm nó dừng tại đó và không nhấn gì.
- `drag: { snap: true }` trượt mượt về đầu mục gần nhất khi thả, thay vì trôi.
- Một lần kéo đi qua cùng cơ chế cuộn với con lăn: nó dừng ở cùng điểm cuối, và con lăn cùng các phím mũi tên đi tiếp từ chỗ lần kéo để lại danh sách (một phím mũi tên đi tiếp từ focus, và mục nó rơi vào được cuộn vào tầm nhìn).
- Kéo ngang thì kéo hàng trong cùng dưới chỗ nhấn; kéo lên xuống thì kéo danh sách dọc trong cùng (một rail trong một trang kéo ngang, trang kéo lên xuống).
- Ngón tay hoặc bút kéo theo cùng cách. Lần nhấn bằng ngón tay thành một lần kéo khi đi quá 10 pixel CSS (`TOUCH_SLOP`), bất kể tỉ lệ của stage, nên một cú chạm hơi rung vẫn là một lần nhấn; cú vuốt của ngón tay trôi xa hơn, như cách điện thoại tự cuộn (`TOUCH_INERTIA_TIME`, 500 ms: mỗi mili giây còn 0,998 tốc độ). Tốc độ cú vuốt tính từ chỗ ngón tay chạm xuống tới chỗ nó nhấc lên, nên một cú hất nhanh mà điện thoại đang bận giao thành một lần di chuyển duy nhất vẫn trôi tiếp. Các lần chạm của điện thoại không đến đúng nhịp khung hình (hai lần trong một khung, không lần nào ở khung sau), nên danh sách theo ngón tay không nhảy tới từng lần: mỗi khung nó đi tới chỗ ngón tay ở cách đó một khoảng giữa hai lần chạm (`resample` trong `@tv-ui/core`, tối đa `RESAMPLE_DELAY`, 34 ms), mỗi khung một bước đều; cú trôi sau đó bù lại độ trễ nhỏ ấy. Mỗi lần chạm được tính theo lúc trình duyệt tạo ra nó (`timeStamp` của sự kiện, `eventTime`), không theo lúc trang nhận được: điện thoại giữ lại các lần chạm tạo ra trong một khung hình dài (khi tải lên một ảnh lớn) rồi giao chúng cùng lúc sau khung đó, và danh sách khi ấy đọc lùi xa hơn đúng chừng ấy (thêm tối đa `RESAMPLE_LATE`, 67 ms), nên vẫn đi một bước đều mỗi khung thay vì đứng yên rồi nhảy. Kéo bằng chuột cũng đi như vậy, mỗi khung một lần: trình duyệt trên máy tính có thể giao các lần di chuột không đúng nhịp khung hình, và một danh sách đi theo từng lần sẽ đứng yên ở mỗi khung xen kẽ và bị rung. Khi một ngón tay đang kéo danh sách, trang bên dưới không bị cuộn theo.
- Khi giảm chuyển động, lúc thả ra danh sách không trôi tiếp.
- **Mọi danh sách đều kéo được, có hay không có thanh cuộn.** Với `dragScroll`, nhấn và kéo cuộn bất kỳ danh sách nào có các mục dài quá chỗ nó hiện: một hàng chip hay tab, một rail, một cột, một [List](/components/list) thường không có thanh cuộn. `drag` của một thanh cuộn cho cú kéo đi qua thanh đó (cú kéo, con lăn và thanh cuộn dùng chung một vị trí cuộn) và thêm `snap`; không có thanh thì cú kéo dời danh sách trực tiếp, với cùng cảm giác: nội dung theo con trỏ tới từng phần pixel, trôi tiếp và dừng ở chỗ các phím dừng, và lúc thả không click gì.
- **Click hay chạm lên một mục bị danh sách che mất một phần** focus nó ở chỗ đang hiện và không cuộn gì: danh sách đứng yên ở chỗ con trỏ để nó. Trong danh sách mà app đặt `selected` (chip thể loại hay bộ lọc), cú nhấn là chọn, và mục được chọn được đưa vào tầm nhìn. Xem [List: chuột và con trỏ](/base/list#chuột-và-con-trỏ).

Không phần nào của nó chạy trên một TV dùng remote: nó chỉ nghe con trỏ, và một app không import `dragScroll` không mang theo chút code nào của nó. Con lăn hoặc một phím remote dừng đoạn trôi.

## Cảm ứng: điện thoại và máy tính bảng

Trên điện thoại hoặc máy tính bảng, thêm extension `touch` của adapter sau `scroll` và `dragScroll`, và bật `drag` cho các thanh cuộn. Khi đó ngón tay điều khiển app như điều khiển một app native:

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { scroll } from "@tv-ui/adapter-solidtv/scroll";
import { dragScroll } from "@tv-ui/adapter-solidtv/drag-scroll";
import { touch } from "@tv-ui/adapter-solidtv/touch";

const { render } = createRendererWith([scroll, dragScroll, touch]);
// A phone's bars show only while their list scrolls.
const bars = scrollBar({ drag: true, show: "scroll" });
```

- **Vuốt để cuộn.** Vuốt lên xuống cuộn danh sách dọc trong cùng dưới ngón tay (màn hình), vuốt ngang cuộn hàng trong cùng (một rail). Trục được chọn khi ngón tay đi quá ngưỡng, và chỉ là trục ngang khi ngón tay rõ ràng đi ngang (`VERTICAL_BIAS`, xa gấp 1,5 lần so với lên xuống), vì ngón cái vuốt lên theo một đường cong có vài pixel đầu đi ngang; nơi không có gì cuộn theo trục đó, cú vuốt chờ trục còn lại. Trục giữ nguyên suốt cú vuốt: một cú vuốt dọc bắt đầu trên một rail cuộn màn hình, và rail không trôi ngang khi màn hình đang cuộn.
- **Thả tay thì trôi tiếp** và chậm dần như cách điện thoại tự cuộn, rồi dừng ở cuối danh sách, đúng điểm cuối mà remote và con lăn dừng. Chạm vào lúc đang trôi làm nó dừng tại đó và không nhấn gì.
- **Chạm để nhấn** vào thứ nằm dưới ngón tay và đưa focus tới nó, như một cú click, mà không hiện kiểu hover: các sự kiện chuột mà trình duyệt gửi sau một cú chạm bị bỏ trước khi tới hover, nên chỉ chuột thật mới hiện `$hover` và đổi hình con trỏ (kéo bằng ngón tay cũng không hiện `grabbing`). Một lần nhấn đi quá 10 pixel CSS (`TOUCH_SLOP`) là một cú vuốt, không nhấn gì và không dời focus, dù có danh sách nào cuộn theo hay không.
- **Cú chạm với tới cả control nhỏ.** Ngón tay phủ nhiều hơn một pixel: một cú chạm không trúng thứ gì nhấn được sẽ nhấn control đang bật gần nó nhất trong vòng 12 pixel CSS (`TOUCH_REACH`, từ `@tv-ui/core`), trong lớp mà nó chạm vào (khung của một dialog, hoặc app; không bao giờ xuyên qua lớp phủ của dialog). Nhờ vậy một icon 24 pixel nhận cú chạm trên 48 pixel, và các control có thể giữ gọn trên điện thoại mà vẫn vừa một ngón tay. Giữa hai control, cái gần hơn thắng; chạm trúng một control thì luôn là của control đó, chạm vào một control đang tắt (hoặc gần một control đang tắt hơn mọi control khác) thì không nhấn gì, và cú click chuột không bao giờ với tới.
- **Canvas nhận mọi cử chỉ** (`touch-action: none`): trang không bị kéo, không phóng to bằng hai ngón hay chạm đúp, không kéo để tải lại. Nhấn giữ không mở menu của trình duyệt và không bôi chọn chữ.

Không phần nào của nó chạy cho tới khi một ngón tay chạm màn hình, và một app không import `touch` không mang theo chút code nào của nó. Với `@tv-ui/adapter-solidtv`, app cũng giữ cho trang không cuộn (một `body` cố định) và chọn kích thước stage hợp với điện thoại; [app OTT](/apps/ott) có cả hai.

## Props

Mọi prop của [Scroll Bar base](/base/scroll-bar#props) trừ `track`, `thumb`, `thumbActive` và `thumbPressed`, vốn lấy từ theme. Các prop của base:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `target` | `HostNode \| (() => HostNode \| undefined) \| undefined` | bắt buộc | List mà thanh đi theo và cuộn, từ `ref` của nó. Một hàm được đọc trong phạm vi phản ứng, nên thanh có thể có trước khi danh sách được mount. |
| `orientation` | `"vertical" \| "horizontal"` | `"vertical"` | Hướng của danh sách. Đọc một lần. |
| `show` | `"pointer" \| "scroll" \| "always" \| "never"` | `"pointer"` | Khi nào thanh hiện. `never` không vẽ gì, và con lăn vẫn cuộn. Không bao giờ hiện khi mọi thứ đều vừa. |
| `hideDelay` | `number` | `1000` | Số mili giây thanh còn hiện sau khi danh sách dừng, với `show="scroll"`. |
| `thickness` | `number` | `scrollBar.thickness`, nếu không có thì 5 | Độ dày của rãnh và con chạy. |
| `hoverThickness` | `number` | `scrollBar.hoverThickness`, nếu không có thì `thickness` | Độ dày khi con trỏ nằm trên thanh hoặc đang kéo nó. Mặc định thanh không dày lên. |
| `hitThickness` | `number` | `scrollBar.hitThickness`, nếu không có thì 16 | Bề rộng (hoặc chiều cao) của thanh với con trỏ: một dải rộng hơn thanh được vẽ, để chuột dễ tìm thấy. |
| `minThumb` | `number` | `scrollBar.minThumb`, nếu không có thì 48 | Độ dài ngắn nhất của con chạy. |
| `motion` | `Motion` | `motion.duration`, `motion.easing` | Cách thanh mờ dần. Không có khi giảm chuyển động. |
| `wheel` | `boolean` | `true` | Con lăn và bàn di chuột cuộn danh sách khi con trỏ nằm trên nó. Đọc một lần. |
| `drag` | `boolean \| { snap?: boolean }` | `false` | Nhấn và kéo để cuộn danh sách (cần `dragScroll` của adapter); `snap` dừng đúng một mục. Xem [Kéo để cuộn](#kéo-để-cuộn). Đọc một lần. |
| `onScroll` | `(offset: number) => void` | | Được gọi với offset mà thanh đã cuộn danh sách tới. |
| `x`, `y` | `number` | | Vị trí của thanh. |
| `width`, `height` | `number` | | Với thanh dọc, `height` là chiều dài (mặc định: viewport của danh sách) và `width` là bề rộng (mặc định `hitThickness`); với một hàng thì ngược lại. |

`scrollBar(options)` nhận cùng các prop trừ `target`, `orientation`, `x`, `y`, `width` và `height`, thêm:

| Tùy chọn | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `placement` | `"inside" \| "outside"` | `"inside"` cho danh sách dọc, `"outside"` cho một hàng | `inside` vẽ thanh đè lên cạnh xa của viewport, `outside` vẽ ngay bên ngoài nó (dưới các thẻ của một hàng). |
| `horizontal` | `boolean` | `false` | Vẽ cả thanh cho một hàng (một rail). Khi tắt, hàng không có thanh và vẫn nhận con lăn kèm Shift và cú vuốt ngang. |

`ScrollBarProvider` nhận:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | Có vẽ các thanh bên dưới hay không. Khi tắt, không thanh nào được vẽ và không thanh nào nhận con trỏ; con lăn, kéo và vuốt vẫn cuộn. |
| `bar` | `ScrollBarFeature` | | Thanh mặc định của mọi block bên dưới không có `scrollBar` riêng; `useScrollBar()` đọc nó trong một màn hình của ứng dụng. Bỏ trống trên TV. Chỉ đọc một lần. Xem [Mọi màn hình cuộn được theo mặc định](#mọi-màn-hình-cuộn-được-theo-mặc-định). |

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| Ẩn | `alpha` 0: ở chế độ phím với `show="pointer"`, khi danh sách đứng yên với `show="scroll"`, hoặc khi mọi thứ đều vừa. |
| Hiện | Rãnh `colors.muted` và con chạy `colors.mutedForeground`, dày `thickness`, sát cạnh xa. |
| Hover | Con chạy chuyển sang `colors.foreground` (`scrollBar.thumbActive`); rãnh và con chạy giữ nguyên kích thước. |
| Kéo | Con chạy vẫn là `colors.foreground` (`scrollBar.thumbPressed`, nếu không có thì `thumbActive`); vẫn giữ nguyên kích thước. |

Việc mờ dần dùng `motion.duration` và `motion.easing`.

## Focus và phím remote

Thanh không nhận focus và không nhận phím: remote cuộn danh sách bằng cách di chuyển focus, như trước. Sau khi con trỏ đã cuộn một danh sách, phím **Up**, **Down**, **Left** hoặc **Right** kế tiếp đi tiếp từ focus như thể nó đang hiện, và mục nó rơi vào được cuộn về đúng chỗ; **OK** trên một mục có focus đang khuất đưa nó trở lại tầm nhìn thay vì nhấn nó. Cả hai đều ẩn thanh. Với `nearestVisible` của adapter, một phím đi vào danh sách mà con trỏ đã cuộn sẽ focus thứ đang hiện ở đó, một phím mũi tên từ một hàng đã bị cuộn khuất sẽ focus hàng gần nhất đang hiện, và một phím mũi tên dọc theo hàng mà con trỏ đã cuộn focus ra ngoài sẽ rơi vào thẻ gần nhất đang hiện (xem [Remote đi tiếp từ đâu sau con trỏ](#remote-đi-tiếp-từ-đâu-sau-con-trỏ)).

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy:

- **Hover** trên dải 16 pixel của thanh làm con chạy chuyển sang `colors.foreground` và hiện con trỏ `pointer`; thanh không dày lên. Nó không chuyển focus tới thứ nằm bên dưới.
- **Kéo** con chạy: danh sách đi theo, theo tỉ lệ chiều dài nội dung trên khoảng mà con chạy có thể di chuyển.
- **Click** vào rãnh trước hoặc sau con chạy: danh sách lật một trang theo hướng đó, bằng 90% viewport, chuyển động mượt. Cú click không nhấn thứ nằm dưới thanh.
- **Con lăn** và **bàn di chuột**: xem [Con lăn và bàn di chuột](#con-lăn-và-bàn-di-chuột).
- **Nhấn và kéo** chính danh sách, với `drag`: xem [Kéo để cuộn](#kéo-để-cuộn).

## Trợ năng

Thanh không nói gì và không bao giờ có focus: trình đọc màn hình đi theo focus, thứ mà remote di chuyển từng mục một. Các mục của danh sách vẫn tự đọc nhãn của mình như trước.

## Adapter

Nó cần `scroll` không bắt buộc của adapter (xem [Host components](/base/host#cuộn)). Với `@tv-ui/adapter-solidtv`, nó đến từ `@tv-ui/adapter-solidtv/scroll`, cài bằng `createRendererWith([scroll])`. Không có nó, thanh không vẽ gì và các danh sách hoạt động như trước. `drag` còn cần khả năng kéo để cuộn của adapter: với `@tv-ui/adapter-solidtv`, đó là `dragScroll` từ `@tv-ui/adapter-solidtv/drag-scroll`, đặt sau `scroll`. Không có nó, `drag` không làm gì. `nearestVisible`, từ `@tv-ui/adapter-solidtv/focus-entry`, đặt sau `scroll`, cho một phím đi vào danh sách mà con trỏ đã cuộn rơi vào thứ đang hiện ở đó, và một phím mũi tên từ một hàng mà con trỏ đã cuộn khuất rơi vào hàng gần nhất đang hiện.

## Theme token

`scrollBar.thickness`, `scrollBar.hoverThickness`, `scrollBar.hitThickness`, `scrollBar.minThumb`, `scrollBar.track`, `scrollBar.thumb`, `scrollBar.thumbActive` và `scrollBar.thumbPressed`, đều không bắt buộc; khi không có thì dùng `colors.muted` (rãnh), `colors.mutedForeground` (con chạy), `colors.foreground` (con chạy dưới con trỏ và, khi không có `thumbPressed`, lúc đang kéo), thanh dày 5 pixel giữ nguyên kích thước dưới con trỏ, dải 16 pixel nhận con trỏ, và con chạy ngắn nhất 48 pixel. `motion.duration` và `motion.easing` cho việc mờ dần.

```tsx
const theme = {
  ...darkTheme,
  scrollBar: {
    thickness: 4,
    hitThickness: 20,
    thumb: "#737373ff",
    thumbActive: "#a3a3a3ff",
    thumbPressed: "#fafafaff",
  },
};
```
