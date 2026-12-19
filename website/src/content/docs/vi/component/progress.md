---
title: Progress
description: Thanh và vòng tiến trình có style cho tải xuống, cài đặt, phát video và các bước thiết lập.
group: Component
order: 26
---

`Progress` là một thanh tiến trình có style: một rãnh bo tròn màu secondary của theme với chỉ báo màu primary, kèm nhãn và giá trị phía trên. `ProgressCircle` hiển thị cùng giá trị đó bằng một vòng chấm. Cả hai được xây dựng trên [Progress](/base/progress) của base, trang này mô tả trạng thái mà chúng dùng chung.

## Import

```tsx
import { Progress, ProgressCircle } from "@tv-ui/component";
```

## Cách dùng

<tv-preview name="component/progress/usage"></tv-preview>

```tsx
<Progress label="Downloading update" value={45} showValue />;
```

### Một lượt tải xuống

Chỉ báo dài ra theo chuyển động của theme khi `value` đổi. `announceEvery={0.25}` đọc tiến trình ở mỗi phần tư và khi kết thúc. Bấm OK để tạm dừng và tiếp tục:

<tv-preview name="component/progress/download"></tv-preview>

```tsx
<List orientation="vertical" gap={40}>
  <Progress
    label="Downloading update"
    value={download.percent()}
    showValue
    announceEvery={0.25}
  />
  <Button variant="secondary" onPress={download.toggle}>
    {download.running() ? "Pause" : "Resume"}
  </Button>
</List>;
```

### Kích thước

`size` đặt độ dày của thanh: `sm` 6, `md` 10 (mặc định), `lg` 16 pixel. `width` mặc định là 640.

<tv-preview name="component/progress/sizes"></tv-preview>

```tsx
<Progress size="sm" value={30} />
<Progress size="md" value={55} />
<Progress size="lg" value={80} />
```

### Màu

`color` thay màu của chỉ báo, cho trạng thái mà thanh biểu thị (bộ nhớ gần đầy, tín hiệu tốt):

<tv-preview name="component/progress/colors"></tv-preview>

```tsx
<Progress label="Storage" value={92} showValue color="#dc2626ff" />
<Progress label="Signal" value={70} showValue color="#22c55eff" />
```

### Đếm số mục

Với `max` và `valueText`, giá trị được đọc như một con số đếm, trên màn hình và với trình đọc màn hình:

<tv-preview name="component/progress/valueText"></tv-preview>

```tsx
<Progress
  label="Installing apps"
  value={installed()}
  max={10}
  showValue
  valueText={(v) => `${v} of 10`}
/>;
```

### Phát video có buffer

<tv-preview name="component/progress/buffer"></tv-preview>

```tsx
<Progress
  value={position()}
  buffer={buffered()}
  size="sm"
  width={1400}
  color="#ef4444ff"
/>;
```

### Các bước

<tv-preview name="component/progress/steps"></tv-preview>

```tsx
<Progress value={story.percent()} steps={5} size="sm" width={1200} />;
```

### Chưa biết tiến trình

<tv-preview name="component/progress/indeterminate"></tv-preview>

```tsx
<Progress label="Connecting to the network" indeterminate />;
```

### Vòng tiến trình

Kích thước của `ProgressCircle` là `sm` 48, `md` 80 (mặc định) và `lg` 120 pixel, hoặc một con số. `showValue` vẽ phần trăm ở giữa; phần tử con thay thế nó.

<tv-preview name="component/progress/circle"></tv-preview>

```tsx
<ProgressCircle size="sm" value={uploaded()} />
<ProgressCircle size="md" value={uploaded()} />
<ProgressCircle size="lg" value={uploaded()} showValue />
<ProgressCircle size="md" indeterminate />
```

Một vòng nhỏ cạnh một dòng trạng thái:

<tv-preview name="component/progress/circleInline"></tv-preview>

```tsx
<Box direction="row" gap={24} align="center">
  <ProgressCircle size={40} dots={10} value={synced()} label="Syncing" />
  <Text fontSize={30} color="#a3a3a3ff">
    {`Syncing watch history, ${synced()}%`}
  </Text>
</Box>;
```

