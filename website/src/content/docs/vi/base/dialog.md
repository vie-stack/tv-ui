---
title: Dialog
description: Một lớp modal không style nhận remote, đóng bằng Back và trả focus lại; cùng Layer để xây overlay của riêng bạn.
group: Base
order: 16
---

`Dialog` là một bảng modal không style phía trên ứng dụng: nó mở ra trên một lớp phủ, nhận focus, giữ các phím mũi tên bên trong, đóng bằng **Back**, **Escape** hoặc một lần nhấn bên ngoài, và trả focus lại cho thứ đã có nó. Bạn cho nó giao diện và nội dung. [Alert Dialog](/base/alert-dialog), [Sheet](/base/sheet) và [Popover](/base/popover) dùng chung cơ chế của nó, và `Layer`, phần mà tất cả chúng được xây trên đó, được export cho các overlay của riêng bạn.

Các quy tắc đặt vị trí (căn giữa, các cạnh, phía của một anchor, lật) là các hàm thuần trong `@tv-ui/core/overlay` không có Solid: `centerRect`, `sheetRect`, `placeAnchored`.

## Import

```tsx
import {
  Dialog,
  ScrollBody,
  useOverlay,
  createDialogState,
  Layer,
  type DialogProps,
} from "@tv-ui/base";
```

