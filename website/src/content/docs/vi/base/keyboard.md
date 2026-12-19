---
title: Keyboard
description: "Bàn phím ảo không style cho remote: bố cục là dữ liệu, focus theo vị trí phím, gõ vào một Input được gắn."
group: Base
order: 22
---

`Keyboard` là một bàn phím ảo không style: mỗi phím là một `Focusable`, được đặt theo bố cục của nó, vốn là dữ liệu (các hàng phím với bề rộng bất kỳ). Các phím mũi tên di chuyển giữa các phím theo vị trí của chúng trên màn hình, OK gõ phím đang có focus, và Done gửi đi. Nó gõ vào [Input](/base/input) được gắn với nó bằng `createKeyboardTarget()`, hoặc sửa một giá trị của riêng nó, và `onKey` cùng `onInput` nhận mọi phím.

Focus đi theo vị trí. Up và Down tới phím ở hàng kế tiếp nằm dưới một đường thẳng đứng qua tâm phím đang focus; chỉ khi không có phím nào nằm dưới đường đó (một hàng ngắn hơn, được căn giữa) mới tới phím có tâm gần nhất. Không có cột nào được nhớ cho mỗi hàng, nên Up từ một phím cách rộng tới phím nằm trên khoảng giữa của nó, bất kể trước đó focus ở đâu trong hàng ấy. Left và Right ở trong hàng, `wrap` mặc định tắt. Khi đổi bố cục, focus tới phím của bố cục mới nằm dưới tâm phím cũ, nếu không có thì phím gần nhất.

Các phím được vẽ từ `look`; `renderKey` vẽ phím của riêng bạn.

## Import

```tsx
import {
  Keyboard,
  createKeyboardTarget,
  type KeyboardLayout,
  type KeyboardLook,
} from "@tv-ui/base";
// Opt-in layouts, one export each:
import { vietnameseLayout } from "@tv-ui/base/keyboard/layouts";
```

## Cách dùng

`createKeyboardTarget()` gắn bàn phím với các Input: đưa `target.input` vào `extensions` của mỗi Input và `target` vào Keyboard. Các phím sửa Input có focus gần nhất (Input đầu tiên cho tới lúc đó), qua cùng con đường với việc gõ phím, nên `maxLength`, `pattern` và `format` vẫn áp dụng. Khi một phím có focus, ô nhập vẽ caret của nó:

<tv-preview name="base/keyboard/usage"></tv-preview>

```tsx
const target = createKeyboardTarget();

<HostList orientation="vertical" gap={24}>
  <Input label="Name" extensions={[target.input]} {...fieldLook} />
  <Keyboard autofocus target={target} look={keyLook} />
</HostList>;
```

### Giao diện

`look` đặt cỡ phím, khoảng cách, góc bo, phông chữ và màu nền, cùng những gì focus làm với một phím (`focus`, trạng thái `$focus` trong style sheet của nó):

<tv-preview name="base/keyboard/look"></tv-preview>

```tsx
<Keyboard
  look={{
    keyWidth: 72,
    keyHeight: 56,
    gap: 12,
    radius: 28,
    fontSize: 26,
    keyColor: "#1e1b4bff",
    actionKeyColor: "#312e81ff",
    activeKeyColor: "#a855f7ff",
    activeTextColor: "#ffffffff",
    textColor: "#e0e7ffff",
    focus: {
      color: "#a855f7ff",
      border: { width: 4, color: "#ffffffff" },
    },
  }}
/>;
```

### Phím của riêng bạn

`renderKey` vẽ bên trong mỗi phím, từ `key`, `label` (viết hoa khi bật Shift), việc nó có `focused`, `active` (Done, Shift hoặc Caps lock đang bật) hay là phím ký tự (`character`), cùng `width` và `height` của nó:

<tv-preview name="base/keyboard/renderKey"></tv-preview>

```tsx
<Keyboard
  look={{ keyColor: "#00000000", actionKeyColor: "#00000000" }}
  renderKey={(key) => (
    <Box
      width={key.width}
      height={key.height}
      direction="column"
      justify="center"
      align="center"
      gap={6}
    >
      <Text fontSize={key.character ? 30 : 20}>{key.label}</Text>
      <Box
        width={key.focused ? 24 : 8}
        height={4}
        radius={2}
        color={key.focused ? "#3b82f6ff" : "#404040ff"}
      />
    </Box>
  )}
/>;
```

### Bố cục của riêng bạn

Một bố cục là dữ liệu: một `id` (đích của các phím chuyển bố cục), một `name` (được đọc khi chuyển), một `locale` tùy chọn (để viết hoa) và các hàng phím `rows`. Một phím có `action`, `width` tính theo bề rộng phím (mặc định 1), `label`, `spoken` tùy chọn, và một `icon` tùy chọn hiện thay cho nhãn. `chars("1234")` tạo một phím cho mỗi ký tự; `actionKey(action, width, label, spoken)` tạo mọi phím khác:

