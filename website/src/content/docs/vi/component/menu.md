---
title: Menu
description: Menu bật lên có style, nút menu và menu ngữ cảnh.
group: Component
order: 51
---

`Menu` là [Menu của base](/base/menu) với giao diện của theme: một thẻ `surface` có viền của theme, mục đang focus tô màu nền focus của theme (`colors.focus`), tiêu đề và gợi ý màu `mutedForeground`, mục mang tính phá huỷ màu `destructive`. Mục dưới con trỏ nhận màu nền hover của theme (một `foreground` nhạt), mục phá huỷ thì một `destructive` nhạt, kèm con trỏ pointer; focus vẫn ở nguyên chỗ. `MenuButton` là một [Button](/components/button) có style mở menu bên cạnh nó. Cho menu ngữ cảnh trên một poster hay một hàng, dùng `createMenuTrigger` với `Menu`.

Menu giữ focus của remote khi đang mở: Lên và Xuống di chuyển giữa các mục, OK chọn, Phải mở menu con, Back đóng một tầng, và focus quay về thứ đã mở nó.

## Import

```tsx
import {
  Menu,
  MenuButton,
  createMenuTrigger,
  menuLook,
  type MenuEntry,
} from "@tv-ui/component";
```

Menu vẽ trong overlay của adapter: thêm `overlay` ở nơi tạo ứng dụng (xem [Adapter](#adapter)).

## Cách dùng

<tv-preview name="component/menu/usage"></tv-preview>

```tsx
<MenuButton
  variant="secondary"
  items={[
    { label: "Play from the start", onSelect: playFromStart },
    { label: "Add to my list", onSelect: addToList },
    { label: "Rate", hint: "4 of 5", onSelect: rate },
    { type: "separator" },
    { label: "Not interested", destructive: true, onSelect: hide },
  ]}
>
  More
</MenuButton>;
```

OK, click hoặc chạm mở menu bên dưới nút; menu lật lên trên khi không đủ chỗ. `onOpenChange` báo khi menu mở và đóng.

### Icon, mô tả và mục phá huỷ

<tv-preview name="component/menu/open"></tv-preview>

```tsx
<Menu
  {...menu.menu}
  items={[
    { label: "Play from the start" },
    { label: "Add to my list", icon: plus },
    { label: "Download", description: "1.2 GB in HD" },
    { type: "separator" },
    { label: "Not interested", icon: x, destructive: true },
  ]}
/>;
```

`icon` là một icon vector của `@tv-ui/component/icons` (ở đây là `plus` và `x`), vẽ bằng màu chữ của mục: đổi theo focus, theo `destructive` và mờ đi cùng mục bị vô hiệu hoá. Khi một mục có icon, mọi nhãn của menu bắt đầu sau cột icon nên luôn thẳng hàng. `icon` cũng nhận một glyph của font (hãy chắc chắn font có glyph đó) hoặc một hàm `(color) => Element`. Icon vector cần module ảnh của adapter, như [Icon](/components/icon#adapter).

### Mục checkbox và radio

Mục checkbox đổi trạng thái và giữ menu mở; mục radio chọn một trong nhóm rồi đóng menu. Dấu chọn được vẽ bằng hình, nên không phụ thuộc vào font.

<tv-preview name="component/menu/checkable"></tv-preview>

```tsx
const [subtitles, setSubtitles] = createSignal(true);
const [speed, setSpeed] = createSignal("1×");

<Menu
  {...menu.menu}
  items={[
    {
      type: "checkbox",
      label: "Subtitles",
      checked: subtitles(),
      onCheckedChange: setSubtitles,
    },
    { type: "separator" },
    { type: "label", label: "Speed" },
    ...["0.5×", "1×", "1.5×", "2×"].map((s) => ({
      type: "radio" as const,
      label: s,
      checked: speed() === s,
      onSelect: () => setSpeed(s),
    })),
  ]}
/>;
```

### Menu con

`hint` của menu con hiện giá trị hiện tại. Phải, OK hoặc click mở nó bên cạnh mục; Trái hoặc Back đóng nó.

<tv-preview name="component/menu/submenus"></tv-preview>

```tsx
<Menu
  {...menu.menu}
  items={[
    {
      type: "submenu",
      label: "Audio",
      hint: audio(),
      items: ["English", "Spanish", "Japanese"].map((a) => ({
        type: "radio" as const,
        label: a,
        checked: audio() === a,
        onSelect: () => setAudio(a),
      })),
    },
    { type: "submenu", label: "Quality", hint: quality(), items: qualities },
    { label: "Report a problem" },
  ]}
/>;
```

### Menu ngữ cảnh

Click chuột phải, nhấn giữ, hoặc phím Menu của bàn phím trên một poster mở menu của nó; click thường hoặc OK vẫn phát phim. Cho một menu dùng chung cả ứng dụng, thay cho menu của trình duyệt, xem [Context Menu](/components/context-menu).

<tv-preview name="component/menu/contextMenu"></tv-preview>

```tsx
function Poster(props: { title: string }) {
  const menu = createMenuTrigger();
  return (
    <>
      <Button
        variant="secondary"
        width={260}
        height={360}
        {...menu.context(() => play(props.title))}
      >
        {props.title}
      </Button>
      <Menu
        {...menu.menu}
        label={props.title}
        items={[
          { label: "Play", onSelect: () => play(props.title) },
          { label: "Details", onSelect: () => details(props.title) },
          { label: "Remove from row", destructive: true },
        ]}
      />
    </>
  );
}
```

Remote không có nút chuột phải: hãy để cùng các hành động tới được bằng cách khác, hoặc mở menu từ một phím của remote với `createMenuTrigger({ keys: [...] })`.

### Menu dài

Vượt quá `maxHeight` thì menu cuộn để giữ mục đang focus trong khung nhìn. Gõ một chữ cái nhảy tới mục kế tiếp bắt đầu bằng chữ đó.

<tv-preview name="component/menu/scrolling"></tv-preview>

```tsx
<MenuButton
  variant="secondary"
  maxHeight={480}
  items={languages.map((label) => ({ label }))}
>
  Language
</MenuButton>;
```

### Vị trí

`placement` là một cạnh và một cách căn: `bottom-start` (mặc định), `top-end`, `right-start`… Menu lật sang phía kia và dịch dọc theo cạnh để nằm trong stage.

<tv-preview name="component/menu/placement"></tv-preview>

```tsx
<List gap={48}>
  <MenuButton placement="bottom-start" items={items}>
    Below
  </MenuButton>
  <MenuButton placement="right-start" items={items}>
    Right
  </MenuButton>
  <MenuButton placement="top-end" items={items}>
    Above
  </MenuButton>
</List>;
```

## Props

`Menu` nhận mọi prop của [Menu của base](/base/menu#props); `look` ghi đè một phần giao diện của theme (`menuLook(theme)`).

`MenuButton` nhận mọi prop của [Button](/components/button) trừ `onPress`, cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `items` | `MenuEntry[]` | bắt buộc | Các mục của menu (xem [Menu của base](/base/menu#props)). |
| `placement` | `PopupPlacement` | `"bottom-start"` | Vị trí của menu cạnh nút. |
| `menuWidth` | `number` | `width` của nút | Chiều rộng tối thiểu của menu. |
| `maxHeight` | `number` | chiều cao stage | Vượt quá thì menu cuộn. |
| `menuLabel` | `string` | chữ của nút | Tên menu, đọc lên khi mở. |
| `onOpenChange` | `(open: boolean) => void` | | Được gọi khi menu mở hoặc đóng. |
| `keys` | `string[]` | `["ContextMenu"]` | Các phím mở menu từ nút, ngoài OK. |
| `look` | `MenuLook` | | Ghi đè một phần giao diện của theme. |

## Trạng thái

| Phần | Giao diện |
| --- | --- |
| menu | Nền `colors.surface`, viền `colors.border` 2 px, `radius.lg`. |
| mục | Chữ `colors.surfaceForeground`; gợi ý, tiêu đề và mô tả màu `colors.mutedForeground`; mục phá huỷ màu `colors.destructive`. |
| mục đang focus | Nền `colors.focus` với chữ màu `colors.focusForeground`. |
| đang chọn | Một hình vuông (checkbox) hoặc hình tròn (radio) đặc trước nhãn. |
| đường phân cách | Đường `colors.border` 1 px. |

## Focus và phím remote

| Phím | Tác dụng |
| --- | --- |
| **Lên** / **Xuống** | Di chuyển giữa các mục đang bật; focus ở lại trong menu. |
| **Home** / **End** | Mục đầu tiên hoặc cuối cùng. |
| **OK** | Chọn; checkbox đổi trạng thái và menu vẫn mở. |
| **Phải** / **Trái** | Mở / đóng menu con. |
| **Back** / **Escape** | Đóng một tầng; focus quay về nút. |
| Một chữ cái | Nhảy tới mục kế tiếp bắt đầu bằng chữ đó. |

Khi con trỏ đang được dùng với một adapter ẩn dáng focus (`focusVisible` với `@tv-ui/adapter-solidtv`), nền và chữ của mục có focus cũng không được vẽ. Focus vẫn ở nguyên chỗ, và phím kế tiếp vẽ lại nó (xem [Host components](/base/host#dáng-focus-khi-dùng-con-trỏ)).

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy: **hover** đánh dấu một mục, **click** chọn mục, **click ra ngoài** đóng menu, và **cuộn chuột** cuộn menu dài. **Click chuột phải** mở menu ngữ cảnh tại con trỏ (với module `rightClick`).

## Cảm ứng

**Chạm** mở menu của nút menu và chọn một mục; **chạm ra ngoài** đóng menu. **Nhấn giữ** (500 ms) trên trigger của menu ngữ cảnh mở menu tại ngón tay.

## Trợ năng

Khi mở, menu đọc `"More, menu"`. Các mục đọc nhãn và loại: `"Subtitles, checkbox, checked"`, `"English, option, selected"`, `"Audio, submenu, English"`.

## Adapter

Menu cần `Overlay`, `bounds` và `viewport` của adapter, và click chuột phải của menu ngữ cảnh cần `onContextMenu`. Trong `@tv-ui/adapter-solidtv` chúng là các module tuỳ chọn:

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";
import { rightClick } from "@tv-ui/adapter-solidtv/right-click";

const { render } = createRendererWith([overlay, rightClick]);
```

Không có `overlay` thì menu không được vẽ. Với `@tv-ui/adapter-solidtv`, góc bo được vẽ qua các shader mặc định của @solidtv/solid (`registerDefaultShaders`).

## Theme token

`colors.surface`, `surfaceForeground`, `mutedForeground`, `destructive`, `border`, `ring`; `typography.fontFamily`, `md` (các mục), `sm` (gợi ý, tiêu đề, mô tả); `spacing.xs`, `md`; `radius.sm`, `lg`, `full`. `MenuButton` thêm các token của [Button](/components/button#theme-token).
