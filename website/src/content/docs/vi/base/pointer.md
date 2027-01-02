---
title: Pointer
description: Bật nhập liệu bằng chuột, Magic Remote và cảm ứng cho mọi component.
group: Base
order: 14
---

`usePointer` bật nhập liệu bằng con trỏ cho toàn bộ ứng dụng: LG Magic Remote, chuột trên máy tính, trackpad hoặc cảm ứng. Adapter cung cấp tính năng này: `@tv-ui/adapter-solidtv` kiểm tra va chạm (hit-test) trên cây node, và mọi component của tv-ui đều được xây dựng để hoạt động với nó. Remote vẫn hoạt động y như trước. Focus của phím và con trỏ tách biệt nhau: rê chuột chỉ đánh dấu thứ nằm dưới con trỏ, còn focus chỉ di chuyển bằng một phím, một cú click hoặc một cú chạm. Ứng dụng muốn focus đi theo con trỏ thì bật riêng: xem [Focus khi rê chuột](#focus-khi-rê-chuột).

## Import

```tsx
import { usePointer } from "@tv-ui/base";
// or, with the styled kit:
import { usePointer } from "@tv-ui/component";
```

## Cách dùng

Gọi hàm này một lần, gần gốc ứng dụng. Với `@tv-ui/adapter-solidtv`, hãy gọi sau `useFocusManager` của @solidtv/solid:

```tsx
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { useFocusManager } from "@solidtv/solid/primitives";
import { usePointer } from "@tv-ui/component";

const { render } = createRenderer();

render(() => {
  useFocusManager();
  usePointer();
  return <Home />;
});
```

Bật và tắt khi ứng dụng đang chạy, ví dụ từ một mục cài đặt:

```tsx
const [pointerOn, setPointerOn] = createSignal(true);

usePointer({ enabled: pointerOn });
```

## Tùy chọn

| Tùy chọn | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `enabled` | `boolean \| () => boolean` | `true` | `false` tắt con trỏ cho toàn bộ ứng dụng. Một accessor sẽ bật và tắt con trỏ theo giá trị của nó; khi tắt, không có listener con trỏ nào được gắn. |
| `root` | `HostNode` | node gốc của ứng dụng | Node mà con trỏ hit-test trong cây con của nó, lấy từ một `ref` (một `ElementNode` với adapter-solidtv). |
| `throttle` | `number` | `100` | Khi con trỏ di chuyển, giao diện hover di chuyển tối đa một lần trong mỗi khoảng bấy nhiêu mili giây. |
| `respectClipping` | `boolean` | `false` | Hit-test cả các phần tử con được vẽ ra ngoài biên của phần tử cha. Chỉ box có `clip` mới cắt bỏ cây con của nó. |

## Con trỏ làm gì

- **Rê chuột** gán trạng thái `$hover` cho component nhận focus được nằm dưới con trỏ, và không làm gì khác: focus vẫn ở chỗ cũ, mục `selected` của một [List](/base/list) cũng vậy. Phím mũi tên tiếp theo đi tiếp từ focus, dù con trỏ ở đâu. Một phím thật cũng gỡ giao diện hover (con trỏ chuột thường ẩn đi lúc đó); lần di chuột tiếp theo sẽ hiện lại. Component đang có focus chỉ hiện giao diện focus của nó khi giao diện đó đang hiện: có rê chuột hay không, nó vẫn trông như nhau. Khi [`focusVisible`](/docs/adapters) của adapter ẩn giao diện đó dưới chuột, component đang có focus trông như mọi component khác, nên nó cũng nhận giao diện hover (một nút màn hình đã trao focus, một thẻ vừa được click); phím tiếp theo lại chỉ hiện giao diện focus của nó.
- **Click** chuyển focus tới component dưới con trỏ và bấm nó, đi qua đúng con đường của phím Enter, như một cú click trong ứng dụng máy tính: một [Button](/base/button) gọi `onPress`, một [Toggle](/base/toggle), [Switch](/components/switch) hoặc [Checkbox](/components/checkbox) đổi trạng thái. Mỗi danh sách bao quanh nó chọn nó, nên phím mũi tên tiếp theo đi tiếp từ đó. Như trên một trang web, nút phải được nhấn xuống và nhả ra trên cùng một component: một cú bấm trượt sang component khác (remote con trỏ bị lệch trong lúc giữ nút) không bấm component nào và để nguyên focus ở chỗ cũ. Một cú chạm trên màn hình cảm ứng cũng là một cú click. Với extension `touch` của adapter, cú chạm không hiện kiểu hover trên đường đi (xem [Cảm ứng](/components/scroll-bar#cảm-ứng-điện-thoại-và-máy-tính-bảng)).
- **Nhấn và kéo** tới component nhận chúng, như [Input](/base/input): kéo để chọn văn bản, chạm để chỉnh sửa, nhấn giữ để chọn một từ. Ở những chỗ khác, vuốt vẫn cuộn trang như thường; với [`dragScroll`](/components/scroll-bar#kéo-để-cuộn) của adapter, trên một danh sách có các mục dài quá chỗ nó hiện (có Scroll Bar hay không), vuốt cuộn danh sách đó.
- **Nhấn** gán trạng thái `$active` cho component mà ngón tay (hoặc bút) đang nhấn, như các control của điện thoại hiện một lần nhấn: 80 ms sau khi ngón tay chạm xuống nó (có focus hay không), nên một lần cuộn bắt đầu ngay không bao giờ làm nó chớp, và trong 100 ms sau một lần chạm ngắn hơn thế. Nó mất đi, mờ dần trong 150 ms, khi ngón tay nhấc lên, khi trình duyệt hủy lần chạm, và khi lần nhấn trở thành một cú kéo hoặc vuốt (vượt quá ngưỡng của một cú chạm: 10 điểm ảnh CSS), lúc đó không bấm gì cả; một lần nhấn chỉ để dừng một danh sách đang trôi hoặc nhấn lên thanh cuộn thì không hiện gì. Chuột và remote không bao giờ gán nó, nên một laptop có màn hình cảm ứng hiện nó khi ngón tay chạm và không hiện khi click. Component bị vô hiệu hóa không bao giờ hiện nó.
- **Con lăn** gửi các phím mũi tên tới thứ đang có focus, nên nó cuộn danh sách y như remote (giao diện hover vẫn giữ). Lăn xuống và lăn lên là Down và Up; lăn ngang hoặc vuốt trên trackpad là Right và Left. Các sự kiện con lăn trong vòng 250 ms được gộp thành một bước. Một danh sách có [Scroll Bar](/base/scroll-bar) (và `scroll` của adapter) nhận con lăn phía trên nó trước và cuộn theo từng điểm ảnh.
- **Hình con trỏ chuột** đổi như trên một trang web: `pointer` khi nằm trên một component mà click sẽ bấm được và trên một [Scroll Bar](/base/scroll-bar), còn ở những chỗ khác là con trỏ mặc định của trang. Với `dragScroll` của adapter, nó là `grab` trên phần còn lại của một danh sách kéo được, và `grabbing` khi đang kéo (xem [Kéo để cuộn](/components/scroll-bar#kéo-để-cuộn)). Một phím thật, hoặc chuột rời khỏi trang, trả lại con trỏ mặc định của trang, nên một ứng dụng ẩn con trỏ trong chế độ phím bằng CSS vẫn giữ nó ẩn.
- Component **bị vô hiệu hóa** không bị con trỏ chạm tới: rê chuột lên nó không hiện gì và giữ con trỏ mặc định của trang (không phải `pointer`), và click vào nó không làm gì cả.
- Node có `alpha` bằng 0 cũng không bị chạm tới.

## Focus khi rê chuột

Mặc định, rê chuột không di chuyển focus. Trên TV có remote con trỏ, ứng dụng có thể muốn mục nằm dưới con trỏ chính là mục có focus, với cùng kiểu focus mà phím mũi tên cho. Đó là extension tùy chọn `hoverFocus` của adapter, mặc định tắt và giống nhau ở cả hai adapter. Nó chạy cùng con trỏ (`usePointer`):

```tsx
import { render } from "@tv-ui/adapter-viestack";
import { hoverFocus } from "@tv-ui/adapter-viestack/hover-focus";

render(() => <App />, renderer, { extensions: [hoverFocus] });
```

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { hoverFocus } from "@tv-ui/adapter-solidtv/hover-focus";

const { render } = createRendererWith([hoverFocus]);
```

Với `@tv-ui/app`, thêm nó vào hàm khởi động. Bỏ [`focusVisible`](/base/host#dáng-focus-khi-dùng-con-trỏ), extension mà hàm khởi động bật sẵn và ẩn kiểu focus trong lúc con trỏ đang được dùng:

```tsx
import { startVieStack } from "@tv-ui/app/viestack";
import { hoverFocus } from "@tv-ui/adapter-viestack/hover-focus";

const { render } = await startVieStack({
  add: [hoverFocus],
  off: ["focusVisible"],
});
```

- **Nó focus vào đâu:** component đang bật nằm dưới con trỏ. Các danh sách bao quanh chọn nó, nên phím mũi tên kế tiếp đi tiếp từ đó, và nó được đọc lên như khi remote di chuyển tới. Khi dưới con trỏ không có gì nhận focus, focus ở yên chỗ cũ: nó không bao giờ bị mất.
- **Không cuộn:** mục nhận focus ngay tại chỗ nó đang hiện. Một card bị mép màn hình cắt vẫn bị cắt, không hàng hay trang nào di chuyển. Phím mũi tên kế tiếp cuộn như thường lệ.
- **Chỉ khi thật sự di chuyển:** con trỏ nhận focus khi nó dời tới chỗ khác. Con trỏ đứng yên không bao giờ giành lại focus sau một phím mũi tên, kể cả khi trang cuộn bên dưới nó. Sự kiện đầu tiên sau khi khởi động chỉ cho biết con trỏ đang ở đâu.
- **Để yên:** một lần kéo (đang giữ nút), ngón tay, những gì nằm sau một menu đang mở, và mọi component trong lúc đang gõ chữ, vì rời ô nhập sẽ đóng bàn phím ảo.
- **Không bao giờ focus:** component nằm ngoài đường đi của remote, từ đó không phím mũi tên nào đi tiếp được (wordmark của [Top Nav](/blocks/top-nav), nút Back), chữ chỉ để cuộn, và bề mặt chỉ nhận thao tác vuốt. Chúng vẫn hiện kiểu hover, và click vẫn như trước.
- **Tần suất:** tối đa một lần trong mỗi `throttle`.
- **Khi vẫn bật `focusVisible`:** focus vẫn đi theo con trỏ, nhưng mục đó hiện kiểu hover; phím kế tiếp hiện kiểu focus từ đó.
- **Những gì đi theo focus** cũng đi theo con trỏ: Top Nav có `activateOnFocus` sẽ mở tab mà con trỏ lướt qua.

Ứng dụng không import nó thì không mang theo dòng code nào của nó.

## Tắt con trỏ

- **Toàn ứng dụng:** không gọi `usePointer`, hoặc truyền `enabled: false` (hay một accessor trả về `false`).
- **Từng component:** không có công tắc riêng cho từng component. Rê chuột đánh dấu bất kỳ component nhận focus được nào dưới con trỏ; một component chỉ ra khỏi tầm với của con trỏ khi nó bị vô hiệu hóa. Để đổi hoặc ẩn giao diện hover của nó, hãy cho style sheet của nó một `$hover` riêng (`$hover: {}` không hiện gì).

## Adapter

`usePointer` gọi `usePointer` của adapter. Với `@tv-ui/adapter-solidtv`, nó gán trạng thái `$hover` cho node dưới chuột và CSS `cursor` của canvas (trong cùng bước hover đã được điều tiết, và chỉ khi hình con trỏ đổi), chuyển focus và bấm khi click, biến con lăn thành các phím mũi tên, và theo dõi các lần nhấn bằng chuột và cảm ứng cho `Focusable` có `onPointerDown`; nó cần `useFocusManager` đang chạy. Extension tùy chọn `touch` của nó (`@tv-ui/adapter-solidtv/touch`) bỏ các sự kiện chuột mà trình duyệt tự tạo sau một cú chạm, nên cảm ứng không bao giờ hover hay đổi hình con trỏ, và giao mọi cử chỉ cho canvas (trang không bị kéo hay phóng to). Với `@tv-ui/adapter-viestack`, nó nghe pointer event của canvas; trong trình duyệt không có pointer event (Chrome trước bản 55, như Chrome 53 của LG webOS 4), nó nghe sự kiện chuột thay thế, không bao giờ nghe cả hai, nên hover, click, kéo và hình con trỏ vẫn hoạt động ở đó. Adapter kiểm thử chỉ ghi lại các tùy chọn và không làm gì khác.

## Trợ năng

Rê chuột không đọc gì lên: chỉ focus được đọc, và rê chuột không di chuyển focus (với [`hoverFocus`](#focus-khi-rê-chuột) thì có, và mục đó được đọc lên). Một cú click chuyển focus tới component, nên nó được đọc lên như khi remote di chuyển tới đó.

## Theme token

Dưới một [theme](/components/theme), mọi `Focusable` có style sheet chưa có `$hover` riêng sẽ nhận giao diện hover của theme: chỉ màu nền của nó đổi, không gì khác. Nền (`color`) được pha 12% về phía `colors.foreground` (về phía `colors.background` nếu nền đã gần màu chữ), còn nền trong suốt, hoặc không có nền, thành một lớp màu chữ mờ; không vẽ vòng hay viền nào, nên không gì dịch chuyển hay đổi kích thước, và viền riêng của control (khung của một ô nhập) giữ nguyên. Màu pha nhạt hơn màu nền focus, nên một mục đang được rê chuột không bao giờ trông như đang có focus, ở cả theme tối lẫn sáng. Nút, chip, tab, mục điều hướng, hàng danh sách, nút biểu tượng và ô nhập đều nhận nó. Các hàng trong một panel (mục của Menu, menu chỉnh sửa của Input, hàng của Tree View và Accordion) tự cho một lớp nền mờ theo cùng cách. Ảnh (artwork của thẻ, ảnh thu nhỏ của hero) tối đi một bậc (ảnh của thẻ được pha tối 12%, ảnh thu nhỏ ở 88%), không có vòng. Một ứng dụng muốn viền thay vào đó đặt `focus.hover` của theme là `hoverOutline` (từ `@tv-ui/core`, hoặc `@tv-ui/component`; import khi cần, nên ứng dụng không dùng nó không mang theo chút mã nào của nó): khi đó vòng hover hiện bên ngoài mọi control, một vòng bên ngoài giống vòng focus, cách `focus.ringOffset`, góc theo bán kính của hộp, mảnh hơn (một nửa độ rộng, ít nhất 1 điểm ảnh) và nhạt hơn (`colors.hover`, nếu không có thì `colors.foreground` ở 40%); control có viền riêng bên trong cạnh thì đổi viền đó sang `colors.mutedForeground` cùng độ rộng, còn ảnh nhận vòng sát ảnh. `focus.hover` cũng có thể là một hàm của riêng bạn: từ `color` và `border` gốc của control ra dáng `$hover` của nó cùng các giá trị gốc để quay về. Không có theme, hoặc trước khi `usePointer` chạy, thì không có giao diện hover mặc định: một ứng dụng không có con trỏ không mang theo chút mã nào của nó.

Giao diện khi nhấn đến cùng extension `touch` của adapter (mà `@tv-ui/app` bật trên mọi màn hình cảm ứng), chỉ cho ngón tay hoặc bút; không có nó thì không hiện gì và ứng dụng không mang mã nào của nó. Nó trông như các control của điện thoại: mọi `Focusable` có style sheet chưa có `$active` riêng, trong lúc ngón tay nhấn, có nền ngả 24% về phía `colors.foreground` (về phía `colors.background` với nền sáng; `colors.pressed` khi theme đặt nó), rõ hơn một bậc so với mức 12% của hover, còn nền trong suốt thành một lớp foreground mờ. Thẻ, avatar và ảnh thu nhỏ của hero làm ảnh tối đi dưới một lớp đen với mức đó (24%), trong theme tối và theme sáng như nhau, không có khung. Giao diện hiện 80 ms sau khi ngón tay chạm xuống (`PRESS_DELAY`), nên một lần cuộn bắt đầu ngay không bao giờ làm nó chớp; kéo, vuốt, ngón tay thứ hai hay một lần hủy bỏ nó đi, và nó mờ dần trong 150 ms (`PRESS_FADE`) khi ngón tay nhấc lên. Một lần chạm ngắn hơn khoảng chờ vẫn hiện nó trong 100 ms (`PRESS_TAP`). Chuột (máy tính, touchpad của laptop, remote có con trỏ của TV) và nút OK của remote không bao giờ hiện nó: mỗi lần nhấn được xét theo thứ đã nhấn, nên một laptop có màn hình cảm ứng hiện nó khi ngón tay chạm và không hiện khi click. Không gì phóng to hay dịch chuyển, không có vòng nào; control đang có focus giữ nguyên nền focus. Cho style sheet một `$active` riêng để đổi nó (`$active: {}` không hiện gì); `focus.pressTint: 0` của theme tắt nó ở mọi nơi, còn `focus.pressAlpha` làm cả control mờ đi.