<tv-preview name="base/keyboard/custom"></tv-preview>

```tsx
const quizLayout: KeyboardLayout = {
  id: "quiz",
  name: "Quiz",
  rows: [
    [
      actionKey({ type: "text", text: "Yes" }, 2),
      actionKey({ type: "text", text: "No" }, 2),
    ],
    chars("1234"),
    chars("5678"),
    [
      actionKey({ type: "clear" }, 2),
      actionKey({ type: "enter" }, 2, "Answer", "Answer"),
    ],
  ],
};

<Keyboard
  layouts={[quizLayout]}
  value={value()}
  onValueChange={setValue}
  onSubmit={setAnswer}
/>;
```

Các hành động là `char`, `text`, `space`, `backspace`, `clear`, `left`, `right`, `enter`, `shift`, `caps`, `layout`, `mark` và `spacer`; [trang component Keyboard](/components/keyboard) liệt kê tác dụng của từng hành động. Mỗi hàng được căn giữa trong hàng rộng nhất của mọi bố cục của bàn phím, nên các bố cục thẳng hàng nhau khi chuyển qua lại.

### Phím có icon

Một phím có thể có `icon` (một `IconData`, chẳng hạn từ `@tv-ui/core/icons`). Việc vẽ icon là opt-in, nên bàn phím không có icon thì không mang theo code icon nào: `keyIcon` từ `@tv-ui/base/keyboard/icons` vẽ nó bằng component [Icon](/base/icon), theo màu chữ của phím, thay cho nhãn. Truyền nó vào `keyIcon` của Keyboard, hoặc tạo một bố cục tự mang nó bằng `withKeyIcons(layout)`. Không có cả hai, phím hiện nhãn của nó. `renderKey` vẫn nhận nhãn đó, và tên được đọc không đổi. `alphanumericGridLayout`, từ `@tv-ui/base/keyboard/layouts`, được tạo bằng `withKeyIcons`: nó hiện Shift, Space và Delete bằng icon, trên một lưới 12 cột bằng nhau, không cần import gì thêm (bản trong `@tv-ui/core/keyboard-layouts` chỉ là dữ liệu). `border` của giao diện vẽ viền quanh mọi phím, và `focusTextColor` là màu chữ và icon của phím đang focus khi `focus` tô kín nó:

<tv-preview name="base/keyboard/grid"></tv-preview>

```tsx
import { alphanumericGridLayout } from "@tv-ui/base/keyboard/layouts";
import { space } from "@tv-ui/core/icons";

<Keyboard
  autofocus
  layouts={[alphanumericGridLayout, symbolsLayout, symbolsMoreLayout]}
  look={{
    keyColor: "#00000000",
    actionKeyColor: "#00000000",
    border: { width: 2, color: "#3f3f46ff" },
    focus: { color: "#fafafaff", border: { width: 2, color: "#fafafaff" } },
    focusTextColor: "#09090bff",
  }}
/>;
```

Một bố cục của riêng bạn có icon:

```tsx
import { keyIcon, withKeyIcons } from "@tv-ui/base/keyboard/icons";
import { space } from "@tv-ui/core/icons";

const spaceKey = { ...actionKey({ type: "space" }, 3), icon: space };
const myLayout = withKeyIcons({
  id: "abc",
  name: "Letters",
  rows: [chars("abc"), [spaceKey]],
});

// Hoặc giữ bố cục là dữ liệu và truyền hàm vẽ:
<Keyboard
  layouts={[{ id: "abc", name: "Letters", rows: [chars("abc"), [spaceKey]] }]}
  keyIcon={keyIcon}
/>;
```

Mỗi icon là một export riêng, và code icon chỉ đi theo `keyIcon`: bàn phím không vẽ icon nào thì không phải trả cho cả hai.

### Dùng riêng

Không có `target`, bàn phím sửa giá trị của riêng nó (`value`, `defaultValue`, `onValueChange`). `onInput` nhận văn bản một phím gõ, và `onKey` nhận mọi phím trước khi bàn phím xử lý nó (trả về `true` để chặn lại):

<tv-preview name="base/keyboard/standalone"></tv-preview>

```tsx
const [typed, setTyped] = createSignal("");

<Keyboard
  onInput={(text) => setTyped((t) => t + text)}
  onKey={(key) => {
    if (key.action.type === "backspace") setTyped((t) => t.slice(0, -1));
    if (key.action.type === "clear") setTyped("");
  }}
/>;
```

### Focus theo vị trí

Các phím rộng hẹp khác nhau và các hàng dài ngắn khác nhau: Up và Down chọn phím nằm dưới tâm phím đang focus ở hàng kế tiếp, hoặc tâm gần nhất khi không có phím nào nằm dưới; Left và Right đi dọc hàng (ở đây có `wrap`):

