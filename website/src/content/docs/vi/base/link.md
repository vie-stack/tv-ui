---
title: Link
description: Một liên kết không style dẫn tới một đường dẫn trong ứng dụng hay một URL ra ngoài, với thẻ mới, menu riêng và chip liên kết là các tuỳ chọn.
group: Base
order: 46
---

`Link` là một điểm focus dẫn tới đâu đó: một đường dẫn trong ứng dụng (`/title/42`) hay một URL ra ngoài (`https://…`, `mailto:…`). OK, một lần nhấp hay một lần chạm sẽ đi tới đó. Trong ứng dụng nó đi qua router (`navigate` của một [`LinkProvider`](#linkprovider), mà `nav.Frame` của `@tv-ui/app` đặt là `push`), nên Back quay về đúng chỗ cũ. Một liên kết được đọc kèm ", link".

Ba phần là tuỳ chọn, mỗi phần một module riêng, nên ứng dụng chỉ trả cho phần nó import:

- **Tiện ích `links`** của adapter: nhấp chuột giữa hoặc Ctrl/Cmd+nhấp mở liên kết trong thẻ mới, Shift+nhấp trong cửa sổ mới, giữ OK mở menu của nó, và adapter biết liên kết nào đang ở dưới con trỏ.
- **Menu riêng của liên kết** (`menu={linkMenu()}`), do kit vẽ, không bao giờ là menu của trình duyệt: Open link, Open in new tab, Open in new window, Copy link address, Copy link text, Share…, và các mục riêng của ứng dụng.
- **Chip liên kết** (`<LinkStatus />`): địa chỉ của liên kết dưới con trỏ, ở đáy stage.

## Import

```tsx
import { Link, LinkProvider } from "@tv-ui/base";
import { linkMenu } from "@tv-ui/base/link/menu";
import { LinkStatus } from "@tv-ui/base/link/status";
```

## Cách dùng

<tv-preview name="base/link/usage"></tv-preview>

```tsx
const style = {
  height: 56,
  padding: [0, 12],
  radius: 8,
  direction: "row",
  align: "center",
  alpha: 1,
  border: noRing(theme),
  $focus: { border: focusRing(theme) },
  $disabled: { alpha: 0.4 },
} as const;

<List autofocus gap={24}>
  <Link href="/base/tag" label="Tag" style={style}>
    <Text>Tag</Text>
  </Link>
  <Link href="/base/menu" label="Menu" style={style}>
    <Text>Menu</Text>
  </Link>
</List>;
```

Liên kết chỉ vẽ những gì bạn đưa: ở đây là một dòng chữ với vòng focus bên ngoài của theme (`focusRing`), không bao giờ phóng to. `LinkProvider` của bản xem trước hiện nơi liên kết sẽ tới thay vì rời trang.

### LinkProvider

Mọi `Link` bên dưới một `LinkProvider` mở qua nó:

```tsx
<LinkProvider
  navigate={(href) => nav.push(href)}
  open={(url, how) => tizenOpen(url)}
>
  <App />
</LinkProvider>;
```

- `navigate(href)` nhận một `href` của chính ứng dụng (một đường dẫn, hay một URL cùng origin với trang). `nav.Frame` của `@tv-ui/app` đặt nó là `push` của router, nên ứng dụng dùng nó không cần thêm gì.
- `open(url, how)` mở một URL ra ngoài ứng dụng, hoặc trong thẻ mới hay cửa sổ mới, theo cách của bạn: trình duyệt hay trình mở ứng dụng của nền tảng TV. Trả về `true` khi đã mở. Nếu không, tiện ích `links` của adapter mở nó, và khi không có tiện ích đó trang sẽ đi tới nó tại chỗ.
- `base` là địa chỉ để đọc liên kết theo (mặc định là của trang).

`onPress` chạy trước khi bấm OK hay nhấp; trả về `true` từ nó để liên kết không mở (để đếm lần bấm, hay để tự mở).

### Tiện ích links

```tsx
import { links } from "@tv-ui/adapter-solidtv/links";
// hoặc "@tv-ui/adapter-viestack/links"

createRendererWith([overlay, clipboard, links]);
```

Có nó, trên mọi focusable có `href` (một `Link`, hay một thẻ được cho `href`):

- Nhấp chuột giữa mở liên kết trong thẻ mới, và chế độ cuộn của trình duyệt không bật.
- Ctrl+nhấp (Cmd+nhấp trên Mac) mở nó trong thẻ mới, Shift+nhấp trong cửa sổ mới.
- Mỗi cách gọi `window.open` với `noopener` ngay trong handler của chính lần nhấp, nên trình chặn popup cho qua. Một lần nhấp thường vẫn bấm liên kết.
- Giữ OK trên một liên kết có menu (nửa giây, `LINK_LONG_PRESS`) mở menu; thả sớm hơn thì liên kết được bấm khi OK nhả ra. Các lần lặp phím khi giữ không chọn gì.
- Nhấp chuột phải tới được menu của liên kết: tiện ích áp dụng `rightClick`.
- `links` của adapter (`HostLinks`: `open`, `windows`, `canShare`, `share`, `hovered`) có sẵn cho menu và chip.

TV không có thẻ hay cửa sổ: dùng `createLinks({ windows: false })`. Khi đó các lần nhấp kèm phím bổ trợ bấm liên kết như một lần nhấp thường, và menu không có mục thẻ mới hay cửa sổ mới.

```tsx
import { createLinks } from "@tv-ui/adapter-solidtv/links";

createRendererWith([overlay, createLinks({ windows: !isTV() })]);
```

### Menu riêng

<tv-preview name="base/link/menu"></tv-preview>

```tsx
const [saved, setSaved] = createSignal(false);

<Link
  href="/base/menu"
  label="Menu docs"
  style={style}
  menu={linkMenu({
    look: menuLook,
    items: () => [
      {
        label: saved() ? "Remove from My List" : "Add to My List",
        onSelect: () => setSaved((s) => !s),
      },
    ],
  })}
>
  <Text>Menu docs</Text>
</Link>;
```

Menu là một [Menu](/base/menu) trong overlay của adapter. Nó mở:

- tại con trỏ khi nhấp chuột phải;
- dưới liên kết khi giữ OK (có tiện ích `links`), khi bấm phím Menu hay Shift+F10;
- tại ngón tay khi một ngón tay giữ trên liên kết.

Nó nhận focus của remote và trả focus về liên kết khi đóng (Back, Escape, một lựa chọn, một lần nhấn bên ngoài). Các mục của nó, những mục nền tảng làm được:

| Mục | Hiện khi | Làm gì |
| --- | --- | --- |
| Open link | luôn luôn | Như OK: `onPress`, rồi liên kết mở. |
| Open in new tab | nền tảng có thẻ (`links.windows`) | `open(url, "tab")`. |
| Open in new window | nền tảng có cửa sổ | `open(url, "window")`. |
| Copy link address | adapter có clipboard | Sao chép URL đầy đủ. |
| Copy link text | có clipboard, và liên kết có `text` (hoặc `label`) | Sao chép chữ. |
| Share… | có bảng chia sẻ (`navigator.share`, trên điện thoại) | Chia sẻ URL và chữ. |

Sau đó là các `items` của ứng dụng, sau một đường phân cách.

| Tuỳ chọn | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `items` | `(link: LinkMenuContext) => MenuEntry[]` | | Các mục riêng của ứng dụng, sau các mục có sẵn. `link` có `href`, `url`, `text`, `open(how)` và `press()`. |
| `commands` | `LinkCommand[]` | tất cả | Các mục có sẵn được đưa ra, trong số những mục nền tảng làm được. |
| `labels` | `Partial<Record<LinkCommand, string>>` | tiếng Anh | Nhãn của các mục có sẵn, để dịch. |
| `label` | `string` | `"Link"` | Tên của menu, được đọc khi nó mở. |
| `look` | `MenuLook` | | Dáng của menu. |
| `render` | `(props: MenuProps) => Element` | `Menu` của base | Tự vẽ menu theo cách của bạn. |

### Chip liên kết

<tv-preview name="base/link/status"></tv-preview>

```tsx
<Box width={1920} height={1080}>
  <List autofocus gap={24}>
    <Link href="/base/tag" label="Tag" style={style}>
      <Text>Tag</Text>
    </Link>
  </List>
  <LinkStatus look={{ color: "#262626ff", textColor: "#fafafaff" }} />
</Box>;
```

Khi con trỏ ở trên một liên kết, `LinkStatus` hiện địa chỉ của nó trong một chip ở góc dưới bên trái stage (`corner="end"`: bên phải), cắt bằng dấu ba chấm khi dài quá `maxWidth` (nửa stage). Nó biến mất khi con trỏ rời liên kết hoặc khi bấm một phím. Nó không nhận focus và không nhận lần nhấn; hãy render nó sau cùng, phía trên các màn hình. Nó cần tiện ích `links` của adapter; không có tiện ích đó, và trên TV, nó không vẽ gì.

### Một thẻ là liên kết

Một focusable được cho `href` là một liên kết với tiện ích `links`: một [Card](/blocks/card) có `href` mở trong thẻ mới khi nhấp chuột giữa hoặc Ctrl/Cmd+nhấp, và hiện trong chip liên kết. `onPress` của nó vẫn do bạn đặt (`onPress={() => nav.push(href)}`).

## Props

Mọi prop của [Focusable](/base/host#focusable) trừ `onPress` và `href`, cộng thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `href` | `string` | bắt buộc | Nơi nó dẫn tới: một đường dẫn trong ứng dụng, hay một URL ra ngoài. |
| `target` | `"_self" \| "_blank"` | `"_self"` | `"_blank"` mở nó trong thẻ mới khi nền tảng có thẻ (tại chỗ trên TV). |
| `onPress` | `() => boolean \| void` | | Được gọi trước tiên khi bấm OK hay nhấp. Trả về `true` để liên kết không mở. |
| `text` | `string` | `label` | Chữ mà "Copy link text" sao chép. |
| `label` | `string` | | Điều trình đọc màn hình nói, kèm ", link". |
| `menu` | `LinkMenuFeature` | | Menu riêng: `linkMenu()`. Chỉ đọc một lần. |
| `children` | `Element` | | Nội dung. |

`LinkStatus` nhận `corner` (`"start"` hoặc `"end"`), `inset` (16), `maxWidth` (nửa stage) và `look` (`fontFamily`, `fontSize`, `lineHeight`, `textColor`, `color`, `border`, `radius`, `padding`).

## Trạng thái

| Trạng thái | Khi nào |
| --- | --- |
| `$focus` | Nó có focus. |
| `$hover` | Con trỏ ở trên nó. |
| `$disabled` | Có `disabled`: nó giữ chỗ trong thứ tự focus và không mở gì. |

## Focus và phím remote

| Phím | Tác dụng |
| --- | --- |
| Mũi tên | Chuyển focus sang điểm focus kế tiếp. |
| OK (Enter) | Gọi `onPress`, rồi mở liên kết. Có menu và tiện ích `links` thì khi nhả phím. |
| Giữ OK | Có menu và tiện ích `links`: mở menu dưới liên kết. |
| Ctrl+OK, Cmd+OK | Mở trong thẻ mới, khi nền tảng có thẻ. |
| Shift+OK | Mở trong cửa sổ mới, khi nền tảng có cửa sổ. |
| Phím Menu, Shift+F10 | Có menu: mở nó dưới liên kết. |

## Chuột và con trỏ

Một lần nhấp hay chạm làm như OK, và hover cho nó `$hover` mà không dời focus. Có tiện ích `links`, nhấp chuột giữa và Ctrl/Cmd+nhấp mở liên kết trong thẻ mới, Shift+nhấp trong cửa sổ mới; nhấp chuột phải mở menu của nó tại con trỏ, và một ngón tay giữ trên nó mở tại ngón tay. Liên kết dưới con trỏ là thứ chip liên kết hiện.

Những gì menu của kit không làm được mà menu liên kết của trình duyệt làm được: các mục mà tiện ích bổ sung của trình duyệt thêm vào, lưu đích của liên kết thành tệp, cửa sổ ẩn danh hay hồ sơ khác, mở thẻ ở nền (`window.open` đưa thẻ mới lên trước), kéo liên kết ra khỏi trang, bản xem trước khi nhấn giữ trên điện thoại và màu `:visited`.

## Trợ năng

Một liên kết được đọc bằng `label` kèm ", link": `"Menu docs, link"`. Menu của nó được đọc bằng tên (`"Link"`) và mỗi mục bằng nhãn của mục.

## Adapter

`Link` được dựng từ `Focusable` và chạy trên mọi adapter. Tiện ích `links` có cùng API và hành vi trên `@tv-ui/adapter-solidtv` và `@tv-ui/adapter-viestack` (`@tv-ui/adapter-<name>/links`); bộ kiểm thử tính năng dùng chung kiểm tra cả hai. Menu cần `overlay` của adapter (và `clipboard` cho các mục sao chép).

## Theme token

Không có. [Link](/components/link) có style đọc theme.