## Props

### `Progress`

Nhận mọi prop của [Progress base](/base/progress#props) trừ `track`, `indicator`, `bufferIndicator`, `height`, `color` và `style`, thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `label` | `string` | | Chữ phía trên thanh, cũng được đọc kèm giá trị. |
| `showValue` | `boolean` | `false` | Phần trăm (hoặc `valueText`) ở cuối hàng phía trên thanh. Ẩn khi không xác định. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Độ dày: 6, 10 hoặc 16 pixel. |
| `color` | `Color` | `colors.primary` | Màu chỉ báo. |
| `width` | `number` | `640` | Độ rộng của thanh và hàng nhãn. |
| `value`, `min`, `max` | `number` | `0`, `0`, `100` | Giá trị và khoảng của nó. |
| `indeterminate` | `boolean` | `false` | Chạy vòng lặp khi chưa biết tiến trình. |
| `buffer` | `number` | | Giá trị thứ hai bên dưới chỉ báo. |
| `steps` | `number` | `1` | Các đoạn bằng nhau được lấp đầy lần lượt. |
| `valueText` | `(value, fraction) => string` | | Được hiển thị và đọc thay cho phần trăm. |
| `announceEvery` | `number` | | Thông báo mỗi khi tiến trình vượt qua một bội số của tỉ lệ này. |
| `animated` | `boolean` | `true` | `false` dừng mọi hoạt ảnh. |

### `ProgressCircle`

Nhận mọi prop của [ProgressCircle base](/base/progress#progresscircle) trừ `track`, `indicator`, `size`, `color` và `style`, thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `size` | `"sm" \| "md" \| "lg" \| number` | `"md"` | 48, 80 hoặc 120 pixel, hoặc một kích thước. |
| `showValue` | `boolean` | `false` | Phần trăm (hoặc `valueText`) ở giữa. |
| `color` | `Color` | `colors.primary` | Màu của các chấm đã tới. |
| `dots` | `number` | `12` | Số chấm. |
| `children` | `Element` | | Được vẽ ở giữa, thay cho giá trị. |

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| xác định | Rãnh `colors.secondary`, chỉ báo `colors.primary` (hoặc `color`), bo tròn hoàn toàn. Thay đổi giá trị có hoạt ảnh trong `motion.duration`. |
| buffer | `colors.mutedForeground` ở 50% bên dưới chỉ báo. |
| không xác định | Một đoạn trượt qua rãnh; chữ giá trị bị ẩn. |
| giảm chuyển động | Chỉ báo không xác định nhấp nháy tại chỗ; thay đổi giá trị nhảy thẳng. |

## Focus và phím remote

Progress không nhận focus. Giữ remote ở các control quanh nó (Tạm dừng, Huỷ). Để người dùng dừng được ở một lượt tải trong danh sách, biến hàng đó thành một [Button](/components/button) và cho nó một nhãn có tiến trình.

## Chuột và con trỏ

Không xử lý con trỏ: hover và click đi xuyên qua.

## Trợ năng

- Nhãn và giá trị được đọc cùng nhau: `"Downloading update, 45 percent"`, hoặc `"Connecting to the network, busy"`.
- Dùng `announceEvery` cho những việc dài mà người dùng phải chờ: trình đọc màn hình nghe các mốc, không phải từng bước.
- Giá trị cũng là chữ trên màn hình (`showValue`), không chỉ là màu.

## Adapter

Chạy trên mọi adapter. Vòng lặp không xác định chạy trên đồng hồ khung hình của adapter khi có (`motion` từ `@tv-ui/adapter-solidtv/motion`), nếu không thì trên các animation frame của trình duyệt. Với `@tv-ui/adapter-solidtv`, góc bo được vẽ qua các shader mặc định của @solidtv/solid (`registerDefaultShaders`).

## Theme token

`colors.secondary`, `primary`, `mutedForeground`, `foreground`; `radius.full`; `typography.fontFamily`, `sm` (hàng nhãn; `md` trong vòng lớn); `spacing.xs`; `motion.duration`, `motion.easing`, `motion.reduced`.
