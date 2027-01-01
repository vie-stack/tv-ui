---
title: Tag
description: Nhãn ngắn cho thể loại và trạng thái, và các chip để lọc, mở hoặc xoá.
group: Component
order: 64
---

`Tag` là một nhãn ngắn: thể loại, độ tuổi, `4K`, `Live`. Khi là control, nó trở thành một chip mà remote tới được: một bộ lọc được chọn hay không, một tag mở thể loại của nó, hoặc một tag người dùng có thể xoá. Nó được xây dựng trên [Tag](/base/tag) của base.

## Import

```tsx
import { Tag } from "@tv-ui/component";
```

## Cách dùng

<tv-preview name="component/tag/usage"></tv-preview>

```tsx
<Box direction="row" gap={16}>
  <Tag>Drama</Tag>
  <Tag tone="primary">4K</Tag>
  <Tag tone="danger">Live</Tag>
</Box>;
```

### Tone và viền

`tone` chọn màu: `"secondary"` (mặc định), `"primary"`, `"danger"`, `"success"`, `"warning"` hoặc `"info"`. `outline` vẽ tag trong suốt có viền và chữ theo màu của tone:

<tv-preview name="component/tag/variants"></tv-preview>

```tsx
<Box direction="column" gap={24}>
  <Box direction="row" gap={16}>
    <Tag tone="primary">primary</Tag>
    <Tag tone="secondary">secondary</Tag>
    <Tag tone="danger">danger</Tag>
    <Tag tone="success">success</Tag>
    <Tag tone="warning">warning</Tag>
    <Tag tone="info">info</Tag>
  </Box>
  <Box direction="row" gap={16}>
    <Tag tone="primary" outline>
      primary
    </Tag>
    <Tag tone="secondary" outline>
      secondary
    </Tag>
    {/* … */}
  </Box>
</Box>;
```

### Kích thước và hình dạng

`size` là `"md"` (mặc định) hoặc `"sm"`, theo thang chữ của theme. `pill` bo tròn hẳn hai đầu; `radius` đặt góc bất kỳ:

<tv-preview name="component/tag/sizes"></tv-preview>

```tsx
<Box direction="row" gap={16} align="center">
  <Tag size="sm">Small</Tag>
  <Tag>Medium</Tag>
  <Tag size="sm" pill tone="success">
    Small pill
  </Tag>
  <Tag pill tone="info">
    Pill
  </Tag>
  <Tag radius={0} tone="warning">
    Square
  </Tag>
</Box>;
```

### Icon

`icon` đặt một [icon](/components/icon) trước chữ, cùng màu chữ:

<tv-preview name="component/tag/icons"></tv-preview>

```tsx
<Box direction="row" gap={16}>
  <Tag icon={flame} tone="danger">
    Trending
  </Tag>
  <Tag icon={star} tone="warning">
    Top 10
  </Tag>
  <Tag icon={sparkles} tone="primary">
    New
  </Tag>
  <Tag icon={zap} outline tone="info">
    Fast
  </Tag>
</Box>;
```

### Thông tin của một phim

Tag mang thông tin của một phim trên màn hình chi tiết: năm, độ tuổi, chất lượng hình, thể loại:

<tv-preview name="component/tag/metadata"></tv-preview>

```tsx
<Box direction="column" gap={24}>
  <Text>Highlands</Text>
  <Box direction="row" gap={12}>
    <Tag size="sm" outline>
      2026
    </Tag>
    <Tag size="sm" outline>
      TV-PG
    </Tag>
    <Tag size="sm" tone="primary">
      4K
    </Tag>
    <Tag size="sm" tone="primary">
      HDR
    </Tag>
    <Tag size="sm" tone="danger" icon={flame}>
      Trending
    </Tag>
  </Box>
  <Box direction="row" gap={12}>
    <Tag size="sm">Documentary</Tag>
    <Tag size="sm">Nature</Tag>
  </Box>
</Box>;
```

### Bộ lọc

Với `pressed`, `defaultPressed` hoặc `onPressedChange`, tag là một chip lọc: nó nhận focus, OK chọn hoặc bỏ chọn, và chip được chọn chuyển sang `colors.primary` kèm dấu check. Đặt các chip trong một [List](/components/list) để remote di chuyển giữa chúng:

<tv-preview name="component/tag/filters"></tv-preview>

```tsx
const [on, setOn] = createSignal<string[]>(["Drama"]);
const set = (g: string, pressed: boolean) =>
  setOn((list) => (pressed ? [...list, g] : list.filter((x) => x !== g)));

<List autofocus gap={16}>
  <For each={["Drama", "Comedy", "Documentary", "Sci-fi", "Kids", "Sports"]}>
    {(g) => (
      <Tag pill pressed={on().includes(g)} onPressedChange={(p) => set(g, p)}>
        {g}
      </Tag>
    )}
  </For>
</List>;
```

Trạng thái được chọn dùng tên của [Toggle](/base/toggle) (`pressed`), như mọi control hai trạng thái của kit.

### Xoá được

Với `onRemove`, tag kết thúc bằng dấu × và người dùng có thể xoá nó: OK hoặc click (khi nó không phải bộ lọc và không bấm được), hoặc Delete hay Backspace trên bàn phím. Xoá nó khỏi danh sách của bạn trong callback:

