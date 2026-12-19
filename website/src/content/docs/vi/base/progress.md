---
title: Progress
description: Thanh và vòng tiến trình chưa có style, có buffer, các bước, vòng lặp không xác định và thông báo.
group: Base
order: 16
---

`Progress` là một thanh tiến trình chưa có style: một rãnh với một chỉ báo rộng đúng bằng phần công việc đã xong. Nó còn có thể vẽ một buffer bên dưới chỉ báo (phần trình phát đã tải trước), chia thanh thành các bước (một story, các bước cài đặt) và chạy vòng lặp khi chưa biết tiến trình. `ProgressCircle` hiển thị cùng giá trị đó bằng một vòng chấm, còn `createProgress` là trạng thái không kèm phần tử nào, để bạn tự vẽ tiến trình theo cách của mình. Không thành phần nào nhận focus: trình đọc màn hình theo dõi chúng qua `label` và `announceEvery`.

## Import

```tsx
import {
  Progress,
  ProgressCircle,
  createProgress,
  type ProgressStateProps,
} from "@tv-ui/base";
```

## Cách dùng

Cho thanh một kích thước và giao diện cho rãnh và chỉ báo. `value` chạy từ `min` (0) đến `max` (100) và bị kẹp trong khoảng đó:

<tv-preview name="base/progress/usage"></tv-preview>

```tsx
<Progress
  label="Downloading"
  value={60}
  width={800}
  height={12}
  track={{ color: "#262626ff", radius: 999 }}
  indicator={{ color: "#3b82f6ff", radius: 999 }}
/>;
```

### Giá trị thay đổi

Khi `value` đổi, chỉ báo dài ra trong 300 ms (đặt `motion` để đổi thời lượng hoặc đường cong). `announceEvery={0.25}` để trình đọc màn hình đọc tiến trình ở 25, 50, 75 và 100 phần trăm, không phải ở mỗi lần thay đổi. Bấm OK để tạm dừng và tiếp tục:

<tv-preview name="base/progress/live"></tv-preview>

```tsx
<Progress
  label="Downloading"
  value={download.percent()}
  announceEvery={0.25}
  width={800}
  height={12}
  track={track}
  indicator={indicator}
/>;
```

### Buffer

`buffer` vẽ một giá trị thứ hai bên dưới chỉ báo, cùng khoảng, với giao diện riêng: phần trình phát video đã tải trước vị trí đang phát.

<tv-preview name="base/progress/buffer"></tv-preview>

```tsx
<Progress
  label="Playback"
  value={position()}
  buffer={buffered()}
  width={1200}
  height={8}
  track={track}
  indicator={{ color: "#ef4444ff", radius: 999 }}
  bufferIndicator={{ color: "#a3a3a3ff", radius: 999 }}
/>;
```

### Các bước

`steps` chia thanh thành các đoạn bằng nhau, cách nhau `stepGap` (mặc định 8), được lấp đầy lần lượt: các đoạn của một story, hoặc các màn hình của một bước cài đặt.

<tv-preview name="base/progress/steps"></tv-preview>

```tsx
<Progress
  value={story.percent()}
  steps={5}
  stepGap={12}
  width={1200}
  height={8}
  track={track}
  indicator={{ color: "#fafafaff", radius: 999 }}
/>;
```

### Chưa biết tiến trình

`indeterminate` cho một đoạn chạy vòng qua rãnh (mỗi vòng một `period`, mặc định 1600 ms) và được đọc là "busy". Khi chuyển động được giảm, đoạn đó lấp đầy rãnh và nhấp nháy tại chỗ thay vì di chuyển. `animated={false}` giữ nó đứng yên và sáng một nửa (thanh thứ hai):

<tv-preview name="base/progress/indeterminate"></tv-preview>

```tsx
<Progress
  label="Connecting"
  indeterminate
  width={800}
  height={12}
  track={track}
  indicator={indicator}
/>;
```

