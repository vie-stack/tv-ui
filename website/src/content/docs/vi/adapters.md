---
title: Adapter
description: Cách tv-ui vẽ qua bất kỳ thư viện giao diện TV nào, và một adapter cung cấp những gì.
group: Guide
order: 2
---

Component của tv-ui không bao giờ tự tạo phần tử của một thư viện giao diện TV. Chúng được dựng từ một vài **host component** (`Box`, `Text`, `Focusable`, `List`, `VirtualList`) và ba dịch vụ (nhập liệu bằng con trỏ, thông báo cho trình đọc màn hình, focus). Một **adapter** cung cấp những thứ này cho một thư viện cụ thể. Đổi adapter là mọi component sẽ vẽ qua thư viện khác, với cùng props và cùng hành vi.

| Adapter | Vẽ bằng | Trạng thái |
| --- | --- | --- |
| `@tv-ui/adapter-solidtv` | @solidtv/solid và @solidtv/renderer (WebGL hoặc Canvas) | Đã có |
| [`@tv-ui/adapter-viestack`](/docs/adapter-viestack) | @js-stack/renderer (WebGL1) | Đã có, còn [thiếu sót](/docs/adapter-viestack#thiếu-sót) |

## Chọn adapter

Ứng dụng chọn adapter một lần, ở gốc, bằng `HostProvider`; trang [Bắt đầu](/docs/getting-started) hướng dẫn thiết lập cho `@tv-ui/adapter-solidtv`, với `createRenderer` làm sẵn việc đó cho bạn. Nếu không có adapter, component đầu tiên của kit sẽ ném lỗi `tv-ui: no adapter`.

```tsx
import { HostProvider } from "@tv-ui/component";
import { solidtv } from "@tv-ui/adapter-solidtv";

<HostProvider adapter={solidtv}>
  <App />
</HostProvider>;
```

## Bộ từ vựng dùng chung

Mọi thứ mà các component của kit thiết lập đều đi qua một bộ từ vựng duy nhất, được mô tả ở trang [Host component](/base/host): vị trí và kích thước, `direction`, `gap`, `padding`, `justify`, `align`, `grow`, `color`, `radius`, `border`, `alpha`, `scale`, `clip`, `hidden`, các trạng thái `$focus`, `$pressed` và `$disabled`, và transition với [easing](/base/theme#easing) theo tên hoặc cubic-bezier. Mỗi adapter ánh xạ bộ từ vựng đó sang thư viện của nó. Code viết bằng bộ từ vựng này chạy được trên mọi adapter.

## Props riêng của thư viện

Adapter có thể cho phép host component nhận cả props riêng của thư viện nó dùng. `@tv-ui/adapter-solidtv` làm điều này bằng declaration merging của TypeScript: khi đã cài adapter, `Box`, `Button` và các component khác cũng nhận node props của @solidtv/solid (shader, effect, hàm xử lý phím, các tùy chọn flex mà kit không dùng chung), và chuyển thẳng chúng xuống.

Những props này **không dùng chung được**: adapter khác sẽ bỏ qua chúng, hoặc kiểu dữ liệu của nó sẽ từ chối chúng. Chỉ dùng chúng ở những phần của ứng dụng sẽ luôn chạy trên thư viện đó.

`ref` trên một component của kit trả về node của adapter: với `@tv-ui/adapter-solidtv` đó là một `ElementNode`.

## Cách kit được biên dịch

Code của kit không chứa phần tử gốc nào (không có `<view>` hay `<text>`): chỉ có component. JSX của nó được biên dịch thành ba hàm trợ giúp (`createComponent`, `mergeProps`, `memo`) lấy từ chính `solid-js`, thông qua `@tv-ui/base/jsx-runtime`. Vì vậy các package đã phát hành không import renderer nào, và một bản build dùng được cho mọi adapter. Chỉ adapter, và ứng dụng của bạn, mới biên dịch JSX cho một renderer cụ thể.

## Viết một adapter

Adapter là một object hiện thực `HostAdapter` từ `@tv-ui/base`:

```ts
interface HostAdapter {
  readonly name: string;
  Box: Component<BoxProps>;
  Text: Component<TextProps>;
  Focusable: Component<FocusableProps>;
  List: Component<ListProps>;
  VirtualList: <T>(props: VirtualListProps<T>) => Element;
  usePointer(options: PointerOptions): void;
  announce(message: string, options?: AnnounceOptions): void;
  focus(node: HostNode, options?: { instant?: boolean }): void;
  measureText(text: string, font: TextFont): number;
  openTextInput(session: TextInputSession): TextInputHandle | null;
}
```

- `Focusable` là một `Box` có thể nhận focus: Enter, một cú click hoặc chạm sẽ gọi `onPress`; nó bị bỏ qua khi `disabled`; `label` là nội dung trình đọc màn hình đọc lên; `onFocusChange` báo khi focus thay đổi; `reach` là khoảng vòng focus của nó vượt ra ngoài hộp, khoảng một danh sách cuộn bằng phím giữ quanh nó (một Focusable có style dưới theme nhận khoảng của vòng focus cộng một lề nhỏ).
- `List` di chuyển focus giữa các phần tử con bằng các phím mũi tên theo `orientation` của nó, bỏ qua các phần tử con bị vô hiệu hóa, và báo `onSelectedChange`. Focus đến mà không qua các phím mũi tên của nó (một lệnh `focus` vào sâu bên trong, một phím đi vào danh sách mà con trỏ đã cuộn) sẽ chọn phần tử con đang giữ focus, để phím mũi tên kế tiếp đi tiếp từ đó, và cuộn nó vào tầm nhìn đúng chỗ các phím mũi tên lẽ ra để nó. `VirtualList` làm điều tương tự nhưng chỉ render các mục ở gần mục đang chọn.
- `announce` đọc một thông báo qua trình đọc màn hình của nền tảng; `focus` chuyển focus tới một node, và với `instant` thì đặt ngay các danh sách quanh nó, không có chuyển động cuộn hay chuyển động focus (focus trả lại khi bấm Back).
- `Focusable` đưa mọi phím tới `onKeyDown` trước, và mọi lần nhấn, theo tọa độ của chính node, tới `onPointerDown`; lần nhấn mà nó nhận được theo sau bởi `onPointerMove` và `onPointerUp`, bằng chuột và bằng cảm ứng; một `Box` báo kích thước của nó qua `onLayout`.
- `measureText` trả về độ rộng của một đoạn văn bản theo số đo font của thư viện. `openTextInput` mở phần nhập văn bản của nền tảng cho một [Input](/base/input) bắt đầu chỉnh sửa, để bàn phím ảo, bộ gõ và thao tác dán tới được nó; nó trả về `null` ở nơi không có, và khi đó ô nhập tự nhận phím.

Repository chạy một **bộ kiểm thử tương thích** (conformance suite) cho mọi adapter: nó render các component của kit qua adapter và kiểm tra việc bấm, nhãn, trạng thái vô hiệu hóa, bố cục, style khi có focus, điều hướng danh sách, toggle, trình xử lý phím và con trỏ (nhấn, kéo, cảm ứng), đo văn bản, và chỉnh sửa và chọn trong một Input. Bộ kiểm thử dùng chung thứ hai, **bộ kiểm thử tính năng** (`test/features.tsx`), chạy mọi tiện ích tùy chọn ở dưới bằng sự kiện con trỏ, con lăn và phím giống như trình duyệt gửi. Một adapter mới phải vượt qua trọn vẹn cả hai bộ trước khi phát hành; chỉ được bỏ qua những bài mà renderer của nó không vẽ được, mỗi bài được ghi là một thiếu sót trên trang của adapter.

### Tính năng adapter tùy chọn

Một số phần của `HostAdapter` không bắt buộc, dành cho các tính năng mà ứng dụng tự chọn dùng: `Overlay` và `bounds(node)` (một lớp phía trên ứng dụng, và vị trí của một node trên stage; `layerOf(node)` cho biết node nằm trong lớp nào, để lớp đang mở giữ được focus), `FocusScope`, `viewport()`, `activeNode()` và `hasFocusable(node)` (một phần của cây focus nhận các phím còn lại, kích thước stage, node đang có focus (null khi nó đã bị gỡ khỏi stage), một node có thứ gì để focus không: cho dialog và các overlay khác), `parentNode(node)` và `childNodes(node)` (cây node của kit, cùng `focus(node, { instant: true })`, hiện focus ngay, không có chuyển động cuộn hay focus: để trả focus khi Back trong [`@tv-ui/app`](/docs/new-app); và `focus(node, { scroll: false })`, không cuộn danh sách nào, như focus của một cú click: cho focus mà một layer trả lại khi đóng), `clipboard` (`writeText`, `read`), `links` (mở một URL tại chỗ, trong thẻ mới hay cửa sổ mới, bảng chia sẻ, liên kết dưới con trỏ; xem [Link](/base/link)), `onContextMenu`, `onHover` và `href` của `Focusable`, `onRightClick(listener)` (cú click chuột phải mà không focusable nào nhận, kèm thứ nằm dưới nó: cho [Context Menu](/base/context-menu) của ứng dụng), tệp trong `TextInputSession.onPaste(text, data)`, `frames` và `reducedMotion` (đồng hồ của các hoạt ảnh lặp và cài đặt giảm chuyển động của nền tảng), `scroll` (vị trí cuộn của một danh sách, con trỏ và con lăn cho một [Scroll Bar](/base/scroll-bar)), `focusVisible()` (dáng focus có hiện hay không: `false` khi con trỏ đang được dùng, được đọc bởi các component tự vẽ dáng focus từ trạng thái focus của riêng chúng), cùng `view(node, orientation)` với `onScroll(callback)` (phần nào của một node đang hiện, và một lần gọi sau mỗi lần cuộn: một lưới dài dùng chúng để chỉ tạo các hàng ở gần vùng nhìn, dãy thẻ dài chỉ tạo các thẻ ở gần; xem [Host components](/base/host#một-node-hiện-ở-đâu)). Component dùng đến chúng sẽ kiểm tra trước và vẫn chạy khi thiếu. Một `HostAdapterExtension` là hàm `(adapter) => adapter` thêm một phần như vậy; `extendAdapter(adapter, ...extensions)` áp dụng chúng. `@tv-ui/adapter-solidtv` cung cấp `overlay`, `focusScope`, `rightClick`, `links` (nhấp chuột giữa hoặc Ctrl/Cmd+nhấp mở một liên kết trong thẻ mới, Shift+nhấp trong cửa sổ mới, giữ OK mở menu của liên kết; nó áp dụng `rightClick`; xem [Link](/base/link#tiện-ích-links)), `hover`, `clipboard`, `pasteFiles`, `motion`, `scroll`, `dragScroll`, `arrows` (phím mũi tên đi tới thứ đang vẽ ở phía đó, trang dừng ở đúng đầu và cuối của nó, văn bản dài được đọc từng bước; `drawnArrows` báo cho các component, và các phím mũi tên riêng của chúng khi đó nghỉ; xem [Quy tắc focus](/docs/focus-rules)), `nearestVisible` (một phím đi vào danh sách mà con trỏ đã cuộn sẽ rơi vào thứ đang hiện, và một phím mũi tên từ một hàng nó đã cuộn khuất sẽ rơi vào hàng gần nhất đang hiện), `focusVisible` (dáng focus ẩn khi con trỏ đang được dùng và hiện lại ở phím kế tiếp), `reveal` (đưa focus vào vùng nhìn thấy dù nó đến bằng cách nào, kèm `view` và `onScroll`, và giữ lần cuộn của một phím đang giữ cách đích của nó không quá hai bước; `scroll` áp dụng nó), `fixedFocus` (`fixedFocus` và `onFocusPlace` của List: focus đứng yên ở một chỗ trong khi danh sách cuộn bên dưới, cho một [focus mask](/base/list#focus-cố-định); nó áp dụng `reveal`), `scrollPastEnd` (`scrollPastEnd` của List: một danh sách có `fixedFocus` cuộn qua khỏi mục cuối, để focus giữ chỗ của nó đến tận cuối; nó áp dụng `fixedFocus`), `scrollMargin` (`scrollMargin` của List: hàng có focus chừa khoảng cách với đỉnh và đáy vùng nhìn khi remote cuộn; xem [Khoảng chừa khi cuộn](/base/list#khoảng-chừa-khi-cuộn); nó áp dụng `reveal`), `truncate` (văn bản bị cắt bởi `maxLines` giữ mọi ký tự còn vừa trước `…`, không chỉ các từ trọn vẹn; xem [Cắt chữ](/base/host#cắt-chữ)), `touch` (ngón tay trên điện thoại hoặc máy tính bảng: chạm không hover, vuốt để cuộn, trang không phóng to), `springScroll` (phím remote cuộn danh sách bằng lò xo, nên phím giữ lướt đều trên TV chậm; xem [Cuộn bằng lò xo](/docs/spring-scroll); nó áp dụng `reveal`), `overscroll` (`overscroll` của List: con trỏ kéo danh sách quá mép như dây thun và nó bật về; xem [Kéo quá mép](/docs/overscroll); nó áp dụng `scroll`), `liveTexture` (`LiveTexture`: canvas, bitmap hay video của chính trang trong một box, tải lên tại chỗ và giải phóng khi gỡ; xem [Live Texture](/base/live-texture)), `backdrop` (`Backdrop`: một box vẽ thành bản làm mờ của những gì phía sau nó, chỉ làm mờ lại khi những thứ đó thay đổi, vẽ màu của chính nó khi GPU không làm được; xem [Backdrop](/components/backdrop)), `liveViewport` (`setViewport(width, height, scale)`: đổi kích thước stage mà không tải lại; xem [Đổi kích thước trực tiếp](/docs/new-app#đổi-kích-thước-trực-tiếp)) và `desktop` (`setCursor`, cửa sổ gợi ý của bộ gõ cạnh con trỏ soạn thảo, cùng `global`, `ignoreWhileEditing` và `onHoverWithin` của `FocusScope`) và `pointerTarget` (`pointerTarget(node, target)`: một box nhận cú nhấn, di chuyển và con trỏ của chuột hay ngón tay ở nơi không có focusable, cho [vùng tiêu đề của dialog kéo để đóng](/components/dialog#vùng-tiêu-đề)) và `gestures` (`gestureTarget(node, target)`: một box nhận mọi ngón tay của một cú chụm, chuột và con lăn ở nơi không có focusable, cho [Picture Viewer](/blocks/picture-viewer)) và `pullToRefresh` (`pullTarget(node, target)`: một box nhận cú kéo xuống từ đầu trang bên trong nó, cho [Pull to Refresh](/components/pull-to-refresh)) và `pagePlace` (`pagePlace(node, callback)`: nơi một node hiện trên trang tính bằng pixel CSS, theo từng khung hình, cắt theo các box clip quanh nó và là `null` khi bị overlay che, cho một phần tử DOM đặt trên canvas: [Ad Slot](/components/ad-slot)) thành các module riêng, nên ứng dụng không import module nào thì không phải mang module đó theo:

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";
import { rightClick } from "@tv-ui/adapter-solidtv/right-click";

const { render } = createRendererWith([overlay, rightClick]);
```

Bộ kiểm tra tuân thủ cũng kiểm tra từng phần: overlay vẽ phía trên ứng dụng, nhận focus và lần nhấn, báo lần nhấn bên ngoài, xếp chồng theo `layer` và cho lần nhấn đi qua khi `inert`; focus scope chuyển tiếp các phím còn lại, giữ các phím mũi tên và báo focus bên trong; `bounds` trả về tọa độ stage; nhấp chuột phải tới được `onContextMenu`; lướt qua tới được `onHover`; clipboard sao chép rồi đọc lại được; và `frames` cho một hoạt ảnh lặp chạy rồi dừng khi được yêu cầu. `scroll`, `dragScroll`, `touch`, `reveal` (cùng `view` và `onScroll`), `nearestVisible`, `focusVisible`, `fixedFocus`, `scrollPastEnd` và `scrollMargin` đọc các vị trí do bố cục tính ra, điều mà adapter kiểm thử không tính, nên bộ kiểm thử tính năng kiểm tra chúng trên `@tv-ui/adapter-solidtv` và `@tv-ui/adapter-viestack`: con lăn và núm của thanh cuộn cuộn được danh sách, OK sau khi lăn đưa focus trở lại tầm nhìn, kéo và vuốt cuộn được, một lưới dài chỉ tạo các hàng ở gần và dãy thẻ dài chỉ tạo các thẻ ở gần, một phím đi vào danh sách đã cuộn rơi vào thứ đang hiện, dáng focus ẩn khi dùng con trỏ, và một danh sách có `fixedFocus` giữ focus ở chỗ của nó, mask đứng yên khi cuộn, qua phím, khi đi vào, khi Back, với con lăn và khi kéo, và với `scrollPastEnd` đến tận mục cuối; một danh sách có `scrollMargin` giữ hàng có focus giữa các khoảng chừa qua các phím, khi Back và với phím mũi tên sau con lăn, còn click và con lăn vẫn dời nó như trước; với `links`, nhấp chuột giữa, Ctrl/Cmd+nhấp và Shift+nhấp mở một liên kết qua `window.open` và không bấm gì, nhấp phải, giữ OK và giữ ngón tay mở menu riêng của liên kết, và liên kết dưới con trỏ là của chip; với `truncate`, văn bản bị cắt bởi `maxLines` vừa độ rộng của nó, thêm một ký tự nữa thì không vừa, không còn khoảng trắng trước `…`, trong nhiều dòng chỉ dòng cuối bị cắt, và dấu tiếng Việt không bao giờ bị tách khỏi chữ của nó. `liveTexture`, `backdrop` và `liveViewport` có bộ kiểm thử riêng trên cả hai (`test/live.tsx`), đếm texture, số lần tải lên và giải phóng trên một GPU giả lập, và các lượt vẽ của backdrop: vẽ lại khi một box phía sau di chuyển, không vẽ lại khi một box phía trên thay đổi, và vẽ màu của nó trên GPU không vẽ được vào texture. [`@tv-ui/adapter-viestack`](/docs/adapter-viestack#tiện-ích) cung cấp cùng các tiện ích đó, mỗi tiện ích một subpath.

## Giới hạn

- Kit cần Solid 2. Signal và props chạy trên mọi engine hỗ trợ ES2015 trở lên. Store và projection của Solid 2 cần `Proxy` (Chromium 49 trở lên); bản thân kit không dùng chúng.
- Animation, đo văn bản và bố cục thuộc về thư viện của adapter, nên thời gian chuyển động và chỗ xuống dòng có thể hơi khác nhau giữa các adapter.
- Có thể thêm các thư viện giao diện TV khác theo cùng cách, miễn là giấy phép của chúng cho phép adapter phụ thuộc vào chúng.
