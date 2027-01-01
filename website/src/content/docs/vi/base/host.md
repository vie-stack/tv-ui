---
title: Host component
description: Box, Text và Focusable, những phần mà mọi component được dựng từ đó, do adapter bạn chọn vẽ ra.
group: Base
order: 9
---

tv-ui không tự vẽ gì cả. Mọi component được dựng từ một vài **host component**, và một **adapter** vẽ chúng bằng một thư viện giao diện TV: `@tv-ui/adapter-solidtv` vẽ chúng bằng @solidtv/solid và @solidtv/renderer. Hãy dùng host component cho cả bố cục của riêng bạn, và cùng một màn hình sẽ chạy được trên mọi adapter. Xem [Adapter](/docs/adapters) để biết hợp đồng giữa kit và adapter, và cách tự viết một adapter.

## Import

```tsx
import {
  Box,
  Text,
  Focusable,
  HostProvider,
  useHost,
  useAnnounce,
  useFocus,
} from "@tv-ui/base";
```

`@tv-ui/component` export lại các thành phần này, nên chỉ cần bộ kit có style là đủ.

## Cách dùng

```tsx
<Box direction="row" align="center" gap={24} padding={[16, 24]}>
  <Box width={64} height={64} radius={12} color="#3b82f6ff" />
  <Text fontSize={30} color="#fafafaff">
    Now playing
  </Text>
</Box>;
```

Adapter được đặt một lần, ở gốc. `createRenderer` của `@tv-ui/adapter-solidtv` làm việc đó cho bạn; nếu muốn tự làm, hãy bọc ứng dụng trong `HostProvider`:

```tsx
import { solidtv } from "@tv-ui/adapter-solidtv";

<HostProvider adapter={solidtv}>
  <App />
</HostProvider>;
```

## Box

Một hình chữ nhật: bố cục, màu nền, viền, độ mờ, tỉ lệ, style theo trạng thái và transition.