### Vòng tiến trình

`ProgressCircle` vẽ `dots` chấm (mặc định 12) trên một vòng có kích thước `size` (mặc định 96). Các chấm được lấp đầy theo chiều kim đồng hồ từ trên xuống khi `value` tăng, chấm ở mép hiện dần lên, và đuổi nhau khi `indeterminate`. Phần tử con được vẽ ở giữa:

<tv-preview name="base/progress/circle"></tv-preview>

```tsx
<ProgressCircle
  value={upload.percent()}
  size={160}
  dots={16}
  track={{ color: "#262626ff" }}
  indicator={{ color: "#3b82f6ff" }}
>
  <Text fontSize={36} color="#fafafaff">{`${upload.percent()}%`}</Text>
</ProgressCircle>;
```

### Giao diện của riêng bạn trên `createProgress`

`createProgress(props)` trả về tỉ lệ (0 đến 1), cho biết tiến trình có xác định hay không và văn bản mà trình đọc màn hình đọc, đồng thời phát các thông báo của `announceEvery`. `valueText` thay cho phần trăm trong văn bản đó:

<tv-preview name="base/progress/custom"></tv-preview>

```tsx
function Episodes(props: ProgressStateProps) {
  const state = createProgress(props);
  return (
    <Box direction="column" gap={16}>
      <Text fontSize={30} color="#fafafaff">
        {state.text()}
      </Text>
      <Box direction="row" gap={12}>
        {Array.from({ length: 8 }, (_, i) => (
          <Box
            width={96}
            height={54}
            radius={8}
            color={state.fraction() * 8 > i ? "#3b82f6ff" : "#262626ff"}
          />
        ))}
      </Box>
    </Box>
  );
}

<Episodes
  label="Season 1"
  value={watched()}
  max={8}
  valueText={(v) => `${v} of 8 episodes`}
/>;
```

## Props

### Dùng chung cho `Progress`, `ProgressCircle` và `createProgress`

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `value` | `number` | `0` | Công việc đã đi được bao xa, giữa `min` và `max`. Bị kẹp; giá trị không phải số được tính là `min`. |
| `min` | `number` | `0` | Đầu khoảng. |
| `max` | `number` | `100` | Cuối khoảng. Khoảng rỗng (`max <= min`) hiển thị 0. |
| `indeterminate` | `boolean` | `false` | Chưa biết tiến trình: chỉ báo chạy vòng lặp và `value` bị bỏ qua. |
| `label` | `string` | | Công việc là gì, được đọc kèm giá trị: `"Downloading, 45 percent"`. |
| `valueText` | `(value, fraction) => string` | | Được đọc thay cho phần trăm, ví dụ `"3 of 10 files"`. |
| `announceEvery` | `number` | | Thông báo tiến trình mỗi khi nó vượt qua một bội số của tỉ lệ này, và khi hoàn tất. Không có nó thì không thông báo gì. |

### `Progress`

