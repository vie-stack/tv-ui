---
title: "Adapter @js-stack/renderer"
description: Chạy tv-ui trên @js-stack/renderer, renderer WebGL1 dạng cây node giữ sẵn cho ứng dụng TV, bằng @tv-ui/adapter-viestack.
group: Guide
order: 2.5
---

`@tv-ui/adapter-viestack` chạy mọi component của tv-ui trên [@js-stack/renderer](https://github.com/vie-stack/stack/tree/main/packages/renderer): một cây node giữ sẵn, vẽ bằng WebGL1 khi có thay đổi, có hàng và cột, chữ vẽ bằng Canvas2D và atlas ảnh. Component giữ nguyên props và hành vi; chỉ cách vẽ thay đổi. Adapter vượt qua cùng các bộ kiểm thử dùng chung với `@tv-ui/adapter-solidtv` ([bộ kiểm thử tương thích](/docs/adapters#viết-một-adapter) và bộ kiểm thử tính năng), trừ một bài mà renderer không vẽ được (xoay).

![Ứng dụng ví dụ trên @js-stack/renderer: thanh điều hướng, hero với các nút và một hàng poster](/images/adapter-viestack/1-home.jpg)

## Cài đặt

Kit chỉ cần `solid-js`, như với mọi adapter:

```bash
pnpm add @tv-ui/component solid-js
```

`@js-stack/renderer` chưa có trên npm. Trong repository này nó đến từ repository [vie-stack/stack](https://github.com/vie-stack/stack) dưới dạng git submodule (`vendor/stack`, ghim vào một commit); hai package `renderer` và `focus` của nó là package của workspace, được `pnpm build` build cùng phần còn lại. Clone bằng `git clone --recurse-submodules`, hoặc chạy `git submodule update --init` trong bản clone đã có. Ứng dụng ngoài repository này liên kết một bản checkout của vie-stack/stack theo cùng cách: thêm `packages/renderer` và `packages/focus` của nó vào pnpm workspace của ứng dụng, rồi

```bash
pnpm add @tv-ui/adapter-viestack @js-stack/renderer@workspace:* @solidjs/universal
```

## Thiết lập

`render` của adapter tạo adapter cho một renderer, mount ứng dụng dưới `HostProvider`, và gửi phím của document (cả phím Back của remote, dưới tên `"Back"`) tới component đang có focus:

```tsx
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { Button, darkTheme, usePointer } from "@tv-ui/component";

// Canvas2D vẽ chữ: nạp font của theme dưới dạng web font trước.
const font = new FontFace(
  darkTheme.typography.fontFamily,
  "url(/fonts/Geist-Regular.woff)",
);
document.fonts.add(await font.load());

const renderer = createRenderer({ target: document.body });

function App() {
  usePointer();
  return (
    <Button autofocus onPress={() => console.log("Play")}>
      Play
    </Button>
  );
}

const app = render(() => <App />, renderer);
// app.dispose() gỡ ứng dụng và trình nghe phím.
```

Biên dịch JSX của ứng dụng cho kit, như với mọi adapter (chế độ universal của Solid, `@tv-ui/base/jsx-runtime`). Adapter tự tạo node của renderer và điền nội dung qua `@js-stack/renderer/solid`; ứng dụng không cần viết `<view>` nào.

`render` nhận tùy chọn ở tham số thứ ba:

| Tùy chọn | Mặc định | Tác dụng |
| --- | --- | --- |
| `extensions` | không có | Các tiện ích tùy chọn của adapter, mỗi tiện ích một subpath (ở dưới). Ứng dụng chỉ mang theo những tiện ích nó liệt kê. |
| `fontFamily`, `fontSize` | `sans-serif`, 30 | Font của `Text` không ghi font, và của `measureText`. |
| `announcer` | `false` | Đọc thông báo `announce` và nhãn khi có focus bằng speech synthesis của trình duyệt. |
| `animate` | `true` | Tạo chuyển động cho `transition` và việc cuộn danh sách; chế độ giảm chuyển động sẽ tắt nó. |
| `scrollDuration` | 250 | Thời gian (mili giây) một danh sách cuộn tới phần tử con đang có focus. |
| `ignoreTarget` | không có | Để các phím gõ trong phần tử DOM riêng của trang cho chính chúng: `externalTarget()` từ `@tv-ui/base` ([DOM bên cạnh canvas](/docs/new-app#dom-bên-cạnh-canvas)). |

`viestack(renderer, options)` chỉ tạo adapter, để dùng với `<HostProvider adapter={…}>`; hàm `handleKey(event)` của nó nhận phím của trang.

Renderer vẽ bằng WebGL. `@js-stack/renderer/dom` là một đầu ra tùy chọn của cùng renderer, ghi các node thành phần tử DOM (`startVieStack({ createRenderer: createDomRenderer })`); canvas vẫn là mặc định cho mọi ứng dụng, kể cả TV. Xem [Renderer DOM](/docs/dom-renderer).

## Tiện ích

Các phần tùy chọn của hợp đồng là tiện ích (extension), mỗi tiện ích một subpath, cùng tên và cùng hành vi với tiện ích của `@tv-ui/adapter-solidtv`. Truyền những tiện ích ứng dụng dùng cho `render`:

```tsx
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { overlay } from "@tv-ui/adapter-viestack/overlay";
import { focusScope } from "@tv-ui/adapter-viestack/focus-scope";
import { scroll } from "@tv-ui/adapter-viestack/scroll";
import { dragScroll } from "@tv-ui/adapter-viestack/drag-scroll";
import { focusVisible } from "@tv-ui/adapter-viestack/focus-visible";

render(() => <App />, createRenderer({ target: document.body }), {
  extensions: [overlay, focusScope, scroll, dragScroll, focusVisible],
});
```

Thứ tự giống như trên `@tv-ui/adapter-solidtv`: `dragScroll`, `touch` và `nearestVisible` đặt sau `scroll`.

### Xem ngón tay đang làm gì

`gestureDebug` ghi trạng thái trực tiếp của con trỏ lên trên trang: các ngón tay đang chạm, lớp đã nhận cú nhấn, trục đang cuộn, đà trượt, các danh sách đang chạy và những sự kiện gần nhất. Bản thân nó không nhận cú chạm nào. Dùng nó khi một cú vuốt chạy sai trên điện thoại thật: chỉ cần chụp màn hình là đọc được. Chỉ adapter này có. Đặt nó đầu tiên, và chỉ import khi cần để bundle của app không phải mang theo:

```tsx
const debug = new URLSearchParams(location.search).get("debug") === "gesture";
const extensions = [scroll, dragScroll, touch];
if (debug)
  extensions.unshift(
    (await import("@tv-ui/adapter-viestack/gesture-debug")).gestureDebug({
      events: 30,
    }),
  );
```

## So sánh với @tv-ui/adapter-solidtv

Hai adapter vượt qua cùng các bộ kiểm thử dùng chung: [bộ kiểm thử tương thích](/docs/adapters#viết-một-adapter) (`test/conformance.tsx`) và bộ kiểm thử tính năng (`test/features.tsx`), bộ này chạy mọi tiện ích bằng sự kiện con trỏ, con lăn và phím giống như trình duyệt gửi. Tính năng thiếu ở bất kỳ adapter nào sẽ làm build thất bại.

| Tính năng | `@tv-ui/adapter-solidtv` | `@tv-ui/adapter-viestack` |
| --- | --- | --- |
| Thiết lập | `createRenderer()` / `createRendererWith([...])` | `render(app, renderer, { extensions })` |
| Bộ máy focus | focus manager của @solidtv/solid | của chính adapter, trên các node của renderer |
| Chữ | atlas MSDF hoặc Canvas | Canvas2D, cần nạp web font trước |
| Chữ hoa của một dòng | nằm giữa dòng với `textBaselineMode: "cap"`, do `startSolidTV` đặt | nằm giữa dòng: renderer vẽ như vậy |
| `Box`, `Text`, `Focusable`, `List` | có sẵn | có sẵn |
| `VirtualList` | có sẵn: chỉ tạo các phần tử gần phần tử được chọn | có sẵn: chỉ tạo các phần tử gần phần tử được chọn (adapter tự giữ cửa sổ) |
| Style theo trạng thái (`$focus`, `$hover`, `$pressed`, `$disabled`) | có sẵn | có sẵn |
| Gradient của một box (`colorEnd`, `gradient`) | các màu góc của renderer (`colorTop`/`colorBottom`, `colorLeft`/`colorRight`) trên quad duy nhất của node | `colorEnd` và `gradient` của renderer trên quad duy nhất của node |
| Transition | `x`, `y`, `width`, `height`, `color`, `alpha`, `scale`, `rotation` | `x`, `y`, `width`, `height`, `color`, `alpha`, `scale`; `rotation` bị bỏ qua (xem phần thiếu sót) |
| Box `smooth` (những gì nó mang theo được vẽ tới phần lẻ của pixel) | mọi thứ đều được vẽ như vậy | một translate layer của renderer, tối đa 63; chữ khác nằm trên pixel nguyên |
| `focus(node, { instant, scroll })` | có sẵn | có sẵn |
| `parentNode`, `childNodes` | có sẵn | có sẵn |
| `onLayout` | có sẵn | có sẵn, kiểm tra sau mỗi khung hình |
| Con trỏ: hover, click, chạm, `onPointerDown`, hình con trỏ chuột | có sẵn (`usePointer`), từ sự kiện chuột và chạm | có sẵn (`usePointer`), từ pointer event, hoặc sự kiện chuột trong trình duyệt không có chúng (Chrome trước bản 55) |
| Con lăn chuyển focus (không có thanh cuộn) | có sẵn | có sẵn |
| `measureText`, `openTextInput` | có sẵn | có sẵn |
| `Image` (`fit`, phủ màu, sự kiện tải, SVG) | `@tv-ui/adapter-solidtv/image` | `@tv-ui/adapter-viestack/image` |
| `Overlay`, `bounds`, `viewport` | `@tv-ui/adapter-solidtv/overlay` | `@tv-ui/adapter-viestack/overlay` |
| `FocusScope`, `activeNode`, `hasFocusable` | `@tv-ui/adapter-solidtv/focus-scope` | `@tv-ui/adapter-viestack/focus-scope` |
| `clipboard` | `@tv-ui/adapter-solidtv/clipboard` | `@tv-ui/adapter-viestack/clipboard` |
| Tệp khi dán | `@tv-ui/adapter-solidtv/paste-files` | `@tv-ui/adapter-viestack/paste-files` |
| `frames`, `reducedMotion` | `@tv-ui/adapter-solidtv/motion` | `@tv-ui/adapter-viestack/motion` |
| `onHover` | `@tv-ui/adapter-solidtv/hover` | `@tv-ui/adapter-viestack/hover` |
| Focus đi theo con trỏ mà không cuộn gì ([`hoverFocus`](/base/pointer#focus-khi-rê-chuột)) | `@tv-ui/adapter-solidtv/hover-focus` | `@tv-ui/adapter-viestack/hover-focus` |
| `onContextMenu`, `onRightClick` | `@tv-ui/adapter-solidtv/right-click` | `@tv-ui/adapter-viestack/right-click` |
| `links`, `href` (chuột giữa, Ctrl/Cmd/Shift+nhấp, giữ OK) | `@tv-ui/adapter-solidtv/links` | `@tv-ui/adapter-viestack/links` |
| Đưa focus vào tầm nhìn, `view`, `onScroll`, `listState`, `restoreList`, lần cuộn của phím đang giữ trong `SCROLL_LAG` | `@tv-ui/adapter-solidtv/reveal` | `@tv-ui/adapter-viestack/reveal` |
| Thanh cuộn và con lăn (`scroll`) | `@tv-ui/adapter-solidtv/scroll` | `@tv-ui/adapter-viestack/scroll` |
| Nhấn và kéo để cuộn | `@tv-ui/adapter-solidtv/drag-scroll` | `@tv-ui/adapter-viestack/drag-scroll` |
| Cảm ứng | `@tv-ui/adapter-solidtv/touch` | `@tv-ui/adapter-viestack/touch` |
| `nearestVisible` | `@tv-ui/adapter-solidtv/focus-entry` | `@tv-ui/adapter-viestack/focus-entry` |
| `focusVisible` | `@tv-ui/adapter-solidtv/focus-visible` | `@tv-ui/adapter-viestack/focus-visible` |
| `fixedFocus`, `onFocusPlace`, `slideMask` (một focus mask) | `@tv-ui/adapter-solidtv/fixed-focus` | `@tv-ui/adapter-viestack/fixed-focus` |
| `truncate` (cắt chữ sau mọi ký tự còn vừa) | `@tv-ui/adapter-solidtv/truncate` | `@tv-ui/adapter-viestack/truncate` |
| `lineBreaks` (tiếng Trung, Nhật và Thái xuống dòng dù không có dấu cách) | `@tv-ui/adapter-solidtv/line-breaks` | `@tv-ui/adapter-viestack/line-breaks` |
| `textSkeleton` (các thanh ở chỗ của chữ chưa được vẽ: [Khung chờ cho chữ](/docs/text-skeleton)) | `@tv-ui/adapter-solidtv/text-skeleton`: khi phông đang tải | `@tv-ui/adapter-viestack/text-skeleton`: khi các dòng chờ được vẽ |
| `scrollPastEnd` (focus cố định đến mục cuối) | `@tv-ui/adapter-solidtv/scroll-past-end` | `@tv-ui/adapter-viestack/scroll-past-end` |
| `scrollMargin` (khoảng chừa quanh hàng có focus) | `@tv-ui/adapter-solidtv/scroll-margin` | `@tv-ui/adapter-viestack/scroll-margin` |
| `springScroll` (phím giữ lướt đều bằng lò xo) | `@tv-ui/adapter-solidtv/spring-scroll` | `@tv-ui/adapter-viestack/spring-scroll` |
| `overscroll` (danh sách kéo quá mép rồi bật về) | `@tv-ui/adapter-solidtv/overscroll` | `@tv-ui/adapter-viestack/overscroll` |
| `pullToRefresh` (kéo trang xuống từ đầu để làm mới) | `@tv-ui/adapter-solidtv/pull-to-refresh` | `@tv-ui/adapter-viestack/pull-to-refresh` |
| `LiveTexture` (canvas, bitmap hay video trực tiếp) | `@tv-ui/adapter-solidtv/live-texture` | `@tv-ui/adapter-viestack/live-texture` |
| `Backdrop` (một box vẽ thành bản làm mờ của những gì phía sau nó) | `@tv-ui/adapter-solidtv/backdrop`: phần canvas dưới box được sao chép ngay chỗ box được vẽ, rồi giảm một nửa và làm mờ; chỉ sao chép và làm mờ khi các op và đỉnh trước box thay đổi | `@tv-ui/adapter-viestack/backdrop`, dựa trên `@js-stack/renderer/backdrop`: các quad phía sau box được vẽ lại vào một texture nhỏ, chỉ khi một trong số chúng, một layer bên dưới hoặc chính box thay đổi |
| `setViewport` (đổi kích thước stage không tải lại), `useViewport()` reactive | `@tv-ui/adapter-solidtv/live-viewport`: các chương trình của renderer được dựng lại một lần, cho stage có kích thước thay đổi được | `@tv-ui/adapter-viestack/live-viewport`, dựa trên `@js-stack/renderer/resize` |
| `setCursor`, bộ gõ cạnh con trỏ soạn thảo, `global`, `ignoreWhileEditing` và `onHoverWithin` của `FocusScope` | `@tv-ui/adapter-solidtv/desktop` | `@tv-ui/adapter-viestack/desktop` |
| `pointerTarget` (một box nhận con trỏ ở nơi không có focusable: vùng tiêu đề của dialog) | `@tv-ui/adapter-solidtv/pointer-target` | `@tv-ui/adapter-viestack/pointer-target` |
| `gestures` (một box nhận mọi ngón tay của một cú chụm, chuột và con lăn ở nơi không có focusable: Picture Viewer) | `@tv-ui/adapter-solidtv/gestures` | `@tv-ui/adapter-viestack/gestures` |
| `pagePlace` (nơi một node hiện trên trang, theo từng khung hình, cho một phần tử DOM đặt trên canvas: [Ad Slot](/components/ad-slot)) | `@tv-ui/adapter-solidtv/page-place`: vị trí tuyệt đối của renderer, cắt theo mỗi box `clipping` | `@tv-ui/adapter-viestack/page-place`: hình chữ nhật hiện tại của node, cắt theo mỗi box `clip` |
| `ref` | một `ElementNode` | một `Node` của @js-stack/renderer |
| Props riêng của thư viện trên box của kit | của @solidtv/solid, qua declaration merging | không có, trừ ba props các block dùng (ở dưới) |

Các block truyền vài props của @solidtv/solid cho box thường: `src` và `onEvent` (`loaded`, `failed`) cho ảnh của card, và `forwardStates` trên card, để ảnh của nó vẽ vòng focus. Adapter hiểu ba props này, nên các block vẽ giống như trên `@tv-ui/adapter-solidtv`. Giống ở đó, một box có `src` chỉ được vẽ bằng ảnh của nó: `color` của box là màu phủ (tint) của ảnh, không bao giờ là màu nền, nên không có gì được vẽ cho tới khi ảnh tải xong và màu skeleton của artwork hiện trong lúc tải, không phải một box trắng. Bài kiểm thử conformance "an image box paints nothing until its image is in" kiểm tra điều này trên cả hai adapter.

Card còn đặt `textGroup` trên box ngoài cùng, một prop chỉ của adapter này (`@tv-ui/adapter-viestack` khai báo kiểu cho mọi box; `@tv-ui/adapter-solidtv` bỏ qua nó): đó là `textGroup` của renderer, đọc một lần. Renderer raster một dòng chữ mới trong giới hạn thời gian của mỗi frame, nên tiêu đề của card có thể chờ một frame hoặc hơn trong khi phụ đề, một năm mà nhiều card dùng chung, đã có trên atlas và hiện một mình. Trong một text group, không chữ nào được vẽ cho tới khi mọi chữ của box có đủ các dòng, và chúng hiện cùng một frame.

## Thiếu sót

Những gì `@js-stack/renderer` chưa có, và adapter xử lý thế nào:

| Thiếu trong renderer | Trong adapter |
| --- | --- |
| Không xoay (chỉ dịch chuyển và phóng to đều) | `rotation` bị bỏ qua; bài kiểm thử tương ứng được bỏ qua. Đây là tính năng duy nhất adapter không làm được. |
| Không có SVG (ảnh được giải mã thành bitmap) | Một SVG, ví dụ [Icon](/components/icon), được vẽ thành bitmap bằng kích thước box nhân tỉ lệ điểm ảnh của renderer (không dưới 1), như `@tv-ui/adapter-solidtv` vẽ, nên nét mảnh vẫn sắc nét trên màn hình mật độ cao. |
| `color` của một node là màu nền dưới ảnh, không phải màu phủ (tint) | `color` của một ảnh chỉ phủ màu lên chính ảnh: ảnh được vẽ thành bitmap nhân với màu đó (mỗi màu một lần), nên một [Icon](/components/icon) có màu không còn vẽ ra một ô vuông. Ảnh khác nguồn (cross-origin) không có CORS thì không đọc lại được và giữ nguyên màu gốc. |
| Không có `fit` cho SVG | `fit`, `onLoad` (với kích thước của file) và `onError` của một ảnh raster là của chính renderer, nên file chỉ được tải một lần, bởi bộ giải mã của renderer. `contain` và `cover` của một SVG được bố trí theo kích thước mà lần tải của trình duyệt cho biết: chừa viền, hoặc cắt bớt. |
| Chỉ tạo chuyển động cho `x`, `y`, `scale` và `alpha` | `width`, `height` và `color` được adapter chuyển dần theo ticker của renderer. |
| Hàng hoặc cột cộng `x` và `y` riêng của phần tử con vào chỗ đường xếp đặt nó, cả theo chiều của đường | Theo chiều của đường, chỉ đường xếp mới đặt box; theo chiều ngang của đường, box giữ `x` của nó trong cột (và `y` trong hàng), như hợp đồng của kit. Danh sách cuộn theo chỗ đường xếp đặt mỗi phần tử con cộng với độ lệch riêng của nó. |
| Không có callback bố cục | `onLayout` được kiểm tra sau mỗi khung hình. |
| Vùng cắt là hình chữ nhật | Box bo góc cắt phần tử con theo góc vuông. |
| Viền chỉ được vẽ bên trong node | Viền có `offset` (vòng focus bên ngoài) là một node con nằm ngoài layout, vươn ra `offset + width` khỏi box: nó theo kích thước và bán kính của box và không làm dịch chuyển gì. Một box tự cắt con của nó thì cũng cắt vòng này, nên kit vẽ vòng viền trên box nằm cạnh nội dung bị cắt (ảnh của card, slide của carousel). |
| Không có hit-test, phím hay con trỏ | Tất cả nằm trong adapter: mô hình focus của kit, hit-test trên khung của các node, và con lăn, kéo, cảm ứng từ sự kiện của canvas. |
| `./virtual` đặt phần tử theo kích thước cố định | `VirtualList` tự giữ cửa sổ: nó tạo các phần tử gần phần tử được chọn, và padding thay chỗ cho phần còn lại, theo kích thước các phần tử đã tạo. |

Renderer mà adapter đang ghim (stack PR #13) nay đã có `fit` của ảnh cùng sự kiện tải và lỗi, callback bố cục và độ lệch của phần tử con. Adapter đã đọc độ lệch này, và ảnh của một box thường (ảnh của card) báo `loaded` và `failed` từ chính sự kiện của renderer, khi ảnh đã được vẽ, nên khung giữ chỗ của nó còn đó cho tới lúc ấy; extension `Image` cũng lấy `fit` và sự kiện của ảnh raster từ renderer (trình duyệt chỉ tải file cho một SVG hay một ảnh phủ màu, thứ renderer không vẽ được); việc kiểm tra `onLayout` mỗi khung hình sẽ nhường cho renderer trong một thay đổi sau, còn cửa sổ `VirtualList` thì khi danh sách ảo của renderer tự đo phần tử. SVG, phủ màu và xoay giữ nguyên cho tới khi renderer có chúng.

## Chạy thử

`apps/viestack` là một màn hình nhỏ gồm các block (thanh điều hướng, hero, ba hàng card, một dialog) trên adapter này với mọi tiện ích, một màn hình tìm kiếm ở `#search` và một lưới card dài ở `#grid`:

```bash
pnpm build
pnpm --filter viestack-example dev
```

Mở tại http://localhost:5175 (bảng tìm kiếm ở http://localhost:5175/#search, lưới ở http://localhost:5175/#grid). Phím mũi tên, Enter và Escape điều khiển; chuột hover, click, kéo và lăn được, trang có thanh cuộn, và ngón tay chạm và vuốt được.

![Một hàng card đã cuộn tới card có focus](/images/adapter-viestack/3-rail-scrolled.jpg)

![Một dialog: focus ở bên trong, và trở lại nút More info khi đóng](/images/adapter-viestack/6-dialog.jpg)

![Bảng tìm kiếm: focus ở kết quả cuối của hàng đầu, hàng này đứng yên](/images/adapter-viestack/9-search.jpg)
