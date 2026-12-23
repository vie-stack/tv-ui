---
title: Link
description: Một liên kết theo dáng của theme, với thẻ mới, menu riêng và chip liên kết là các tuỳ chọn.
group: Component
order: 66
---

`Link` là một dòng chữ dẫn tới đâu đó: một đường dẫn trong ứng dụng hay một URL ra ngoài. OK, một lần nhấp hay một lần chạm sẽ đi tới đó, trong ứng dụng thì qua router (`nav.Frame` của `@tv-ui/app` đã thiết lập sẵn). Nó vẽ chữ trên một đường gạch bằng `colors.foreground`, trong một hộp rộng đúng bằng chữ, nên chữ thẳng lề với chữ xung quanh; nền hover và vòng focus của nó chườm ra ngoài chữ. Nó dựng trên [Link](/base/link) của base, trang đó mô tả đầy đủ tiện ích `links` (thẻ và cửa sổ mới từ con trỏ, giữ OK), menu và chip.

## Import

```tsx
import { Link, linkBleed, linkReach } from "@tv-ui/component";
import { linkMenu } from "@tv-ui/component/link/menu";
import { LinkStatus } from "@tv-ui/component/link/status";
```

## Cách dùng

<tv-preview name="component/link/usage"></tv-preview>

```tsx
<List autofocus gap={32}>
  <Link href="/components/tag">Tag</Link>
  <Link href="/components/menu">Menu</Link>
  <Link href="/components/list">List</Link>
</List>;
```

Chữ là thứ được đọc (kèm ", link") và là thứ "Copy link text" sao chép, trừ khi `label` hay `text` nói khác.

### Kích thước và đường gạch

<tv-preview name="component/link/sizes"></tv-preview>

```tsx
<List autofocus gap={32} align="center">
  <Link href="/components/link" size="sm">
    Small
  </Link>
  <Link href="/components/link">Medium</Link>
  <Link href="/components/link" size="lg">
    Large
  </Link>
  <Link href="/components/link" underline={false}>
    No line
  </Link>
</List>;
```

### Trong một đoạn văn

<tv-preview name="component/link/text"></tv-preview>

```tsx
<Box direction="column" gap={theme.spacing.sm} align="start">
  <Text fontSize={theme.typography.sm.fontSize}>
    The text above starts on the same edge as the link below.
  </Text>
  <Link size="sm" href="/components/link">
    Read about links
  </Link>
</Box>;
```

Link không có padding: hộp của nó là hộp của chữ, nên chữ cái đầu của nó nằm đúng chỗ chữ cái đầu của dòng phía trên, và một link trong một hàng chữ giữ nhịp của hàng đó. Nền hover (và nền khi ngón tay nhấn) là một hộp rộng hơn chữ `linkBleed(theme)` (`spacing.xs`) mỗi bên, nằm sau chữ, và vòng focus vẽ bên ngoài hộp đó, cách `focus.ringOffset`. Cả hai chườm ra ngoài chữ và không dời gì.

Một phần tử cha có cắt (một hộp cuộn, một thẻ) sẽ cắt phần chườm qua cạnh của nó. Khi link bắt đầu ở cạnh của một phần tử cha có cắt, đặt nó vào trong `linkReach(theme)` (phần chườm, khoảng cách và độ dày của vòng), hoặc chừa cho phần tử cha chừng ấy chỗ, để vòng hiện trọn. Các link đứng cạnh nhau trong một hàng cách nhau ít nhất `2 * linkBleed(theme)`, để nền của chúng không chạm nhau.

### Menu riêng

<tv-preview name="component/link/menu"></tv-preview>

```tsx
const [saved, setSaved] = createSignal(false);

<Link
  href="/components/menu"
  menu={linkMenu({
    items: () => [
      {
        label: saved() ? "Remove from My List" : "Add to My List",
        onSelect: () => setSaved((s) => !s),
      },
    ],
  })}
>
  Menu docs
</Link>;
```