Overlay là phần tùy chọn trong [host contract](/base/host#overlay): adapter vẽ chúng bằng các module `overlay` và `focusScope`, mà ứng dụng chỉ thêm khi dùng tới (xem [Adapter](#adapter)).

## Cách dùng

Các ví dụ cho bảng một giao diện để nó hiện ra:

<tv-preview name="base/dialog/usage"></tv-preview>

```tsx
function CloseAction(props: { children: string }) {
  const dialog = useOverlay();
  return (
    <Button label={props.children} onPress={() => dialog.close()}>
      <Text>{props.children}</Text>
    </Button>
  );
}

<Dialog
  title="Rename profile"
  width={720}
  color="#171717ff"
  radius={16}
  padding={40}
  direction="column"
  gap={24}
  trigger={(dialog) => (
    <Button label="Open" onPress={dialog.open}>
      <Text>Open</Text>
    </Button>
  )}
>
  <Text>Rename profile</Text>
  <List gap={24}>
    <CloseAction>Cancel</CloseAction>
    <CloseAction>Save</CloseAction>
  </List>
</Dialog>;
```

Bảng là một cột căn giữa stage, cao bằng nội dung của nó trừ khi bạn cho nó một `height`, được cắt bớt để giữ `margin` (48) trống ở mọi phía. `top` đặt nó cách mép trên một khoảng như vậy, căn giữa theo chiều ngang; `x` và `y` đặt nó ở bất kỳ đâu.

### Đóng

`close(reason)` từ `useOverlay()` đóng dialog bao quanh nơi gọi. Back hoặc Escape đóng nó với `"back"`, một lần nhấn bên ngoài với `"outside"`; `closeOnBack` và `closeOnPressOutside` tắt các cách đó, `onBeforeClose(reason)` có thể từ chối bất kỳ lần đóng nào bằng cách trả về `false`, và `onClose(reason)` theo sau một lần đóng:

<tv-preview name="base/dialog/dismissal"></tv-preview>

```tsx
const [reason, setReason] = createSignal("not closed yet");

<Dialog
  closeOnPressOutside={false}
  onClose={(why) => setReason(why)}
  trigger={(dialog) => <Action onPress={dialog.open}>Open</Action>}
>
  <Text>A press outside does nothing here.</Text>
  <CloseAction>Close</CloseAction>
</Dialog>;
```

Các lý do là `"back"`, `"outside"`, `"dismiss"` (một nút ×), `"timeout"` và `"close"` (ứng dụng).

### Controlled

<tv-preview name="base/dialog/controlled"></tv-preview>

```tsx
const [open, setOpen] = createSignal(false);

<>
  <Action onPress={() => setOpen(true)}>Open</Action>
  <Dialog open={open()} onOpenChange={setOpen}>
    <Text>The app owns the open state.</Text>
    <Action onPress={() => setOpen(false)}>Done</Action>
  </Dialog>
</>;
```

`onOpenChange(open, reason)` cũng cho biết vì sao nó đóng.

### Phần thân cuộn

`FitBody` là phần thân vừa với chỗ được giao và cuộn phần vượt quá, như modal của trang web: nội dung vừa thì giữ nguyên, nội dung cao hơn bị cắt theo `room` và cuộn bên dưới. Các control bên trong giữ thứ tự focus của chúng và control đang focus được cuộn vào tầm nhìn, cách `reach` quanh nó, dù focus tới bằng cách nào (một phím, `useFocus`, Up từ các nút). Khi chỉ có văn bản, không có gì để focus, nó là một điểm dừng focus mà **Up** và **Down** cuộn, như `ScrollBody`. Dialog và sheet cho nội dung bên trong biết có bao nhiêu chỗ (`useOverlay().room()`: stage trừ `margin`, padding và dải pill kéo), và panel có style đặt phần thân vào phần mà header và footer để lại. Một List bên trong dài bằng các dòng của nó do phần thân cuộn: nó không tự cuộn (một List với `scroll="none"` giữ các list bên trong nó).

`ScrollBody` là một điểm dừng focus cắt nội dung của nó theo chiều cao và cuộn nó: **Up** và **Down** theo `step` (80), **Page Up** và **Page Down** theo một trang, con lăn và thao tác kéo. Ở hai đầu, phím mũi tên đi tiếp tới điểm dừng focus kế tiếp, nên các nút bên dưới vẫn trong tầm với. Nội dung của nó nằm trong một List mà adapter cuộn, nên với extension `scroll` của adapter, con lăn và trackpad cuộn nó theo từng pixel và thanh cuộn của nó kéo được (thanh cuộn mặc định của ứng dụng, từ `ScrollBarProvider`, hoặc `scrollBar` riêng của nó), còn với `dragScroll`, chuột hay ngón tay kéo được nó và nó trôi tiếp sau khi thả. Con lăn, thao tác kéo và thanh cuộn chỉ tới lớp trên cùng dưới con trỏ: các danh sách của chính dialog, không bao giờ là màn hình phía sau, và không gì khi con trỏ ở trên lớp phủ. Khi không có thanh cuộn (trên TV), `thumbColor` vẽ một thanh cuộn:

<tv-preview name="base/dialog/scrolling"></tv-preview>

```tsx
<Dialog trigger={(dialog) => <Action onPress={dialog.open}>Terms</Action>}>
  <ScrollBody
    label="Terms of use"
    width={720}
    height={360}
    thumbColor="#525252ff"
    style={{ $focus: { color: "#262626ff" } }}
  >
    <Text width={680}>{terms}</Text>
  </ScrollBody>
  <CloseAction>Accept</CloseAction>
</Dialog>;
```

### Overlay của riêng bạn trên `Layer`

`Layer` là một bảng overlay ở tọa độ stage: một lớp phủ tùy chọn, rồi một focus scope chứa nội dung. Nó nhận focus khi mount (`autofocus`), giữ các phím mũi tên bên trong (`trap`), gọi `onBack` cho Back hoặc Escape còn lại bên trong, `onPressOutside` cho một lần nhấn ở chỗ khác, và trả focus lại khi nó đi (`restoreFocus`), ngay chỗ node đang hiện: không danh sách nào cuộn, nên một trang đã được cuộn bằng con lăn chuột hay ngón tay trước khi nó mở vẫn nằm nguyên chỗ cũ. Nếu lúc đó node mở nó đã mất hoặc bị ẩn, `returnFocusTo` nhận focus, không có thì phần tử focus được gần nhất còn hiện ở chỗ cũ (`focusFallback` của `@tv-ui/base`): focus không bao giờ rơi vào khoảng không. Nó không có trạng thái mở: mount nó là mở nó.

```tsx
<Show when={open()}>
  <Layer
    x={560}
    y={240}
    width={800}
    height={600}
    scrim="#000000b3"
    trap
    onBack={() => setOpen(false)}
    onPressOutside={() => setOpen(false)}
    announce="Quick settings"
  >
    <QuickSettings />
  </Layer>
</Show>;
```

`createDialogState(props)` là trạng thái mở và các quy tắc đóng của dialog (`closeOnBack`, `closeOnPressOutside`, `onBeforeClose`), cho một dialog được vẽ theo cách của bạn. `createPresence(open, duration)` giữ một lớp đang đóng được mount trong khi hiệu ứng ra của nó chạy.

## Props

`Dialog` nhận các prop [Box](/base/host#box) của bảng (`color`, `radius`, `padding`, `border`, `direction`, `gap` và các prop khác), cộng thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `open` | `boolean` | | Trạng thái mở controlled. |
| `defaultOpen` | `boolean` | `false` | Trạng thái ban đầu khi uncontrolled. |
| `onOpenChange` | `(open: boolean, reason?: CloseReason) => void` | | Nó mở hoặc đóng, và vì sao. |
| `trigger` | `(control: { open(); opened() }) => Element` | | Vẽ tại chỗ: thứ mở nó. |
| `width`, `height` | `number` | của nội dung | Kích thước của bảng. |
| `x`, `y` | `number` | căn giữa | Vị trí của bảng trên stage. |
| `top` | `number` | | Cách mép trên một khoảng như vậy, căn giữa theo chiều ngang. |
| `margin` | `number` | `48` | Khoảng trống giữ ở mọi phía. |
| `title`, `description` | `string` | | Được đọc lên khi nó mở. |
| `urgent` | `boolean` | `false` | Đọc chúng ngay lập tức, ngắt lời. |
| `closeOnBack` | `boolean` | `true` | Back hoặc Escape đóng nó. |
| `closeOnPressOutside` | `boolean` | `true` | Một lần nhấn bên ngoài đóng nó. |
| `onBeforeClose` | `(reason: CloseReason) => boolean \| void` | | Trả về `false` để giữ nó mở. |
| `onClose` | `(reason: CloseReason) => void` | | Nó đã đóng. |
| `scrim` | `Color \| false` | `"#000000b3"` | Lớp tô phủ ứng dụng; `false` để không có (ứng dụng vẫn không nhận con trỏ). |
| `trap` | `boolean` | `true` | Phím mũi tên không ra khỏi nó được. |
| `autofocus` | `boolean \| () => HostNode` | `true` | Focus vào phần nhận focus đầu tiên của nó, hoặc node được trả về. Một node bên trong có `autofocus` được ưu tiên. |
| `restoreFocus` | `boolean` | `true` | Trả focus lại khi nó đóng, ngay chỗ node đang hiện: không danh sách nào cuộn. Nếu lúc đó node ấy đã mất hoặc bị ẩn (một cài đặt dialog vừa đổi đã dựng lại hàng của nó), trigger nhận focus, không có thì phần tử focus được gần nhất còn hiện ở chỗ cũ: cùng hàng, rồi các phần xung quanh, cho đến phần tử đầu tiên của màn hình. |
| `layer` | `number` | `0` | Thứ tự xếp chồng giữa các overlay; cái mở sau ở cùng lớp nằm trên. |
| `motion` | `Motion` | không có | Hiệu ứng vào và ra. Kích thước và vị trí theo `easing` của nó. Khi có lớp phủ, độ mờ chạy trong `duration` đó nhưng theo đường cong riêng: bảng hiện rõ trước lớp phủ và biến mất sau nó, nên trang phía sau không làm một bảng sáng bị tối đi giữa chừng. |
| `resize` | `DialogResize` | | Đổi dần chiều cao khi đang mở (nội dung lớn lên hay nhỏ đi) thay vì nhảy: `resize={dialogResize()}` từ `@tv-ui/base/dialog/resize` (`dialogResize({ motion })`, mặc định là `motion` của dialog). Dialog ở giữa từ tâm, dialog neo ở đáy từ cạnh dưới của stage, bảng cắt nội dung trong lúc đó; chỉ khi không có `height`, đổi ngay khi giảm chuyển động. Nội dung được dàn trong một box riêng mà dialog đo, và mỗi khung hình chỉ chiều cao và vị trí của bảng thay đổi. Tùy chọn: dialog không dùng nó thì không mang theo nó. Chỉ đọc một lần. |
| `entrance` | `"fade" \| "scale" \| "slide" \| "none"` | `"fade"` | Cách nó xuất hiện, khi có `motion`: mờ dần, mờ dần và lớn dần từ 96%, hoặc mờ dần và trượt xuống 40 pixel. Chỉ mờ dần khi giảm chuyển động. |
| `drag` | `DialogDrag` | | Kéo để đóng trên màn hình cảm ứng (xem bên dưới). Chỉ đọc một lần. |

### Kéo để đóng

`drag={dragToClose()}`, từ `@tv-ui/base/dialog/drag`, biến dialog thành bottom sheet trên màn hình cảm ứng (con trỏ chính là loại thô, `(pointer: coarse)`): nó neo ở cạnh dưới stage, rộng hết stage, trượt lên từ đó khi có `motion`, và vẽ một pill mảnh trong dải nắm trên cùng, trước nội dung: pill cách mép bảng `2 × spacing.xs` và cách nội dung `spacing.xs / 2` (khoảng đệm trên của chính bảng được tính vào khoảng phía trên), nên tiêu đề nằm ngay dưới nó. Pill co giãn theo `spacing.xs` của theme (`36×4` trong theme desktop gọn, `72×8` trong theme 1080p hoặc khi không có theme). Ngón tay (hoặc chuột) kéo bất kỳ đâu trên dải đó xuống sẽ kéo bảng theo, đúng từng pixel; thả ra khi đã quá `distance` pixel stage (`30 × spacing.xs`: `120` trong theme desktop gọn, `240` trong theme 1080p hoặc khi không có theme), hoặc hất nhanh xuống (tốc độ mang thêm 150 ms vượt 1,6 lần khoảng đó), nó trượt xuống trong 220 ms (nhanh dần, đồng thời mờ dần khi ở giữa) và đóng với `"dismiss"`, nếu không thì bật về trong 250 ms (chậm dần). Chạm hoặc nhấp vào pill, hoặc **OK** trên nó, cũng đóng nó (trượt xuống khi có hoạt ảnh). Khi có chuột (`(any-pointer: fine)`) dialog vẫn ở giữa và vẽ pill ở đầu, chuột kéo và trượt xuống đóng y như vậy. Trên dải nắm con trỏ là `grab`, và `grabbing` khi một lần nhấn đang kéo nó (giữ nguyên dù chuột đi đâu, với extension `desktop`); thả ra thì lại là `grab`, còn các control trong dialog giữ con trỏ riêng của chúng. Trên TV chỉ có remote thì nó không thay đổi gì.

```tsx
import { dragToClose } from "@tv-ui/base/dialog/drag";

<Dialog
  motion={{ duration: 200 }}
  drag={dragToClose()}
  color="#262626ff"
  padding={40}
>
  …
</Dialog>;
```

| Tùy chọn | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `touch` | `boolean` | `(pointer: coarse)` | Neo kèm pill. Chỉ đọc một lần. |
| `pointer` | `boolean` | `(any-pointer: fine)`, hoặc `touch` | Pill trên dialog ở giữa, cho chuột. Chỉ đọc một lần. |
| `distance` | `number` | `30 × spacing.xs` (`120` desktop, `240` TV/điện thoại) | Kéo xuống bao xa thì đóng. |
| `label` | `string` | `"Close"` | Điều pill đọc lên. |
| `color` | `Color` | `colors.border`, nếu không thì trắng 24% | Pill. |
| `focusColor` | `Color` | màu nền focus của theme | Pill khi dải của nó có focus. |
| `pill` | `{ width?: number; height?: number }` | `9 × spacing.xs` × `spacing.xs` (`36×4` desktop, `72×8` TV/điện thoại) | Kích thước pill theo pixel stage. |
| `elastic` | `boolean` | `false` | Lớp phủ mờ dần theo tấm khi kéo xuống và đậm lại theo nó, và tấm gắn ở đáy nhích lên được một chút, như các tấm của điện thoại. Không có nó, lớp phủ giữ nguyên tới khi hộp thoại đóng. |
| `onScrim` | `(left: number, motion: Motion) => void` | | Khi có `elastic`: cho biết lớp phủ còn bao nhiêu (1 đến 0) khi việc kéo làm nó đổi, để app tự làm tối phần của mình. |

`dragCloses(distance, speed, threshold?)` là quy tắc nó dùng khi thả ra. Khi có pill, focus đầu tiên đi vào nội dung, không phải pill. Sheet cũng nhận `drag`: ở đâu pill của nó hiện (màn hình cảm ứng hoặc có chuột), nó thành bottom sheet bất kể `side`. Module này là opt-in: dialog không có `drag` thì không mang theo chút nào của nó.

`useOverlay()` trả về `{ close(reason?) }` cho dialog, sheet hoặc popover bao quanh nơi gọi; nó ném lỗi khi ở ngoài.

### `FitBody`

`width` (bắt buộc), `room` (chiều cao tối đa; nội dung cao hơn thì cuộn), `gutter` (chỗ bên phải cho thanh cuộn, padding của panel), `bleed` (`[start, end]`, mặc định `[0, 0]`: khi cuộn, vùng nhìn vươn quá `room` bao nhiêu ở trên và ở dưới, để nội dung chạy qua khoảng cách và padding của panel, và khi cuộn hết thì dừng cách mép đúng chừng đó), `veil` (vẽ đè lên `bleed` pixel đầu của khung nhìn khi nó cuộn: `(size) => Element`, `size` có `width()`, `height()` và `past()`, nội dung đã cuộn bao xa), `veilHeight` (chiều cao của phần vẽ đè: control đang focus được cuộn ra khỏi nó; mặc định chỉ là `bleed`), `gap`, `step` (`80`), `reach` (`8`: khoảng giữ quanh control đang focus, và phần cắt vượt qua hai bên cho vòng focus), `thumbColor`, `scrollBar`, `label` và `readerStyle` (điểm dừng focus của một phần thân chỉ có văn bản), `onReader` và `children`.

### `ScrollBody`

Mọi prop của [Focusable](/base/host#focusable) trừ các trình xử lý phím và con trỏ, cộng thêm `width` và `height` (bắt buộc: vùng cắt), `step` (`80`), `thumbColor` (vẽ khi không có thanh cuộn), `scrollBar` (mặc định: của ứng dụng, từ `ScrollBarProvider`), `onScroll(y)` và `children`.

### `Layer`

`x`, `y`, `width`, `height` (bắt buộc), `autoHeight`, `offset`, `scrim`, `scrimAlpha`, `scrimTransition`, `active`, `onBack`, `onPressOutside`, `onKeyDown`, `autofocus`, `restoreFocus`, `layer`, `inert`, `announce`, `urgent`, và các prop của [FocusScope](/base/host#overlay) (`trap`, `onFocusWithin` và các prop Box).

## Trạng thái

Bảng là một Box thường: tạo kiểu cho nó bằng prop. `opened()` từ control của trigger cho biết nó có đang mở không; khi có `motion`, độ mờ (và tỉ lệ hoặc độ dời, theo `entrance`) chạy từ ẩn tới hiện trong thời lượng đó, và ngược lại khi đóng. Ngay khi bắt đầu đóng, focus quay về và nó không nhận phím hay lần nhấn nào. Khi giảm chuyển động (`useReducedMotion`) chỉ độ mờ chạy.

## Focus và phím remote

| Phím | Hành động |
| --- | --- |
| **Phím mũi tên** | Di chuyển giữa các điểm dừng focus bên trong; không bao giờ ra ngoài (`trap`). |
| **OK** / **Enter** | Tới điểm dừng đang có focus. |
| **Back** / **Escape** | Khi nội dung không tiêu thụ: đóng nó với `"back"` trừ khi `closeOnBack` là `false`. Một ô nhập đang chỉnh sửa nhận phím này trước. |

Khi nó mở, focus đi tới điểm dừng focus đầu tiên bên trong (hoặc điểm có `autofocus`); khi nó đóng, quay về node đã có focus, nếu focus vẫn ở bên trong. Các dialog lồng nhau xếp chồng: Back đóng cái trên cùng.

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy, lần nhấn và rê chuột chỉ tới nội dung của dialog: dialog là modal. Một lần nhấn lên lớp phủ, hoặc bất kỳ đâu ngoài bảng, gọi `onPressOutside` (đóng nó trừ khi `closeOnPressOutside` là `false`); khi không có lớp phủ, ứng dụng vẫn không nhận lần nhấn nào khi nó đang mở.

Lớp phủ giữ mọi thao tác con trỏ trên ứng dụng, từ lúc dialog mở tới khi nó rời đi xong:

- **Không gì phía sau bị nhấn.** Lần nhấn đóng dialog dừng ở đó: cú click của nó, và thao tác kéo theo sau, không tới được gì phía sau, dù dialog đã đóng (hoặc đang rời đi) khi nút chuột được nhả. Một lần nhấn rơi vào lớp mà nó bắt đầu.
- **Không rê chuột, không con trỏ chuột** phía sau, **không click phải** (click phải lên lớp phủ không đóng dialog và không mở menu phía sau), và **không con lăn, kéo hay vuốt**: màn hình phía sau giữ nguyên vị trí cuộn, khi dialog đang mở và sau khi nó đóng.
- **Khi đang rời đi**, bảng cho con trỏ đi qua nhưng lớp phủ vẫn giữ nó, nên cú click thứ hai lúc nó mờ dần cũng không nhấn gì.
- **Các lớp chồng nhau.** Một lần nhấn lên lớp phủ trên cùng chỉ tới các lớp phía trên nó: dialog trên một sheet tự đóng một mình, sheet ở lại tới khi có lần nhấn lên lớp phủ của chính nó.

Một [Popover](/base/popover) không có lớp phủ và không phải modal: một lần nhấn bên ngoài đóng nó và đi tiếp tới thứ nằm dưới.

`Layer` làm điều tương tự cho một lớp phủ của riêng bạn khi nó có `scrim` (`"#00000000"` cho một lớp modal không làm tối).

## Cảm ứng

Giống như chuột: chạm bên trong tới nội dung, chạm bên ngoài đóng nó, và vuốt trên một `ScrollBody` cuộn nó. Với [kéo để đóng](#kéo-để-đóng), ngón tay kéo pill xuống để đóng nó, như chuột.

## Trợ năng

Khi mở, `title` và `description` được đọc lên, sau những gì đang được đọc (`urgent`: ngay lập tức). Focus đi vào và quay lại; trong lúc đó không gì phía sau nhận được focus hay con trỏ. Hãy đặt `label` cho một `ScrollBody`.

## Adapter

Hai phần tùy chọn của `HostAdapter` (xem [Host components](/base/host#overlay)): `Overlay`, một lớp phía trên ứng dụng ở tọa độ stage, với `layer`, `inert`, `onMount` và `onPressOutside`; và `FocusScope`, một box chuyển các phím còn lại bên trong nó tới `onKeyDown`, giữ các phím mũi tên bằng `trap`, và báo `onFocusWithin`. `viewport()` cho kích thước stage, `activeNode()` cho node đang có focus và `hasFocusable(node)` cho biết một phần có gì để focus không. Thiếu `Overlay` thì dialog không vẽ gì; thiếu `FocusScope` thì nó vẫn vẽ, nhưng phím mũi tên có thể ra ngoài và Back đi tiếp tới ứng dụng.

`@tv-ui/adapter-solidtv` cung cấp chúng thành các module tùy chọn:

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { focusScope } from "@tv-ui/adapter-solidtv/focus-scope";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";

const { render } = createRendererWith([overlay, focusScope]);
```

`overlay` vẽ mỗi lớp như một con của root node, phía trên ứng dụng (z-index 100000 cộng `layer`), và giữ lớp `inert` ngoài đường đi của con trỏ. `focusScope` xử lý các phím trên đường focus, với các phím Back (webOS `GoBack`, Tizen `XF86Back`) được ánh xạ thành `"Back"`, và đọc kích thước stage từ renderer. Với `HostProvider`, dùng `extendAdapter(solidtv, overlay, focusScope)`.

## Theme token

Không có.