<tv-preview name="base/keyboard/focus"></tv-preview>

```tsx
const uneven: KeyboardLayout = {
  id: "uneven",
  name: "Uneven rows",
  rows: [
    chars("abcdef"),
    chars("ghij"),
    [
      actionKey({ type: "shift" }, 1.5),
      ...chars("k"),
      actionKey({ type: "backspace" }, 2),
    ],
    [actionKey({ type: "space" }, 4), ...chars("x")],
  ],
};

<Keyboard wrap layouts={[uneven]} look={{ keyWidth: 96, keyHeight: 72 }} />;
```

## Props

Mọi prop của [Box](/base/host#box) trừ `children`, `width` và `height` (các phím quyết định kích thước), cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `layouts` | `KeyboardLayout[]` | `defaultKeyboardLayouts` | Các bố cục mà phím chuyển bố cục đổi qua lại: mặc định là QWERTY và hai trang số và ký hiệu. |
| `layout` | `string` | | Id của bố cục đang hiện, controlled. |
| `defaultLayout` | `string` | bố cục đầu tiên | Id của bố cục hiện đầu tiên. |
| `onLayoutChange` | `(id: string) => void` | | Một phím chuyển bố cục được nhấn. |
| `target` | `KeyboardTarget` | | Các Input nó gõ vào, từ `createKeyboardTarget()`. |
| `value` | `string` | | Giá trị controlled, khi không có `target`. |
| `defaultValue` | `string` | `""` | Giá trị ban đầu, khi không có `target`. |
| `onValueChange` | `(value: string) => void` | | Mỗi lần sửa, khi không có `target`. |
| `onKey` | `(key: KeyboardKey) => boolean \| void` | | Mọi phím được nhấn, trước tiên. `true` là tự xử lý: bàn phím không làm gì thêm. |
| `onInput` | `(text: string) => void` | | Văn bản một phím gõ: một ký tự, một đoạn (`.com`), một dấu cách. |
| `onSubmit` | `(value: string) => void` | | Done, kèm giá trị. `onSubmit` của Input được gắn cũng được gọi. |
| `onKeyDown` | `(event: HostKeyEvent) => boolean \| void` | | Mọi phím gửi tới khi một phím có focus, trước khi các phím mũi tên di chuyển. Trả về `true` để giữ phím đó (Back để rời màn hình, chữ gõ từ bàn phím thật). |
| `wrap` | `boolean` | `false` | Left và Right đi tiếp từ đầu kia của hàng. |
| `autofocus` | `boolean` | `false` | Focus phím đầu tiên khi mount. |
| `disabled` | `boolean` | `false` | Các phím bỏ qua OK và con trỏ, với `$disabled`. |
| `look` | `KeyboardLook` | | Giao diện các phím, bên dưới. |
| `renderKey` | `(key: KeyboardKeyState) => Element` | | Vẽ bên trong một phím. |
| `keyIcon` | `KeyIconRenderer` | của bố cục, nếu không thì không có | Vẽ icon của các phím: `keyIcon` từ `@tv-ui/base/keyboard/icons`. Không có nó, phím có icon hiện nhãn của nó. |
| `control` | `(control: KeyboardControl) => void` | | Gọi một lần lúc gắn với `focusRow(y, side)`: focus phím đầu (`"start"`) hoặc cuối (`"end"`) của hàng gần độ cao `y` của stage nhất, để phím Left từ nội dung cạnh bàn phím về đúng độ cao. Trả `false` khi adapter không có `bounds` (extension `overlay`). Đọc một lần. |

### `KeyboardLook`

| Khóa | Mặc định | Mô tả |
| --- | --- | --- |
| `keyWidth`, `keyHeight` | `64`, `64` | Một phím rộng một đơn vị. Phím rộng `n` đơn vị phủ `n` phím và các khoảng cách giữa chúng. |
| `gap` | `8` | Giữa các phím và các hàng. |
| `radius` | `8` | Góc bo của phím. |
| `fontFamily`, `fontSize`, `actionFontSize` | phông mặc định, `28`, `fontSize * 0.75` | Phím ký tự, phím khác. |
| `toneFontSize` | `fontSize` | Chữ của phím dấu thanh (phím `mark` có `tone`: dấu trên một vòng tròn chấm, ◌́ ◌̀ ◌̉ ◌̃ ◌̣), lớn bằng chữ của phím chữ cái. |
| `textColor`, `keyColor`, `actionKeyColor` | `#fafafaff`, `#262626ff`, `#404040ff` | Nhãn, phím ký tự, phím khác. |
| `activeKeyColor`, `activeTextColor` | `#fafafaff`, `#171717ff` | Done, và Shift hoặc Caps lock khi bật. |
| `focusTextColor` | không đổi | Chữ và icon của phím đang focus, khi `focus` tô kín nó. |
| `border` | không có | Viền quanh mọi phím khi không focus; `focus` có thể đổi nó. |
| `iconSize` | `fontSize` | Cạnh của icon trên phím. |
| `focus` | viền xanh 4 px, không phóng to | Trạng thái `$focus` của một phím. |
| `transition` | | Chuyển động của mỗi phím. |

### `createKeyboardTarget()`

Trả về một `KeyboardTarget`: `input`, một [extension của ô nhập](/base/input) để đưa vào mỗi Input; `field()`, ô nhập đang được gắn; và `setActive`, mà Keyboard gọi khi một phím có focus. Gọi nó bên trong một component.

### Core

Logic nằm trong `@tv-ui/core`, không có Solid: `keyboardGeometry` (vị trí từng phím), `keyboardMove` (phím mũi tên đi tới đâu), `keyUnder` và `nearestInRow` (phím nằm dưới một điểm của hàng, phím gần nhất), `keyboardNearest` (phím nhận focus sau khi chuyển bố cục), `keyboardEdit` (tác dụng của một phím lên văn bản và caret), `applyMark` và `vietnameseToneIndex` (dấu và dấu thanh), `nextShiftState`, `keyLabel` và `keySpokenLabel`. Các bố cục opt-in nằm trong `@tv-ui/core/keyboard-layouts`, được `@tv-ui/base/keyboard/layouts` export lại.

## Trạng thái

| Trạng thái | Khi nào |
| --- | --- |
| `$focus` | Một phím có focus: `look.focus`. |
| `$disabled` | `disabled` là true: độ mờ 40%. |
| active | Done, và Shift hoặc Caps lock khi bật: `activeKeyColor`. |

## Focus và phím remote

| Phím | Hành động |
| --- | --- |
| **Up** / **Down** | Phím ở hàng kế tiếp nằm dưới tâm phím đang focus (vùng của mỗi phím kéo tới giữa khe bên cạnh); nếu không có, phím có tâm gần nhất. Tâm nằm đúng trên đường giữa hai phím thì chọn phím chồng lên phím đang focus nhiều hơn, rồi phím bên phải. Một hàng chỉ có chỗ trống bị bỏ qua. Quá hàng trên cùng hoặc dưới cùng, phím không bị giữ lại, nên focus rời bàn phím. |
| **Left** / **Right** | Phím kế tiếp trong hàng, bỏ qua chỗ trống. Ở cuối hàng, không bị giữ lại (focus rời đi), hoặc với `wrap` thì sang đầu kia. |
| **OK** / Enter | Nhấn phím: gõ, xóa, di chuyển caret, đổi bố cục hoặc gửi đi. |
| **Back** / Escape | Không bị giữ lại. |

Mỗi phím là một `Focusable` trong một `Box`, không nằm trong `List`: bàn phím tự di chuyển focus bằng `useFocus`, theo hình học của nó. Sau khi đổi bố cục, phím nằm dưới tâm phím vừa nhấn (nếu không có thì phím gần nhất) nhận focus (`autofocus` trên phím mới); Shift và Caps lock chỉ đổi nhãn.

Khi con trỏ đang được dùng với một adapter ẩn dáng focus (`focusVisible` với `@tv-ui/adapter-solidtv`), `focusTextColor` của phím có focus (và `focused` trong `renderKey`) cũng không được vẽ. Focus vẫn ở nguyên chỗ, và phím kế tiếp vẽ lại nó (xem [Host components](/base/host#dáng-focus-khi-dùng-con-trỏ)).

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy, rê chuột lên một phím sẽ đánh dấu nó và click sẽ chuyển focus tới nó và nhấn nó; các phím mũi tên đi tiếp từ phím đang có focus.

## Trợ năng

`label` của mỗi phím là thứ nó gõ (`"a"`, `"A"` khi bật Shift) hoặc tên của nó (`"Space"`, `"Delete"`, `"Done"`, `"Move left"`, `"Move right"`, `"Clear"`, `"Numbers and symbols"` của một phím chuyển bố cục). Shift và Caps lock thêm trạng thái (`"Shift, on"`) và đọc nó khi được nhấn; khi đổi bố cục, `name` của bố cục được đọc.

## Adapter

Cần `Focusable` (`autofocus`, `onKeyDown`, `onFocusChange`, `ref`) và `useFocus`, mà adapter nào cũng có. Bộ kiểm tra conformance chạy một Keyboard trên từng adapter. Phím có `icon` vẽ nó như một ảnh, qua module image của adapter như mọi [Icon](/base/icon#adapter); không có module đó, chỗ của icon để trống.

## Theme token

Không có. [Keyboard](/components/keyboard) có style đọc theme.
