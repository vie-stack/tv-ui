---
title: Scroll Bar
description: Thanh cuộn không style, tự chọn, cho một List, điều khiển bằng chuột, con lăn và bàn di chuột.
group: Base
order: 13
---

`ScrollBar` là một thanh cuộn không style cho một [List](/base/list), vẽ bên trong ứng dụng: một rãnh dọc theo viewport của danh sách và một con chạy dài bằng phần nội dung đang hiện, nằm ở vị trí tương ứng với quãng danh sách đã cuộn. Con trỏ kéo con chạy, một lần nhấn trên rãnh lật một trang, còn con lăn hoặc bàn di chuột cuộn danh sách theo từng điểm ảnh; hover lên thanh hoặc kéo nó chỉ đổi giao diện của con chạy, không bao giờ đổi kích thước. Thanh không nhận focus. Giao diện đến từ props của bạn; [Scroll Bar](/components/scroll-bar) có style dùng giao diện của theme.

Nó là tính năng tự chọn: ứng dụng không import `@tv-ui/base/scroll-bar` thì không mang theo chút mã nào của nó.

## Import

```tsx
import { ScrollBar, scrollBar } from "@tv-ui/base/scroll-bar";
```

## Cách dùng

<tv-preview name="base/scroll-bar/usage"></tv-preview>

```tsx
const [list, setList] = createSignal<HostNode>();

<Box width={900} height={560} clip>
  <List ref={setList} orientation="vertical" gap={8} autofocus>
    {rows.map((row) => (
      <Button label={row.label} width={840} height={72} style={look}>
        <Text fontSize={30}>{row.label}</Text>
      </Button>
    ))}
  </List>
  <ScrollBar
    target={list}
    x={884}
    height={560}
    show="always"
    track={{ color: "#262626ff" }}
    thumb={{ color: "#a3a3a3ff" }}
    thumbActive={{ color: "#cececeff" }}
    thumbPressed={{ color: "#fafafaff" }}
  />
</Box>;
```

`target` là node của danh sách, từ `ref` của nó; một hàm (một signal) cho phép tạo thanh trước khi danh sách được mount. Viewport của danh sách là hộp chứa nó: chiều dài của cha nó, tính từ chỗ danh sách bắt đầu trong đó.

### Hình học của thanh

Với thanh dọc, `height` là chiều dài rãnh (mặc định: chiều dài viewport) và `width` là dải nhận con trỏ (mặc định `hitThickness`, 16); với thanh của một hàng thì ngược lại. Rãnh và con chạy được vẽ dày `thickness` (5), sát cạnh xa (bên phải của thanh dọc, bên dưới của thanh hàng ngang), và giữ nguyên độ dày khi con trỏ nằm trên thanh hoặc đang kéo nó: chỉ giao diện của con chạy đổi (`thumbActive`, rồi `thumbPressed`). Dải nhận con trỏ rộng hơn phần được vẽ, nên chuột dễ tìm thấy thanh mảnh. Một `hoverThickness` của riêng bạn làm thanh được vẽ dày lên dưới con trỏ, vẫn trong dải đó.

Phần tính toán nằm trong `@tv-ui/core/scroll-bar`, dưới dạng các hàm thuần: `thumbGeometry(metrics, track, minThumb)` (vị trí bắt đầu và độ dài con chạy), `dragScroll` (offset mà một lần kéo yêu cầu), `pageScroll` và `trackPressDirection` (một lần nhấn trên rãnh), `wheelScroll`, `wheelPixels`, `wheelAlong` và `wheelKind` (con lăn), `revealScroll` (đưa một mục vào tầm nhìn) và `scrollBarVisible`.

### Cho một block

`scrollBar(options)` trả về một `ScrollBarFeature`: thứ mà prop `scrollBar` của một block nhận. Block gọi nó với một `ScrollBarSlot` (`target`, `orientation`, và `x`, `y`, `width`, `height` của viewport), và `scrollBarRect(slot, breadth, placement)` đặt thanh đè lên cạnh xa của viewport (`inside`, mặc định cho danh sách dọc) hoặc ngay bên ngoài nó (`outside`, mặc định cho một hàng). Một hàng chỉ nhận con lăn, không có thanh, trừ khi tùy chọn yêu cầu bằng `horizontal: true`.