| Prop | Kiểu | Mô tả |
| --- | --- | --- |
| `x`, `y` | `number` | Vị trí trong phần tử cha, tính bằng pixel của stage (1920x1080). Bị bỏ qua trên trục chính khi nằm trong một phần tử cha có `direction`. |
| `width`, `height` | `number` | Kích thước tính bằng pixel. |
| `direction` | `"row" \| "column"` | Xếp các phần tử con thành một hàng theo trục này. Nếu không có, các phần tử con nằm tại `x` và `y` của riêng chúng. Chỉ được đọc một lần. |
| `gap` | `number` | Khoảng cách giữa các phần tử con trong hàng. |
| `padding` | `number \| [vertical, horizontal] \| [top, right, bottom, left]` | Khoảng trống bên trong box. |
| `justify` | `"start" \| "center" \| "end" \| "space-between"` | Vị trí các phần tử con dọc theo hàng. |
| `align` | `"start" \| "center" \| "end"` | Vị trí các phần tử con theo chiều vuông góc với hàng. |
| `grow` | `number` | Phần chia của khoảng trống còn lại trong hàng của phần tử cha; 0 giữ nguyên kích thước của box. |
| `color` | `Color` | Màu nền, một chuỗi `#rrggbbaa` 8 chữ số. |
| `colorEnd`, `gradient` | `Color`, `"vertical" \| "horizontal"` | Có `colorEnd` thì box là một gradient từ `color` (trên, hoặc trái khi `gradient` là `"horizontal"`) tới `colorEnd` (dưới hoặc phải), do renderer vẽ trên chính quad của box: một node, không có dải. Một lớp mờ vào màu nền bắt đầu từ màu nền với alpha 0 (`withAlpha(background, 0)`), không phải `"#00000000"`. Là prop của box, không thuộc style sheet; `gradient` chỉ đọc một lần. |
| `radius` | `number` | Bán kính bo góc tính bằng pixel. |
| `border` | `{ width, color, offset? }` | Viền bên trong box. Có `offset` thì là vòng viền ngoài: vẽ bên ngoài box, cách mép `offset` pixel, góc bo theo `radius`; nó không chiếm chỗ và không làm dịch chuyển gì (cha có cắt vẫn cắt nó). Vòng focus là một vòng như vậy (`focusRing(theme)`). |
| `alpha` | `number` | Độ mờ đục, từ 0 đến 1. |
| `scale` | `number` | Phóng to thu nhỏ đều quanh tâm. |
| `rotation` | `number` | Xoay quanh tâm, tính bằng radian, theo chiều kim đồng hồ. |
| `clip` | `boolean` | Cắt các phần tử con ở biên của box. |
| `hidden` | `boolean` | Ẩn box và các phần tử con. |
| `style` | `BoxStyle` cùng `$focus`, `$pressed`, `$disabled` | Giao diện cơ bản và một phần ghi đè cho mỗi trạng thái. |
| `states` | `{ $pressed?, $disabled? }` | Các trạng thái được đặt từ bên ngoài. `$focus` thuộc về focus engine. |
| `transition` | `{ x?, y?, width?, height?, scale?, rotation?, alpha?, color?: { duration, easing? } }` | Tạo animation cho một thuộc tính khi nó thay đổi. `easing` là một [đường cong có tên hoặc cubic](/base/theme#easing). |
| `smooth` | `boolean` | Cho một box bạn dịch đi một chút ở mỗi khung hình (một dòng chữ đang chạy): những gì nó mang theo được vẽ tới phần lẻ của pixel, nên chuyển động chậm đi từng bước đều nhau, và chữ trong nó nét trở lại khi nó đứng yên. Chỉ đặt khi box đang chuyển động: với `@tv-ui/adapter-viestack`, nó dùng một trong 63 layer. Chỉ đọc một lần. |
| `onLayout` | `(layout: { x, y, width, height }) => void` | Được gọi với vị trí của box trong phần tử cha và kích thước của nó sau mỗi lần bố cục làm chúng thay đổi. |
| `ref` | biến hoặc `(node) => void` | Nhận node của adapter (một `ElementNode` với adapter-solidtv). |

Một giá trị được xác định theo thứ tự sau, giá trị được đặt sau cùng sẽ thắng: `style` cơ bản, rồi đến props đặt trực tiếp, rồi đến phần ghi đè của từng trạng thái mà box đang ở (`$focus`, `$pressed`, `$disabled`). Với mỗi key mà một trạng thái đặt, hãy cho nó một giá trị cơ bản trong `style`: khi rời trạng thái, key sẽ được khôi phục từ đó.

Bố cục là tập con mà mọi renderer TV đều có: mỗi box một hàng (không xuống dòng), không dùng phần trăm, chỉ có dịch chuyển, phóng đều và xoay, vùng cắt hình chữ nhật.

## Text

Một đoạn văn bản.

| Prop | Kiểu | Mô tả |
| --- | --- | --- |
| `x`, `y` | `number` | Vị trí trong phần tử cha. |
| `width` | `number` | Ngắt dòng văn bản ở độ rộng này. |
| `maxLines` | `number` | Khi có `width`, tối đa bấy nhiêu dòng; dòng cuối bị cắt ngắn bằng `…`. |
| `truncate` | `"char" \| "word"` | Cách cắt dòng cuối, với extension `truncate` của adapter: `"char"` (mặc định của nó) giữ mọi ký tự còn vừa trước `…`, `"word"` kết thúc sau từ trọn vẹn cuối cùng. Xem [Cắt chữ](#cắt-chữ). |
| `fontFamily`, `fontSize`, `lineHeight` | `string`, `number`, `number` | Tải font theo cách adapter của bạn yêu cầu. |
| `fontWeight` | `400 \| 500 \| 600 \| 700` | Mặt chữ dùng để vẽ: 400 (mặc định) thường, 500 medium, 600 semibold, 700 bold. Xem [Độ đậm của chữ](#độ-đậm-của-chữ). |
| `color` | `Color` | Màu chữ. |
| `alpha` | `number` | Độ mờ đục. |
| `children` | `string` | Nội dung văn bản. |

### Độ đậm của chữ

Một `Text` có `fontWeight` được vẽ bằng mặt chữ đó của họ phông khi ứng dụng đã tải nó và báo cho các adapter bằng `addFontFace(family, weight)` (các hàm khởi động của `@tv-ui/app` làm việc này cho các mặt chữ trong `weights`, xem [Phông chữ](/docs/new-app#phông-chữ)). Một độ đậm chưa tải mặt chữ thì vẽ bằng mặt chữ nhẹ hơn gần nhất đã tải, nếu không thì bằng mặt chữ thường (`fontFace(family, weight)`): chữ luôn hiện, cùng một mặt chữ trên cả hai adapter, không bao giờ là chữ đậm do trình duyệt tự tạo từ mặt chữ thường. `useMeasureText()` nhận cùng `fontWeight`, và extension `truncate` cắt chữ bằng mặt chữ nó được vẽ, nên một tiêu đề semibold xuống dòng và kết thúc đúng chỗ nó hiện.

Với `@tv-ui/adapter-solidtv`, @solidtv/renderer chỉ biết một phông qua tên họ phông, nên mặt chữ của độ đậm khác được tải thành một họ riêng, tên họ phông kèm độ đậm (`faceFamily("Geist", 600)`: `"Geist600"`, như @solidtv/solid đặt tên), và adapter đưa tên đó cho chữ. Với `@tv-ui/adapter-viestack`, mỗi mặt chữ là một web font của họ phông với `weight` của nó, và adapter đưa độ đậm cho chữ Canvas2D của renderer (bộ nhớ đệm chữ của nó giữ theo phông, kể cả độ đậm).

```tsx
<Text fontWeight={600} fontSize={40}>
  Sonic the Hedgehog 4
</Text>;
```

### Cắt chữ

Văn bản dài hơn `maxLines` sẽ kết thúc dòng cuối bằng `…`. Tự renderer thì kết thúc dòng đó sau từ trọn vẹn cuối cùng, có thể để lại một khoảng trống lớn trước mép: `A Charlie Brown…` trên một thẻ còn chỗ cho `A Charlie Brown Chri…`. Extension `truncate` (tùy chọn) của adapter cắt ở đó thay cho renderer: mọi dòng trừ dòng cuối vẫn ngắt giữa các từ, còn dòng cuối giữ mọi ký tự còn vừa trước `…`, không để khoảng trắng trước nó. Chỗ cắt được đo bằng chính font của renderer (`measureText`) theo tìm kiếm nhị phân: khoảng chục lần đo cho một tiêu đề, chỉ khi văn bản, font, độ rộng hoặc `maxLines` thay đổi, không bao giờ theo từng khung hình. Nó không bao giờ tách đôi một ký tự: chữ tiếng Việt giữ nguyên dấu, dù dựng sẵn hay tổ hợp, và emoji luôn nguyên vẹn.

Các hàm khởi động của `@tv-ui/app` bật nó sẵn (`off: ["truncate"]` để bỏ). Khi không dùng `@tv-ui/app`, thêm nó như mọi extension khác:

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { truncate } from "@tv-ui/adapter-solidtv/truncate";

createRendererWith([truncate]).render(() => <App />);
```

Với `@tv-ui/adapter-viestack`, import nó từ `@tv-ui/adapter-viestack/truncate` và truyền vào `extensions`. Text có `truncate="word"` giữ cách cắt của renderer, sau một từ trọn vẹn. Tiêu đề chạy chữ khi được focus (marquee) hiện toàn bộ văn bản; việc cắt chỉ áp dụng cho văn bản lúc đứng yên.

## Image

Một component tuỳ chọn: một `Box` vẽ thêm một bức ảnh. [Image](/base/image) và [Icon](/base/icon) vẽ qua nó; `useHasImages()` cho biết adapter có nó hay không. Với `@tv-ui/adapter-solidtv`, nó nằm trong module tuỳ chọn `image`: `createRendererWith([image])`, hoặc `extendAdapter(solidtv, image)`.

| Prop | Kiểu | Mô tả |
| --- | --- | --- |
| `src` | `string` | Địa chỉ của ảnh: một URL, một đường dẫn hoặc một `data:` URL. |
| `fit` | `"fill" \| "contain" \| "cover"` | Cách ảnh lấp box: kéo giãn, hiện trọn, hoặc cắt bớt. |
| `svg` | `boolean` | Nguồn là SVG, được vẽ sắc nét ở kích thước của box. |
| `color` | `Color` | Nhân với màu của ảnh; màu trắng vẽ ảnh như gốc. |
| `onLoad` | `(size: { width, height }) => void` | Đã tải xong, kèm kích thước gốc của ảnh. |
| `onError` | `(error: Error) => void` | Không tải được. |

## Focusable

Một `Box` có thể nhận focus: Enter, hoặc một cú click bằng con trỏ, sẽ gọi `onPress`. [Button](/base/button) là một `Focusable`; trang của nó mô tả các props (`onPress`, `disabled`, `label`, `autofocus`, `onFocusChange`). Các props sau cho phép một control tự nhận phím, lần nhấn và lần kéo, như [Input](/base/input):

| Prop | Kiểu | Mô tả |
| --- | --- | --- |
| `onKeyDown` | `(e: HostKeyEvent) => boolean \| void` | Mọi phím khi đang có focus, trước khi adapter xử lý. `e.key` là tên phím (`"a"`, `"ArrowLeft"`, `"Enter"`; phím Back của remote là `"Back"`), kèm `shift`, `ctrl`, `alt`, `meta` và `repeat`. Trả về `true` để giữ phím lại: không bấm, không chuyển focus. |
| `onPointerDown` | `(e: HostPointerEvent) => boolean \| void` | Một lần nhấn (nút chuột được nhấn xuống, ngón tay chạm vào), với `x` và `y` theo tọa độ của chính node, `clicks` (1, 2 hoặc 3 cho double click hay triple click, hoặc chạm hai, ba lần), `shift`, tùy chọn `ctrl`, `alt`, `meta`, `button`, `buttons`, và `pointerType` (`"mouse"`, `"touch"` hoặc `"pen"`). Trả về `true` để nhận lần nhấn: `onPress` không được gọi, và các lần di chuyển cùng lần nhả sẽ theo sau. |
| `onPointerMove` | `(e: HostPointerEvent) => boolean \| void` | Lần nhấn mà nó nhận đang di chuyển, kể cả ra ngoài node. Trả về `true` để giữ lần di chuyển: khi đó cú chạm không cuộn trang, và rê chuột không đánh dấu node khác. |
| `onPointerUp` | `(e: HostPointerUpEvent) => void` | Lần nhấn mà nó nhận kết thúc; `canceled` là `true` khi nền tảng lấy mất lần nhấn (thu phóng bằng hai ngón, cuộn, cửa sổ mất focus). |
| `skipFocus` | `boolean` | Dành cho control chỉ dùng bằng con trỏ (nhãn mở trường của nó, logo dẫn về trang chủ): phím mũi tên đi qua nó, click vẫn nhấn nó. |
| `cursor` | `string` | Con trỏ CSS tùy chọn hiển thị trên canvas khi con trỏ chuột lướt qua node này (ví dụ `"pointer"`, `"text"`, `"col-resize"`, `"row-resize"`, `"ew-resize"`, `"grab"`). |
| `href` | `string` | Địa chỉ nó dẫn tới, làm nó thành một liên kết. [Context Menu](/base/context-menu) của ứng dụng đọc nó khi click chuột phải, còn lại là extension `links` của adapter: nhấp chuột giữa hoặc Ctrl/Cmd+nhấp mở nó trong thẻ mới, Shift+nhấp trong cửa sổ mới, và [chip liên kết](/base/link#chip-liên-kết) hiện nó khi con trỏ ở trên. OK và một lần nhấp thường vẫn gọi `onPress`. [`Link`](/base/link) đặt nó; một thẻ là liên kết cũng có thể đặt. |
| `onContextMenu` | `(e: HostPointerEvent) => boolean \| void` | Một lần nhấp chuột phải lên nó, tại điểm được nhấn. Trả về `true` để nhận nó: menu riêng của nền tảng không hiện. Nhấn giữ bằng cảm ứng không phải là nhấp phải. Chỉ có với adapter báo nhấp chuột phải (`rightClick` trong `@tv-ui/adapter-solidtv`). |
| `onHover` | `(e: HostPointerEvent \| null) => void` | Con trỏ lướt qua nó mà không nhấn, tại một điểm theo tọa độ của chính nó; `null` khi con trỏ rời đi. Chỉ có với adapter báo việc lướt qua (`hover` trong `@tv-ui/adapter-solidtv`). |

## Dịch vụ

| Hàm | Mô tả |
| --- | --- |
| `useAnnounce()` | Trả về `(message, { interrupt? }) => void`, dùng để đọc qua trình đọc màn hình của nền tảng khi nó đang bật. Hãy gọi trong lúc setup và giữ lại hàm này. |
| `useFocus()` | Trả về `(node) => void`, dùng để chuyển focus tới một node lấy từ `ref`. |
| `usePointer(options?)` | Bật nhập liệu bằng con trỏ; xem [Pointer](/base/pointer). `ignoreTarget: externalTarget()` để con trỏ, con lăn và phím trên các phần tử DOM riêng của trang cho chính chúng ([DOM bên cạnh canvas](/docs/new-app#dom-bên-cạnh-canvas)). |
| `useMeasureText()` | Trả về `(text, { fontFamily?, fontWeight?, fontSize? }) => number`, độ rộng của một đoạn văn bản như adapter vẽ nó. |
| `useTextInput()` | Trả về `(session) => handle \| null`, dùng để mở phần nhập văn bản của nền tảng (bàn phím ảo, bộ gõ, dán) cho một ô bắt đầu chỉnh sửa. `rect()` của session cho vị trí con trỏ soạn thảo theo pixel của component đang focus: với extension `desktop` của adapter, cửa sổ gợi ý của bộ gõ mở ra ngay cạnh nó. Xem [Input](/base/input#adapter). |
| `useCursor()` | Trả về `(cursor?: string) => void`, giữ một con trỏ CSS trên canvas đè lên con trỏ hover (ví dụ `"ew-resize"` khi đang kéo) hoặc thả ra khi gọi với `undefined`. Không làm gì nếu thiếu extension `desktop` của adapter. |
| `useHost().pointerTarget?.(node, target)` | Cho một box nhận con trỏ ở nơi không có focusable nào dưới nó: `target.onPointerDown(e)` (trả về `true` để nhận cú nhấn), rồi `onPointerMove` và `onPointerUp` cho cú nhấn đó, và `target.cursor` (đọc mỗi khi chuột di chuyển) ở trên nó. Cú nhấn vào một focusable bên trong, hay vào bất cứ gì có cách nhấn riêng, là của cái đó. Trả về một hàm để gỡ bỏ. Chỉ có với extension `pointerTarget` của adapter; [vùng tiêu đề của dialog](/components/dialog#vùng-tiêu-đề) dùng nó.
| `useHost().pagePlace?.(node, callback)` | Theo dõi nơi một node hiện trên trang, tính bằng pixel CSS: `callback({ box, clip })` ngay lập tức và ở mỗi khung hình nó thay đổi (cuộn, ease, đổi kích thước), `box` là cả box của nó và `clip` là phần còn lại sau các box clip và stage, và `callback(null)` khi nó không hiện gì (bị ẩn, cuộn ra ngoài, bị một overlay phía trên che). Trả về hàm dừng theo dõi. Chỉ có khi adapter có extension `pagePlace`; [Ad Slot](/components/ad-slot) dùng nó để đặt quảng cáo lên canvas. |
| `useHost().gestureTarget?.(node, target)` | Cho một box nhận mọi con trỏ ở nơi không có focusable nào dưới nó, từng ngón của một cú chụm riêng: `target.onDown(p)` (trả về `true` để nhận; `p.id` phân biệt các ngón), rồi `onMove(p)` và `onUp(p, canceled)` kể cả ngoài box, `onWheel(e)` cho con lăn trên nó (cú chụm trên trackpad đến kèm `ctrl`; trả về `true` thì trang không phóng to), và `cursor`. Ngón thứ hai đến target đang giữ ngón đầu. Extension `gestures` của adapter thêm nó; [Picture Viewer](/blocks/picture-viewer) dùng nó. |
| `useIsEditingText()` | Trả về `() => boolean`: có đang chỉnh sửa trong ô nhập văn bản nền tảng (hoặc trường văn bản DOM) hay không, giúp phím tắt không cướp thao tác gõ chữ. |
| `useHost()` | `HostAdapter` đang hoạt động. Ném lỗi khi chưa đặt adapter. |
| `useHasLiveTexture()` | Adapter có vẽ [live texture](/base/live-texture) (canvas, bitmap, video) hay không, nhờ extension `liveTexture`. |
| `useHasBackdrop()` | Adapter có vẽ [backdrop](/components/backdrop) (một box vẽ thành bản làm mờ của những gì phía sau nó) hay không, nhờ extension `backdrop`. `HostBackdrop` vẽ một cái (`blur`, `tint`, `enabled`, `onActive`). |
| `useBounds()` | Trả về `(node) => { x, y, width, height } \| null`: vị trí của một node trên stage, hoặc `null` khi adapter không biết. |
| `useClipboard()` | Clipboard của adapter (`writeText(text)` và `read()`, đều bất đồng bộ), hoặc `null` khi không có. |
| `extendAdapter(adapter, ...extensions)` | Adapter kèm các extension tùy chọn, dùng cho `HostProvider`: `extendAdapter(solidtv, overlay, clipboard)`. |

`Overlay` và `FocusScope` được mô tả trong phần [Overlay](#overlay).

## Overlay

Hai host component tùy chọn vẽ những gì nằm phía trên ứng dụng: dialog, sheet, popover, tooltip, toast và các [menu chỉnh sửa](/base/input#menu-chuột-phải) của Input.

`Overlay` vẽ các con của nó phía trên toàn bộ ứng dụng theo tọa độ stage (`x`, `y`, `width`, `height`), và gọi `onPressOutside` khi có lần nhấn ở bất kỳ chỗ nào khác; `anchor` (một node) cho biết nó thuộc ứng dụng nào. `layer` xếp chồng các overlay (lớp cao hơn nằm trên; cùng lớp thì cái mở sau nằm trên), `inert` cho con trỏ đi xuyên qua nó (một tooltip), `holdScroll` không để con lăn, kéo hay vuốt cuộn danh sách nào bên dưới khi nó đang mở, kể cả bên ngoài khung của nó (một menu), và `onMount` được gọi khi nó đã lên stage và có thể nhận focus. Nó không vẽ gì khi adapter không có overlay.

`FocusScope` là một [Box](#box) đồng thời là một phần của cây focus: các phím mà không gì bên trong tiêu thụ sẽ tới `onKeyDown(e)` của nó (trả về `true` để tiêu thụ, chẳng hạn Back để đóng dialog), `trap` giữ các phím mũi tên bên trong nó, `onFocusWithin(focused)` báo focus đi vào và rời khỏi nó, và `onHoverWithin(hovered, target?)` báo con trỏ chuột lướt vào và rời khỏi nó (dùng cho tooltip kích hoạt bằng hover). Với `global`, `onKeyDown` còn nhận phím chưa được xử lý ngay cả khi không có gì được focus (`activeNode() === null`), và `ignoreWhileEditing` (mặc định `true` khi bật `global`) bỏ qua các phím đó khi `useIsEditingText()` là true để phím tắt không cướp thao tác gõ. `onHoverWithin`, `global` và `ignoreWhileEditing` cần extension `desktop` của adapter (`@tv-ui/adapter-solidtv/desktop` hoặc `@tv-ui/adapter-viestack/desktop`, đặt sau `focusScope`). Khi adapter không có `FocusScope`, nó là một Box thường.

| Hàm | Mô tả |
| --- | --- |
| `useViewport()` | Trả về `() => { width, height }`, kích thước stage (1920 × 1080 khi adapter không biết). Các overlay được đặt trong đó, và các block toàn màn hình lấy nó làm kích thước mặc định. Stage giữ cố định theo mặc định; với extension tùy chọn `liveViewport` (`@tv-ui/adapter-solidtv/live-viewport` hoặc `@tv-ui/adapter-viestack/live-viewport`), nó đi theo cửa sổ: xem [Đổi kích thước trực tiếp](/docs/new-app#đổi-kích-thước-trực-tiếp). |
| `useActiveNode()` | Trả về `() => node \| null`, node đang có focus, để trả focus lại sau. |
| `useHasFocusable()` | Trả về `(node) => boolean`: việc cho node đó focus có rơi vào thứ nhận focus được không (chính nó, hoặc một node bên trong), mà không di chuyển focus. `true` khi adapter không biết. |

Trong `@tv-ui/adapter-solidtv` chúng đến từ các module tùy chọn `overlay` và `focusScope`; xem [Dialog](/base/dialog#adapter).

## Chuyển động

Các hoạt ảnh lặp (một [Spinner](/base/spinner), nhịp nhấp nháy của [Skeleton](/base/skeleton), một [Shimmer](/base/shimmer), một [Progress](/base/progress) không xác định) chạy trên một đồng hồ cho mỗi adapter, dùng chung cho mọi vòng lặp trên màn hình và dừng khi không còn vòng lặp nào chạy. Hai dịch vụ tuỳ chọn của adapter cấp nhịp cho nó:

| Dịch vụ | Mô tả |
| --- | --- |
| `frames(callback)` | Gọi `callback(time)` trước mỗi khung hình nền tảng vẽ, cho tới khi hàm được trả về được gọi; những gì nó thay đổi nằm ngay trong khung hình đó. Không có nó, kit tự chạy các vòng lặp trên các animation frame của trình duyệt (`animationFrames` từ `@tv-ui/base`). |
| `reducedMotion()` | Nền tảng có yêu cầu giảm chuyển động hay không. Khi đọc trong một scope reactive, nó theo kịp cài đặt ở những nơi adapter theo dõi được. Không có nó, chuyển động được bật. |

`@tv-ui/adapter-solidtv/motion` thêm cả hai: khung hình của chính renderer và media query `prefers-reduced-motion`. `useReducedMotion()` trả về một accessor có giá trị true khi adapter hoặc `motion.reduced` của theme được cung cấp yêu cầu giảm chuyển động; `createLoop(() => ({ period, running?, once? }))` trả về pha của một vòng lặp, từ 0 đến 1 (xem [Spinner](/base/spinner#vòng-lặp-của-riêng-bạn-trên-createloop)).

## Cuộn

`scroll` là một dịch vụ không bắt buộc của adapter, dành cho [Scroll Bar](/base/scroll-bar): cuộn một List theo vị trí thay vì theo focus. Các danh sách vẫn tự cuộn theo focus như trước.

| Thành phần | Mô tả |
| --- | --- |
| `watch(node, orientation, onChange)` | Gọi `onChange({ content, viewport, offset })` ngay và mỗi khi số đo của danh sách thay đổi (mỗi khung hình nó di chuyển); trả về hàm để dừng. `viewport` là chiều dài từ chỗ danh sách nằm tới cuối cha cắt nội dung của nó, nếu không thì tới cuối stage; `content` cộng thêm, khi danh sách tràn, khoảng danh sách chừa sau mục cuối ([chỗ cuộn dừng lại](/base/list#chỗ-cuộn-dừng-lại)), nên chỗ nó cuộn tới là chỗ remote dừng; `offset` là danh sách đã cuộn bao xa từ chỗ nó nằm. |
| `scrollTo(node, orientation, offset, smooth?)` | Di chuyển danh sách ở khung hình kế tiếp (offset cuối cùng được yêu cầu trong một khung hình sẽ thắng), chuyển động mượt với `smooth` trừ khi nền tảng yêu cầu giảm chuyển động. |
| `wheel(node, orientation, onWheel, options?)` | Chuyển con lăn và bàn di chuột phía trên viewport của danh sách cho `onWheel(delta, smooth, event?)`: một delta tính bằng điểm ảnh stage dọc theo danh sách, việc nó có phải một nấc con lăn hay không, và `HostWheelEvent` tùy chọn (`x`, `y` theo điểm ảnh stage cùng `ctrl`, `alt`, `meta`, `shift`). Trả về `true` để nhận nó. Truyền `{ ctrl: true }` trong `options` để nhận thêm cử chỉ zoom `Ctrl+wheel` (bỏ qua mặc định để danh sách không cuộn khi zoom canvas). Danh sách trong cùng dưới con trỏ nghe một cử chỉ trước và giữ nó. Một phím remote sau khi con trỏ đã cuộn sẽ đưa mục đang có focus trở lại tầm nhìn trước. |
| `bar(node, orientation, input)` | Biến một node thành thanh cuộn cho con trỏ: `input.hover(over)`, `input.down(at)` (trả về `true` để nhận lần nhấn), `input.move(at)` và `input.up()`, tại một điểm dọc theo thanh. Cả hover lẫn lần nhấn đều không tới được thứ nằm bên dưới. |
| `pointerActive()` | `true` khi chuột di chuyển hoặc con lăn quay, `false` trở lại sau một phím remote. Có tính phản ứng. |
| `drag?(node, orientation, onDrag, options?)` | Tùy chọn. Cho chuột, ngón tay hoặc bút kéo danh sách: một lần nhấn trên khung nhìn mà di chuyển quá 6 pixel là một lần kéo, không nhấn gì và không dời focus. Mỗi bước di chuyển, đoạn trôi sau khi thả, và với `options.snap` đoạn trượt về mục gần nhất, đến `onDrag(delta, smooth)` như các delta của con lăn đến `onWheel`. |

`@tv-ui/adapter-solidtv/scroll` thêm nó: `createRendererWith([scroll])`. `@tv-ui/adapter-solidtv/drag-scroll` thêm `drag`, sau nó: `createRendererWith([scroll, dragScroll])`; nó cũng kéo được mọi danh sách cuộn được mà không có thanh cuộn, qua `scrollTo`. `@tv-ui/adapter-solidtv/focus-entry` thêm `nearestVisible`, sau nó: một phím đi vào danh sách mà con trỏ đã cuộn sẽ rơi vào thứ đang hiện, một phím mũi tên từ một hàng nó đã cuộn khuất sẽ rơi vào hàng gần nhất đang hiện, và một phím mũi tên dọc theo danh sách nó đã cuộn focus ra ngoài sẽ rơi vào mục gần nhất đang hiện (xem [Scroll Bar](/components/scroll-bar#remote-đi-tiếp-từ-đâu-sau-con-trỏ)).

### Một node hiện ở đâu

Hai dịch vụ không bắt buộc khác cho phép một component chỉ tạo những gì ở gần vùng nhìn, như một [Card Grid](/blocks/grid#rows-made-near-the-view) dài làm với các hàng của nó và một [ContentRail](/blocks/rail#long-rails) dài với các thẻ của nó:

| Thành phần | Mô tả |
| --- | --- |
| `view(node, orientation)` | Phần của `node` mà stage hiện theo `orientation`, khi các danh sách đang cuộn nó đã tới nơi (lần cuộn của một phím remote được tính ở điểm cuối): `{ start, end }`, tính bằng điểm ảnh của chính node từ đầu của nó, bị cắt bởi các cha cắt nội dung và bởi stage. Cả hai không bị cắt theo kích thước node: `end` bằng hoặc dưới 0, hay `start` bằng hoặc quá chiều dài của nó, nghĩa là không phần nào hiện. |
| `onScroll(callback)` | Gọi `callback(lists?)` sau khi một danh sách di chuyển tới chỗ mới hoặc được dàn trang: một lần cho lần cuộn của một phím remote, và mỗi khung hình con trỏ cuộn một danh sách, truyền kèm các danh sách vừa đổi khi biết. Trả về hàm để dừng. Ngoài ra không có gì chạy mỗi khung hình. |
| `listState(node)` | Đọc vị trí cuộn đích, mức cuộn tối đa và chỉ số mục đã nhớ của một danh sách (`{ offset, max, selected }`), hoặc `null` khi `node` không phải danh sách. |
| `restoreList(node, state)` | Đặt một danh sách tới `state` (`offset` và `selected`) ngay lập tức không có hoạt ảnh cuộn, giới hạn `offset` trong phạm vi cuộn hiện có và báo `onScroll` khi offset thay đổi. Trả về `true` khi danh sách đủ dài để đạt tới `offset` và `selected`, hoặc `false` khi còn chờ dàn trang hay thêm trang dữ liệu. Một danh sách mà ứng dụng đặt prop `selected` giữ chỉ số của ứng dụng: chỉ offset được đặt lại. |

`@tv-ui/adapter-solidtv` và `@tv-ui/adapter-viestack` thêm cả bốn bằng extension `reveal` (`@tv-ui/adapter-solidtv/reveal` và `@tv-ui/adapter-viestack/reveal`; `scroll` cũng áp dụng nó), nên ứng dụng không import nó thì không mang theo cái nào. Cũng extension đó giữ lần cuộn có hoạt ảnh của một phím đang giữ ở gần chỗ các phím đã gửi nó tới: mỗi lần cuộn mới bắt đầu không xa hơn `SCROLL_LAG` bước (hai mục, `catchUp` trong `@tv-ui/core`) phía sau đích của nó, nên trên một TV chậm hàng không bao giờ bị tụt lại sau focus và theo kịp trong một lần cuộn khi thả phím. Một adapter không có chúng vẫn chạy mọi component: khi đó lưới tạo tất cả các hàng, và bộ nhớ tiêu điểm chỉ khôi phục mục đang có tiêu điểm cùng các danh sách cha của nó.

## Props riêng của adapter

Adapter có thể nhận props của chính thư viện nó dùng thông qua declaration merging của TypeScript: khi đã import `@tv-ui/adapter-solidtv`, một `Box` cũng nhận mọi node prop của @solidtv/solid (shader, effect, `flexBoundary`, hàm xử lý phím, v.v.) và chuyển thẳng chúng xuống. Những props này **không dùng chung được**: adapter khác sẽ bỏ qua chúng, hoặc kiểu dữ liệu của nó sẽ từ chối chúng. Đừng dùng chúng trong những component bạn muốn chạy ở mọi nơi.

## Focus và phím remote

`Box` và `Text` không nhận focus. `Focusable` nhận focus; xem [Button](/base/button).

### Dáng focus khi dùng con trỏ

Trên TV, dáng focus (viền, và mọi thứ mà `$focus` của một style sheet thay đổi) luôn hiện: đó là chỗ của remote. Trên máy tính hay điện thoại, ứng dụng có thể ẩn nó khi chuột, ngón tay hoặc remote có con trỏ đang được dùng, như trình duyệt chỉ hiện `:focus-visible` cho bàn phím. Focus không dời đi: mục có focus vẫn giữ nó, mỗi danh sách vẫn giữ mục đã chọn, chỉ dáng của nó mất đi. Phím kế tiếp hiện lại dáng đó trên mục mà phím đi tới (một phím mũi tên đi tiếp như thường lệ, trong cùng một lần nhấn; **OK** nhấn mục có focus, trừ khi con trỏ đã cuộn nó khỏi tầm nhìn, khi đó nó được đưa trở lại trước). Shift, Control, Alt và Meta nhấn riêng không làm hiện lại. Hover vẫn giữ dáng của riêng nó, kể cả trên mục có focus, và một cú click focus thứ nó trúng mà không có dáng focus.

Với `@tv-ui/adapter-solidtv`, đó là phần mở rộng `focusVisible`, chạy cùng con trỏ (`usePointer`):

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { focusVisible } from "@tv-ui/adapter-solidtv/focus-visible";

const { render } = createRendererWith([focusVisible]);
```

Không có `usePointer` thì không phần nào của nó chạy, và ứng dụng không import nó thì không phải mang nó theo. Một dáng mà component tự vẽ từ trạng thái focus của riêng nó thay vì từ style `$focus` (nhãn của một slider, viền của một number input, mục có focus của một menu) cũng ẩn đi: `focusVisible()` không bắt buộc của adapter cho biết dáng focus có hiện hay không, và component như vậy đọc nó bằng `useFocusVisible()`, luôn là `true` với một adapter không có nó. Một component của riêng bạn làm giống vậy:

```tsx
import { useFocusVisible } from "@tv-ui/base";

const shown = useFocusVisible();
const borderColor = () =>
  shown() && focused() ? theme.colors.ring : theme.colors.border;
```

## Trợ năng

`Focusable` đọc `label` của nó khi nhận focus. `useAnnounce` đọc bất kỳ nội dung nào khác, chẳng hạn tiêu đề màn hình khi màn hình mở ra.

## Theme token

Không có. Các host component không đọc theme.