<tv-preview name="component/tag/removable"></tv-preview>

```tsx
const [people, setPeople] = createSignal(["Ada", "Grace", "Alan", "Linus"]);

<List autofocus gap={16}>
  <For each={people()}>
    {(name) => (
      <Tag
        pill
        onRemove={() => setPeople((list) => list.filter((n) => n !== name))}
      >
        {name}
      </Tag>
    )}
  </For>
</List>;
```

### Bấm được và bị vô hiệu

Với `onPress`, OK hoặc click mở thứ mà tag gọi tên, như thể loại của nó. Tag bị vô hiệu được làm mờ và bị bỏ qua:

<tv-preview name="component/tag/pressable"></tv-preview>

```tsx
<List autofocus gap={16}>
  <Tag onPress={() => openGenre("Action")}>Action</Tag>
  <Tag onPress={() => openGenre("Thriller")}>Thriller</Tag>
  <Tag onPress={() => openGenre("Romance")}>Romance</Tag>
  <Tag onPress={() => {}} disabled>
    Unavailable
  </Tag>
</List>;
```

## Props

Mọi prop của [Tag base](/base/tag) trừ `children`, cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `children` | `string` | bắt buộc | Chữ. Cũng là thứ được đọc, trừ khi đặt `label`. |
| `tone` | `Tone` | `"secondary"` | Màu. |
| `outline` | `boolean` | `false` | Trong suốt, có viền theo màu của tone. |
| `size` | `"sm" \| "md"` | `"md"` | Theo thang chữ của theme. |
| `focusStyle` | `"fill" \| "ring"` | `focus.buttons` của theme (`"fill"`) | Cách báo focus: `"fill"` đổi nền tag thành `colors.focus` với chữ màu `colors.focusForeground`; `"ring"` vẽ vòng `focus.ringWidth` màu `colors.ring` bên ngoài nó, sát mép (cách `focus.ringOffset` khi theme đặt). |
| `pill` | `boolean` | `false` | Hai đầu bo tròn hẳn. |
| `radius` | `number` | `radius.sm` | Bán kính góc bất kỳ. |
| `icon` | `IconData` | | Một icon trước chữ. |
| `pressed` | `boolean` | | Lựa chọn controlled: một chip lọc. |
| `defaultPressed` | `boolean` | | Lựa chọn ban đầu khi uncontrolled: một chip lọc. |
| `onPressedChange` | `(pressed: boolean) => void` | | Lựa chọn tiếp theo, khi bấm OK hoặc click. |
| `onPress` | `() => void` | | OK hoặc click. |
| `onRemove` | `() => void` | | Delete hoặc Backspace; OK hoặc click khi không có hành động nào khác. Hiện dấu ×. |
| `interactive` | `boolean` | từ các prop trên | Buộc tag là control, hoặc không. Chỉ đọc một lần. |
| `disabled` | `boolean` | `false` | Độ mờ 40%, bị điều hướng và con trỏ bỏ qua. |
| `label` | `string` | chữ của tag | Thứ được đọc. |

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| bình thường | Nền màu tone, hoặc trong suốt với viền (`outline`). |
| `$focus` (control) | Nền `colors.focus`, chữ `colors.focusForeground`; với `focusStyle="ring"`, vòng `focus.ringWidth` màu `colors.ring` bên ngoài tag. Không phóng to: kích thước giữ nguyên nên không có gì xung quanh dịch chuyển. Theme có `focus.scale` lớn hơn 1 sẽ làm nó to lên ([Theme](/components/theme)). |
| được chọn (`$pressed`) | `colors.primary` với dấu check trước chữ. |
| `$disabled` | Độ mờ 40%. |

## Focus và phím remote

Tag thường không nhận focus. Một control:

| Phím | Hành động |
| --- | --- |
| **OK** / Enter | Bộ lọc: chọn hoặc bỏ chọn. Bấm được: `onPress`. Chỉ xoá được: xoá nó. |
| **Delete** / **Backspace** | Xoá được: xoá nó. |
| **Trái** / **Phải** | Trong một [List](/components/list) ngang: tag kế tiếp. |

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy, hover đánh dấu tag là control, và click hoặc chạm chuyển focus tới nó và làm điều OK làm. Tag bị vô hiệu bỏ qua cả hai; tag thường không nhận input con trỏ.

## Trợ năng

Một control đọc chữ của nó (hoặc `label`) và trạng thái: `"Drama, selected"`, `"Drama, not selected"`, `"Ada, removable"`. Tag thường không được đọc: hãy đưa điều nó nói vào label của control mà nó mô tả (`"Highlands, 2026, 4K"`).

## Adapter

Chạy trên mọi adapter. Dấu check và dấu × là [icon](/components/icon), vẽ bằng module image của adapter; không có module thì chúng để lại một khoảng trống.

## Theme token

`colors.secondary`, `secondaryForeground`, `primary`, `primaryForeground`, `destructive`, `destructiveForeground`, `foreground`, `border`, `ring`, và `success`, `warning`, `info` khi theme có; `typography.fontFamily`, `sm`, `md`; `spacing.xs`, `sm`, `md`; `radius.sm`, `full`; `focus.ringWidth`, `focus.scale`; `motion.duration`, `motion.easing`.