`linkMenu` có style vẽ [Menu](/components/menu) có style: nền surface và viền của theme, mục có focus mang màu nền focus. Nhấp chuột phải mở nó tại con trỏ; giữ OK (có tiện ích `links` của adapter), phím Menu hay Shift+F10 mở dưới liên kết; một ngón tay giữ mở tại ngón tay. Nó có Open link, rồi Open in new tab và Open in new window khi nền tảng có (không có trên TV), Copy link address và Copy link text khi có clipboard, Share… khi có bảng chia sẻ, rồi các mục của ứng dụng. Các tuỳ chọn là của [`linkMenu` base](/base/link#menu-riêng).

### Chip liên kết

<tv-preview name="component/link/status"></tv-preview>

```tsx
<Box width={1920} height={1080}>
  <List autofocus gap={32}>
    <Link href="/components/tag">Tag</Link>
    <Link href="/components/menu">Menu</Link>
  </List>
  <LinkStatus />
</Box>;
```

Khi con trỏ ở trên một liên kết, chip hiện địa chỉ của nó ở đáy stage, trên nền surface của theme với viền của nó, ở cỡ chữ `sm`. Nó cần tiện ích `links` của adapter và không vẽ gì trên TV. Hãy render nó sau cùng.

## Props

Mọi prop của [Link base](/base/link#props) trừ `children`, cộng thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `children` | `string` | bắt buộc | Chữ. Cũng được đọc và sao chép, trừ khi có `label` hay `text`. |
| `href` | `string` | bắt buộc | Nơi nó dẫn tới: một đường dẫn trong ứng dụng, hay một URL ra ngoài. |
| `target` | `"_self" \| "_blank"` | `"_self"` | `"_blank"` mở nó trong thẻ mới khi nền tảng có thẻ. |
| `onPress` | `() => boolean \| void` | | Được gọi trước tiên khi bấm OK hay nhấp. Trả về `true` để nó không mở. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Theo thang cỡ chữ của theme. |
| `underline` | `boolean` | `true` | Vẽ đường gạch dưới chữ. |
| `menu` | `LinkMenuFeature` | | Menu riêng: `linkMenu()`. Chỉ đọc một lần. |
| `disabled` | `boolean` | `false` | Độ mờ 40%, điều hướng và con trỏ bỏ qua. |
| `label` | `string` | chữ | Điều được đọc, kèm ", link". |

## Hàm hỗ trợ

| Tên | Trả về |
| --- | --- |
| `linkBleed(theme)` | Nền hover chườm ra ngoài chữ bao xa mỗi bên: `spacing.xs`. |
| `linkReach(theme)` | Vòng focus chườm ra ngoài chữ bao xa mỗi bên: phần chườm, `focus.ringOffset` và `focus.ringWidth`. Chỗ mà một phần tử cha có cắt cần chừa. |

## Trạng thái

| Trạng thái | Dáng |
| --- | --- |
| bình thường | Chữ và đường gạch bằng `colors.foreground`, không có nền. Hộp của link là hộp của chữ. |
| `$focus` | Vòng `focus.ringWidth` màu `colors.ring`, cách `focus.ringOffset` bên ngoài hộp sau chữ (rộng hơn chữ `linkBleed` mỗi bên), góc bo `radius.sm`. Không phóng to: không có gì xung quanh bị dời. |
| `$hover` | Giao diện hover dùng chung trên hộp sau chữ: không có nền, nên là một lớp `colors.foreground` mờ chườm ra ngoài chữ `linkBleed` mỗi bên, không bao giờ là vòng (với `focus.hover: hoverOutline`, vòng hover quanh hộp đó). |
| `$disabled` | Độ mờ 40%. |

## Focus và phím remote

| Phím | Tác dụng |
| --- | --- |
| **OK** / Enter | `onPress`, rồi liên kết mở. |
| Giữ **OK** | Có menu và tiện ích `links`: menu. |
| **Ctrl** / **Cmd** + OK | Một thẻ mới, khi nền tảng có thẻ. |
| **Shift** + OK | Một cửa sổ mới, khi nền tảng có cửa sổ. |
| **Menu**, **Shift** + F10 | Có menu: menu. |

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy, hover đánh dấu liên kết và một lần nhấp hay chạm làm như OK. Có tiện ích `links` của adapter, nhấp chuột giữa và Ctrl/Cmd+nhấp mở nó trong thẻ mới, Shift+nhấp trong cửa sổ mới, nhấp chuột phải mở menu của nó, và chip liên kết hiện địa chỉ của nó. Liên kết bị tắt bỏ qua tất cả.

## Trợ năng

Nó được đọc bằng chữ (hoặc `label`) kèm ", link": `"Help center, link"`.

## Adapter

Chạy trên mọi adapter. Tiện ích `links` là `@tv-ui/adapter-solidtv/links` và `@tv-ui/adapter-viestack/links`, cùng hành vi; menu cần `overlay` của adapter, và `clipboard` cho các mục sao chép.

## Theme token

`colors.foreground`, `ring`, `mutedForeground`; cho menu và chip là `colors.surface`, `surfaceForeground`, `border`, `focus`, `focusForeground`; `typography.fontFamily`, `sm`, `md`, `lg`; `spacing.xs`, `sm`; `radius.sm`, `md`; `focus.ringWidth`, `focus.ringOffset`, `focus.scale`.
