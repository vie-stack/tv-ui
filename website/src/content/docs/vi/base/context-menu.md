---
title: Context Menu
description: "Menu chuột phải của riêng ứng dụng, chưa có style: cho trang, và cho liên kết dưới con trỏ."
group: Base
order: 57
---

`ContextMenu` hiện menu của chính ứng dụng khi nhấn nút chuột phải ở bất kỳ đâu trên stage, thay cho menu của trình duyệt. Bạn quyết định nó có gì: các mục của trang (Quay lại, Tải lại), và thêm mục khi dưới con trỏ là một liên kết (Mở tab mới, Sao chép liên kết). Nó dành cho ứng dụng chạy trên web; remote không có nút phải, nên trên TV hãy bỏ nó ra.

Nó là một [Menu](/base/menu) đặt tại con trỏ, nên các phím mũi tên di chuyển trong menu, OK hoặc Enter chọn, Back hoặc Escape đóng. [Context Menu](/components/context-menu) có style là chính nó theo giao diện của theme. Để làm menu cho riêng một điều khiển (một poster, một hàng), hãy dùng `createMenuTrigger().context` của [Menu](/base/menu).

## Import

```tsx
import {
  ContextMenu,
  type ContextMenuProps,
  type ContextMenuTarget,
} from "@tv-ui/base/context-menu";
import { link, rotateCw } from "@tv-ui/base/icons";
import { rightClick } from "@tv-ui/adapter-solidtv/right-click";
```

Đây là subpath tự chọn: ứng dụng không import nó thì không mang theo chút nào. Cú click chuột phải đến từ extension `rightClick` của adapter (xem [Adapter](#adapter)).

## Cách dùng

Click chuột phải vào một tên phim, rồi vào chỗ trống của phần xem trước: các mục sẽ khác nhau.

<tv-preview name="base/context-menu/usage"></tv-preview>

```tsx
const items = ({ href }: ContextMenuTarget): readonly MenuEntry[] => {
  const page: MenuEntry[] = [
    { label: "Reload", icon: rotateCw, onSelect: () => location.reload() },
  ];
  if (!href) return page;
  return [
    { label: "Copy link", icon: link, onSelect: () => copy(href) },
    { type: "separator" },
    ...page,
  ];
};

<>
  <Button label="Paper Boats" href="/title/1" onPress={open}>
    <Text>Paper Boats</Text>
  </Button>
  <ContextMenu label="Page" look={look} items={items} />
</>;
```

Đặt một `ContextMenu` trong ứng dụng, cạnh các màn hình và bên trong theme. `items` được gọi với thứ vừa được click chuột phải: `target.href` là `href` của focusable dưới con trỏ, thứ mà một [Link](/base/link), một [Card](/blocks/card) (`item.href`) hay bất kỳ [Focusable](/base/host#focusable) nào cũng có thể có. Click chuột phải không di chuyển focus.

### Icon

Mỗi mục có thể có một `icon`: một icon vector của `@tv-ui/base/icons`, như `rotateCw` và `link` ở trên. Icon dùng màu chữ của mục, trên theme tối cũng như sáng, và mờ đi cùng mục bị vô hiệu hoá. Mọi nhãn bắt đầu sau cột icon, kể cả nhãn của mục không có icon. Xem [Menu](/base/menu) để biết các kiểu `icon` khác.

### Nhãn đổi theo ngôn ngữ

`items` được đọc ở nơi menu vẽ, nên nhãn đọc từ một signal sẽ đổi ngay tại chỗ khi menu đang mở.

```tsx
<ContextMenu
  items={(target) => [
    { label: t("reload"), onSelect: reload },
    ...(target.href ? [{ label: t("copyLink"), onSelect: copyLink }] : []),
  ]}
/>;
```

### Giữ menu của trình duyệt ở nơi bạn muốn

Trả về danh sách rỗng thì menu của trình duyệt mở ra. Một focusable có `onContextMenu` trả về `true` (Input với [`contextMenu()`](/base/input), Link với [`linkMenu()`](/base/link)) giữ menu riêng của nó, và `items` không được gọi ở đó. Những gì nằm trên canvas trong trang (khung của một video) không bao giờ tới được ứng dụng.

## Props

Mọi prop của [Menu](/base/menu#props) trừ `items`, `open`, `onClose`, `anchor`, `x`, `y`, `placement`, `offset`, `restoreFocus` và `control`, cộng thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `items` | `(target: ContextMenuTarget) => readonly MenuEntry[]` | bắt buộc | Các mục cho thứ được click chuột phải. Danh sách rỗng thì để menu của trình duyệt mở. |

`ContextMenuTarget` là thứ được click chuột phải:

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `x`, `y` | `number` | Điểm được nhấn, theo đơn vị của stage. |
| `node` | `HostNode \| null` | Focusable dưới con trỏ. |
| `href` | `string \| undefined` | `href` của focusable đó. |

## Trạng thái

Các mục trông như [Menu](/base/menu) vẽ chúng.

## Focus và phím remote

| Phím | Hành động |
| --- | --- |
| **Lên** / **Xuống** | Di chuyển giữa các mục đang bật; focus ở lại trong menu. Khi adapter ẩn dáng focus lúc dùng con trỏ (`focusVisible`), mũi tên đầu tiên chỉ làm hiện nó, ở mục đầu. |
| **Home** / **End** | Mục đầu hoặc mục cuối. |
| **OK** / Enter | Chọn mục: menu đóng, focus quay về, rồi `onSelect` chạy. |
| **Back** / Escape | Đóng menu. |

Focus quay về đúng thứ giữ nó trước cú click chuột phải, và không danh sách nào cuộn vì việc đó.

## Chuột và con trỏ

- **Click chuột phải** mở menu với một góc nằm tại con trỏ; gần mép, menu lật hoặc dịch để ở trong stage. Ctrl+click trên máy Mac cũng vậy, và không nhấn gì cả.
- **Click chuột phải ở chỗ khác** đóng menu và mở menu của chỗ đó.
- **Click ra ngoài** đóng menu và không nhấn gì phía sau.
- **Hover** đánh dấu một mục bằng màu nền, **click** chọn mục đó.
- **Con lăn** (quá một khoảng nhỏ) và việc **đổi cỡ cửa sổ** đóng menu.

Cần có [`usePointer`](/base/pointer) đang chạy.

## Cảm ứng

Nhấn giữ không mở menu này: cú nhấn giữ của ngón tay được để cho các điều khiển dùng đến nó.

## Trợ năng

Khi mở, nó đọc `label` (`"Page, menu"`), rồi mục đang focus (`"Reload"`), như [Menu](/base/menu).

## Adapter

Nó cần hai extension tự chọn, `overlay` và `rightClick`, cả hai adapter đều có (trong `@tv-ui/adapter-viestack` cũng cùng tên):

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";
import { rightClick } from "@tv-ui/adapter-solidtv/right-click";

const { render } = createRendererWith([overlay, rightClick]);
```

Ứng dụng cũng chạy trên TV thì chỉ thêm `rightClick` khi không ở trên TV:

```tsx
if (!isTV()) add.push(rightClick);
```

Icon vector của các mục cần thêm module `image`, như [Icon](/components/icon#adapter): không có nó, cột icon để trống.

Thiếu `overlay` hoặc `rightClick` thì không vẽ gì và menu của trình duyệt mở ra.

## Theme token

Không có. [Context Menu](/components/context-menu) có style đọc theme.