Nhận mọi prop của [`Box`](/base/host#box) trừ `children` (vị trí và kích thước của thanh; `width` và `height` là bắt buộc, trừ khi thanh giãn trong một hàng flex), thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `track` | `BoxStyle` | | Giao diện của rãnh, hoặc của từng đoạn khi có `steps`. Rãnh cắt chỉ báo theo biên của nó. |
| `indicator` | `BoxStyle` | | Giao diện của chỉ báo. |
| `buffer` | `number` | | Giá trị thứ hai bên dưới chỉ báo, cùng khoảng. |
| `bufferIndicator` | `BoxStyle` | | Giao diện của buffer. |
| `steps` | `number` | `1` | Các đoạn bằng nhau, được lấp đầy lần lượt. |
| `stepGap` | `number` | `8` | Khoảng cách giữa các đoạn. |
| `motion` | `{ duration, easing? }` | 300 ms, `ease-out` | Cách chỉ báo dài ra khi `value` đổi. Không có khi chuyển động được giảm. |
| `period` | `number` | `1600` | Một vòng của chỉ báo không xác định, tính bằng mili giây. |
| `animated` | `boolean` | `true` | `false` dừng mọi hoạt ảnh: chỉ báo nhảy thẳng tới giá trị, và tiến trình không xác định hiển thị một rãnh đứng yên, sáng một nửa. |

### `ProgressCircle`

Nhận mọi prop của `Box` trừ `children`, `width` và `height`, thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `size` | `number` | `96` | Chiều rộng và chiều cao. |
| `dots` | `number` | `12` | Số chấm tạo nên vòng. |
| `dotSize` | `number` | `size / 8` | Chiều rộng và chiều cao của mỗi chấm. |
| `track` | `BoxStyle` | | Giao diện của các chấm chưa tới. |
| `indicator` | `BoxStyle` | | Giao diện của các chấm đã tới. |
| `period` | `number` | `1000` | Một vòng quay của vòng không xác định. |
| `animated` | `boolean` | `true` | `false` giữ vòng không xác định đứng yên. |
| `children` | `Element` | | Được vẽ ở giữa. |

### `createProgress(props)`

Nhận các prop dùng chung và trả về `{ fraction, indeterminate, text }`, ba accessor. Gọi nó trong lúc setup.

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| xác định | Chỉ báo rộng bằng phần của `value` trên rãnh; buffer, nếu có, nằm bên dưới. |
| hoàn tất | Chỉ báo lấp đầy rãnh. Được thông báo một lần khi có `announceEvery`. |
| không xác định | Một đoạn chạy vòng qua rãnh (với vòng tròn: các chấm đuổi nhau). |
| không xác định, giảm chuyển động | Chỉ báo lấp đầy rãnh và nhấp nháy. |
| `animated={false}` | Không có hoạt ảnh: chỉ báo nhảy tới từng giá trị, tiến trình không xác định đứng yên và sáng một nửa. |

## Focus và phím remote

Không thành phần nào nhận focus hay xử lý phím. Để remote tới được một tiến trình (một danh sách tải xuống), đặt nó trong một [Button](/base/button) có `label` là `text()` của `createProgress`, hoặc thông báo nó bằng `announceEvery`.

## Chuột và con trỏ

Không xử lý con trỏ: hover và click đi xuyên qua tới những gì nằm dưới thanh. Một thanh mà người dùng kéo để tua là một slider, không phải một progress.

## Trợ năng

- `label` gọi tên công việc; trình đọc màn hình đọc nó kèm giá trị: `"Downloading, 45 percent"`, `"Installing, 3 of 10 files"`, hoặc `"Connecting, busy"` khi không xác định.
- `announceEvery` đọc các mốc thay vì mọi thay đổi, để trình đọc màn hình không bị dồn dập; mốc 100 phần trăm luôn được đọc.
- Chuyển động theo cài đặt giảm chuyển động của nền tảng (với `@tv-ui/adapter-solidtv/motion`) và `motion.reduced` của theme: tiến trình không xác định nhấp nháy tại chỗ, và thay đổi giá trị nhảy thẳng.

## Adapter

Chạy trên mọi adapter: các box, một vùng cắt và đồng hồ khung hình của adapter. Vòng lặp không xác định chạy trên `frames` khi adapter có nó (với extension `motion`), nếu không thì trên các animation frame của trình duyệt; một trang không có vòng lặp nào đang chạy thì không tốn gì. Xem [Host components](/base/host#chuyển-động).

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { motion } from "@tv-ui/adapter-solidtv/motion";

createRendererWith([motion]).render(() => <App />);
```

## Theme token

Không có: giao diện đến từ `track`, `indicator` và `bufferIndicator`. `motion.reduced` của theme được cung cấp sẽ giảm chuyển động. [Progress có style](/components/progress) lấy giao diện từ theme.