`ScrollBarProvider` (`enabled`) là công tắc chung cho cả ứng dụng: bên dưới nó, các thanh chỉ được vẽ khi `enabled` bật, và con lăn vẫn cuộn trong mọi trường hợp. `bar` của nó là thanh mặc định của ứng dụng: một block không có `scrollBar` sẽ vẽ thanh này cho list của mình, nên mọi màn hình cao hơn cửa sổ cuộn được bằng con lăn, thanh cuộn, kéo và vuốt. Block đọc nó bằng `useScrollBar(() => props.scrollBar)` từ `@tv-ui/base` (thanh riêng, nếu không thì thanh mặc định, nếu không thì không có), còn màn hình của ứng dụng dùng `useScrollBar()`. Bỏ `bar` trên TV: các block khi đó vẽ đúng như khi không có nó. Xem [Mọi màn hình cuộn được theo mặc định](/components/scroll-bar#mọi-màn-hình-cuộn-được-theo-mặc-định).

```tsx
<SettingsList items={items} height={600} scrollBar={scrollBar({ thumb })} />;
```

## Props

Mọi prop của [Box](/base/host#box) trừ `children` và `direction`, thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `target` | `HostNode \| (() => HostNode \| undefined) \| undefined` | bắt buộc | List mà thanh đi theo và cuộn. |
| `orientation` | `"vertical" \| "horizontal"` | `"vertical"` | Hướng của danh sách. Đọc một lần. |
| `show` | `"pointer" \| "scroll" \| "always" \| "never"` | `"pointer"` | `pointer`: khi con trỏ đang được dùng (chuột di chuyển, con lăn quay), ẩn sau một phím remote. `scroll`: khi danh sách di chuyển và khi con trỏ nằm trên thanh. `always`. `never` không vẽ gì, và con lăn vẫn cuộn. Không bao giờ hiện khi mọi thứ đều vừa. |
| `hideDelay` | `number` | `1000` | Số mili giây thanh còn hiện sau khi danh sách dừng, với `show="scroll"`. |
| `thickness` | `number` | `5` | Độ dày của rãnh và con chạy được vẽ. |
| `hoverThickness` | `number` | `thickness` | Độ dày của rãnh và con chạy khi con trỏ nằm trên thanh hoặc đang kéo nó. Mặc định thanh không dày lên. |
| `hitThickness` | `number` | `16` | Bề rộng của thanh: dải dọc cạnh danh sách nhận con trỏ. Không bao giờ nhỏ hơn phần được vẽ. |
| `minThumb` | `number` | `48` | Độ dài ngắn nhất của con chạy khi nội dung dài. |
| `track` | `BoxStyle` | | Giao diện của rãnh. Bán kính bo góc mặc định bằng nửa độ dày. |
| `thumb` | `BoxStyle` | | Giao diện của con chạy. |
| `thumbActive` | `BoxStyle` | | Giao diện của con chạy khi con trỏ nằm trên thanh, đè lên `thumb`. |
| `thumbPressed` | `BoxStyle` | `thumbActive` | Giao diện của con chạy khi con trỏ đang kéo nó hoặc giữ một lần nhấn trên rãnh, đè lên `thumb` và `thumbActive`. |
| `motion` | `Motion` | 150 ms, `ease-out` | Cách thanh mờ dần (và dày lên, khi có `hoverThickness`). Không có khi giảm chuyển động. |
| `wheel` | `boolean` | `true` | Con lăn và bàn di chuột cuộn danh sách khi con trỏ nằm trên nó. Đọc một lần. |
| `drag` | `boolean \| { snap?: boolean }` | `false` | Nhấn và kéo trên danh sách để cuộn nó qua thanh này, bằng chuột, ngón tay hoặc bút; `snap` dừng ở đầu mục gần nhất. Cần `scroll.drag` của adapter, mà `dragScroll` của nó kéo được mọi danh sách cuộn được, có hay không có thanh cuộn. Đọc một lần. |
| `onScroll` | `(offset: number) => void` | | Được gọi với offset mà thanh đã cuộn danh sách tới: một lần kéo, một lần nhấn trên rãnh, con lăn. |

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| Ẩn | `alpha` 0. Thanh đang ẩn cho lần nhấn đi qua tới thứ nằm bên dưới. |
| Hiện | `track` và `thumb`, dày `thickness`. |
| Hover | `thumbActive` đè lên `thumb`; giữ nguyên kích thước. |
| Kéo | `thumbPressed` đè lên `thumbActive` và `thumb`; giữ nguyên kích thước. |

## Focus và phím remote

Thanh không nhận focus và không nhận phím; danh sách vẫn cuộn theo focus như trước. Sau khi con trỏ đã cuộn một danh sách, phím mũi tên kế tiếp đi tiếp từ focus kể cả khi nó đang khuất, và mục nó rơi vào được cuộn vào tầm nhìn; **OK** trên một mục có focus đang khuất đưa nó trở lại tầm nhìn và không làm gì khác.

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy:

- **Hover** trên dải của thanh đổi giao diện của con chạy (`thumbActive`), không bao giờ đổi kích thước, hiện con trỏ `pointer` và không bao giờ chuyển focus tới thứ nằm bên dưới.
- **Kéo** con chạy để cuộn: danh sách di chuyển theo tỉ lệ khoảng cuộn của nó trên khoảng di chuyển của con chạy.
- **Nhấn** vào rãnh trước hoặc sau con chạy để lật một trang bằng 90% viewport (`PAGE_FRACTION`), chuyển động mượt; giữ lần nhấn rồi kéo tiếp từ đó.
- **Con lăn** và **bàn di chuột** cuộn danh sách theo từng điểm ảnh: một nấc con lăn chuyển động mượt, một cú vuốt trên bàn di chuột được bám theo ngay khi tới, mỗi khung hình một lần. Danh sách dọc nhận con lăn lên xuống, một hàng nhận cú vuốt ngang hoặc con lăn khi giữ Shift. Danh sách trong cùng dưới con trỏ nhận một cử chỉ và giữ nó; ở cuối nó dừng, và cử chỉ kế tiếp chuyển sang danh sách bao quanh. Ở cả hai đầu, offset bị giới hạn, tại đúng chỗ remote dừng: xem [Chỗ cuộn dừng lại](/base/list#chỗ-cuộn-dừng-lại). Xem [Scroll Bar](/components/scroll-bar#con-lăn-và-bàn-di-chuột).
- Với `drag`, **nhấn và kéo** trên danh sách sẽ cuộn nó: quá 6 pixel (`DRAG_THRESHOLD`) lần nhấn thành một lần kéo, không nhấn gì và không dời focus, nội dung bám theo 1:1, và khi thả nó trôi tiếp (`inertia`: chậm dần theo hàm mũ, rồi tốc độ giảm đều về 0 và dừng đúng một pixel nguyên) hoặc dừng đúng một mục (`snapScroll`). Lần nhấn bằng ngón tay thì thành lần kéo khi quá 10 pixel CSS (`TOUCH_SLOP`), và khi thả nó trôi với hằng số thời gian dài hơn (`TOUCH_INERTIA_TIME`). Với extension `touch` của adapter, ngón tay điều khiển cả app theo cách này: xem [Cảm ứng](/components/scroll-bar#cảm-ứng-điện-thoại-và-máy-tính-bảng). Mỗi bước đến danh sách qua cùng hàm xử lý với con lăn, nên chúng dùng chung một offset và một điểm cuối. Xem [Kéo để cuộn](/components/scroll-bar#kéo-để-cuộn).

## Trợ năng

Thanh không bao giờ có focus và không đọc gì: trình đọc màn hình đi theo focus, thứ mà remote di chuyển từng mục một, và mỗi mục tự đọc nhãn của mình.

## Adapter

Nó cần `scroll` không bắt buộc của adapter (xem [Host components](/base/host#cuộn)): đọc số đo của danh sách mỗi khung hình nó di chuyển, di chuyển nó, và đưa con trỏ cùng con lăn cho thanh. Với `@tv-ui/adapter-solidtv`, nó đến từ `@tv-ui/adapter-solidtv/scroll`: `createRendererWith([scroll])`. Không có nó, `ScrollBar` không vẽ gì. `drag` dùng `scroll.drag` không bắt buộc của adapter: với `@tv-ui/adapter-solidtv`, đó là extension `dragScroll` từ `@tv-ui/adapter-solidtv/drag-scroll`, đặt sau `scroll`. Không có nó, `drag` không làm gì.

## Theme token

Không có. [Scroll Bar](/components/scroll-bar) có style đọc theme.
