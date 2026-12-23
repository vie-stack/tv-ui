---
title: Empty
description: Một trạng thái trống có style với icon, tiêu đề, mô tả và các nút cho bước tiếp theo.
group: Component
order: 31
---

`Empty` là một trạng thái trống có style: một icon trong vòng tròn mờ, một tiêu đề, một mô tả màu mờ và các nút cho bước tiếp theo, căn giữa và có thể có khung. Dùng nó cho một lần tìm kiếm không có kết quả, một danh sách trống hoặc lần đầu ghé thăm. Nó được xây trên [Empty base](/base/empty).

## Import

```tsx
import { Empty } from "@tv-ui/component";
```

## Cách dùng

Action đầu tiên là nút primary, các action khác là secondary. `autofocus` focus action đầu tiên:

<tv-preview name="component/empty/usage"></tv-preview>

```tsx
<Empty
  icon="?"
  title="No results"
  description="Try another word, or browse the categories."
  actions={[
    { label: "Search again", onPress: retry },
    { label: "Browse", onPress: browse },
  ]}
  autofocus
/>;
```

### Kiểu khung

`plain` (mặc định) không có khung, `outline` có viền và `filled` dùng màu surface:

<tv-preview name="component/empty/appearances"></tv-preview>

```tsx
<Empty size="sm" icon="+" title="Plain" description="No frame." />
<Empty
  size="sm"
  appearance="outline"
  icon="+"
  title="Outline"
  description="A border."
/>
<Empty
  size="sm"
  appearance="filled"
  icon="+"
  title="Filled"
  description="The surface color."
/>
```

### Kích thước

`sm`, `md` (mặc định) và `lg` đặt icon (64, 96 hoặc 128 pixel), cỡ chữ và các nút:

<tv-preview name="component/empty/sizes"></tv-preview>

```tsx
<Empty size="sm" icon="!" title="Small" />
<Empty size="md" icon="!" title="Medium" />
<Empty size="lg" icon="!" title="Large" />
```

### Căn đầu dòng

`align="start"` xếp nó thẳng hàng bên trái, cho một panel cạnh menu; `actionsOrientation="vertical"` xếp chồng các nút:

<tv-preview name="component/empty/start"></tv-preview>

```tsx
<Empty
  align="start"
  title="Your list is empty"
  description="Add shows and films to watch them later."
  actions={[{ label: "Browse films" }, { label: "Browse shows" }]}
  actionsOrientation="vertical"
  autofocus
/>;
```

### Media của riêng bạn

`media` nhận bất kỳ phần tử nào thay cho vòng tròn icon: một hình ảnh, một avatar:

<tv-preview name="component/empty/media"></tv-preview>

```tsx
<Empty
  media={<Image src={recordingArt} width={320} height={180} />}
  title="Nothing recorded yet"
  description="Press Record while watching live TV."
  appearance="filled"
  width={720}
/>;
```

`actions` cũng nhận một phần tử của riêng bạn (các nút, một liên kết), và `children` nhận mọi thứ sau các action.

## Props

Mọi prop của [Empty base](/base/empty#props) trừ `media`, `title`, `description`, `actions`, `label`, `children`, `color`, `border` và `style`, cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `icon` | `string \| Element` | | Một ký tự trong vòng tròn mờ, hoặc bất kỳ phần tử nào. |
| `media` | `Element` | | Media của riêng bạn, không có vòng tròn. Ưu tiên hơn `icon`. |
| `title` | `string` | | Thứ đang thiếu. Theo độ đậm tiêu đề của theme (`typography.weight.title`, 600 trong các theme của bộ kit, khi ứng dụng đã tải mặt chữ đó). |
| `description` | `string` | | Vì sao, và nên làm gì tiếp. Xuống dòng trong chiều rộng. |
| `actions` | `{ label, onPress?, variant? }[] \| Element` | | Các nút (nút đầu là primary), hoặc một phần tử. |
| `children` | `Element` | | Mọi thứ sau các action. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Icon, cỡ chữ và các nút. |
| `appearance` | `"plain" \| "outline" \| "filled"` | `"plain"` | Kiểu khung. |
| `width` | `number` | `960` | Chiều rộng; văn bản xuống dòng trong đó. |
| `label` | `string` | tiêu đề và mô tả | Thứ `speak` đọc. |

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| `plain` | Không khung, không padding. |
| `outline` | Khung `colors.border` dày 2 pixel. |
| `filled` | `colors.surface`. |
| nút có focus | Giao diện focus của [Button](/components/button). |

## Focus và phím remote

- Trạng thái trống không nhận focus; các nút của nó nhận. Trái và Phải (Lên và Xuống khi xếp dọc) di chuyển giữa chúng, OK bấm một nút.
- Dùng `autofocus` khi nó chiếm cả màn hình; bỏ đi khi nó nằm cạnh một menu đang giữ focus.

## Chuột và con trỏ

Các nút của nó hoạt động như mọi [Button](/components/button): hover sẽ đánh dấu, click hoặc chạm sẽ chuyển focus và bấm. Phần còn lại bỏ qua con trỏ.

## Trợ năng

- `speak` đọc tiêu đề và mô tả khi nó xuất hiện (hoặc `label`). Dùng nó khi nó thay cho nội dung người dùng đang chờ.
- Giữ tiêu đề ngắn và mô tả thiết thực: chuyện gì đã xảy ra và nên làm gì.

## Adapter

Hoạt động trên mọi adapter: box, text, nút và announcer.

## Theme token

`colors.muted`, `mutedForeground` (icon và mô tả), `foreground` (tiêu đề), `surface`, `border` (các khung); `typography.fontFamily`, `sm`, `md`, `lg`; `spacing.sm`, `md`, `xl`; `radius.lg`, `full`; các token của [Button](/components/button#theme-token).
