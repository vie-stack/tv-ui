---
title: Spinner
description: Chỉ báo đang bận chưa có style, và createLoop cho hoạt ảnh của riêng bạn.
group: Base
order: 17
---

`Spinner` là một chỉ báo đang bận chưa có style cho những việc không biết trước thời lượng: các chấm lần lượt sáng lên, trên một vòng tròn hoặc trên một hàng. Nó chỉ vẽ các box và chỉ đổi độ trong suốt của chúng, nên vẫn nhẹ với GPU của TV. `createLoop` là đồng hồ phía sau nó (và phía sau Progress, Skeleton và Shimmer), cho những hoạt ảnh lặp của riêng bạn.

## Import

```tsx
import { Spinner, createLoop, useReducedMotion } from "@tv-ui/base";
```

## Cách dùng

Từ trái sang phải: một vòng thông báo "Loading" khi nó xuất hiện, một hàng ba chấm, một vòng mười hai chấm chậm hơn, và một vòng đứng yên (`animated={false}`):

<tv-preview name="base/spinner/usage"></tv-preview>

```tsx
<Spinner size={96} dot={{ color: "#fafafaff" }} label="Loading" speak />
<Spinner shape="dots" size={24} dot={{ color: "#fafafaff" }} />
<Spinner size={96} count={12} period={1400} dot={{ color: "#3b82f6ff" }} />
<Spinner size={96} animated={false} dot={{ color: "#a3a3a3ff" }} />
```

### Cạnh một dòng chữ

<tv-preview name="base/spinner/inline"></tv-preview>

```tsx
<Box direction="row" gap={24} align="center">
  <Spinner size={40} dot={{ color: "#a3a3a3ff" }} />
  <Text fontSize={30} color="#a3a3a3ff">
    Loading channels…
  </Text>
</Box>;
```

### Vòng lặp của riêng bạn trên `createLoop`

`createLoop(() => ({ period, running?, once? }))` trả về pha của một vòng lặp, từ 0 đến 1. Các vòng lặp cùng chu kỳ chạy đồng bộ với nhau trên một đồng hồ dùng chung, đồng hồ này dừng khi không còn vòng lặp nào chạy. Ở đây một thanh nảy qua lại:

<tv-preview name="base/spinner/loop"></tv-preview>

```tsx
function Bounce() {
  const phase = createLoop(() => ({ period: 1200 }));
  const x = () => (phase() < 0.5 ? phase() * 2 : 2 - phase() * 2) * 320;
  return (
    <Box width={400} height={16} radius={8} color="#262626ff" clip>
      <Box x={x()} y={0} width={80} height={16} radius={8} color="#3b82f6ff" />
    </Box>
  );
}
```

Kiểm tra `useReducedMotion()` trong một vòng lặp có di chuyển đồ vật: nó là true khi nền tảng hoặc theme yêu cầu giảm chuyển động.

## Props

Nhận mọi prop của [`Box`](/base/host#box) trừ `children`, `width` và `height` (vị trí, độ trong suốt của spinner), thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `shape` | `"ring" \| "dots"` | `"ring"` | Các chấm trên vòng tròn đuổi nhau, hoặc một hàng chấm lần lượt sáng lên. |
| `size` | `number` | `64` | Chiều rộng và chiều cao của vòng, hoặc chiều cao của hàng. |
| `count` | `number` | 8 trên vòng, 3 trên hàng | Số chấm. |
| `dotSize` | `number` | `size / 6` trên vòng, `size / 2` trên hàng | Chiều rộng và chiều cao của mỗi chấm. |
| `dot` | `BoxStyle` | | Giao diện của mỗi chấm (màu của nó). |
| `period` | `number` | `1000` | Một chu kỳ, tính bằng mili giây. |
| `label` | `string` | | Thứ đang được tải. |
| `speak` | `boolean` | `false` | Đọc `label` khi spinner xuất hiện. |
| `animated` | `boolean` | `true` | `false` giữ các chấm đứng yên. |

### `createLoop(options)`

| Tuỳ chọn | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `period` | `number` | | Một chu kỳ, tính bằng mili giây. |
| `running` | `boolean` | `true` | Vòng lặp đã dừng ở pha 0 và rời khỏi đồng hồ. |
| `once` | `boolean` | `false` | Một chu kỳ tính từ lúc bắt đầu chạy, sau đó ở pha 1. |

`options` là một hàm, được đọc theo cách reactive. `useReducedMotion()` trả về một accessor: cài đặt của nền tảng (qua adapter) hoặc `motion.reduced` của theme được cung cấp.

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| đang chạy | Chấm dẫn đầu sáng hoàn toàn, các chấm phía sau mờ dần; chấm dẫn đầu dời đi một chấm sau mỗi `period / count`. |
| giảm chuyển động | Mọi chấm cùng nhấp nháy, nên không có gì chạy quanh vòng. |
| `animated={false}` | Đứng yên: chấm đầu tiên sáng, các chấm khác ở 40%. |

## Focus và phím remote

Spinner không nhận focus và không xử lý phím. Trong lúc nó hiển thị, giữ focus ở thứ người dùng có thể thao tác (một nút Huỷ), hoặc ở control được focus gần nhất của màn hình.

## Chuột và con trỏ

Không xử lý con trỏ: hover và click đi xuyên qua.

## Trợ năng

- Spinner im lặng trừ khi đặt `speak`: khi đó `label` được đọc lúc nó xuất hiện. Chỉ đọc cho những lần chờ do người dùng khởi động hoặc cần biết, chẳng hạn một màn hình đang tải.
- Khi việc xong, hãy nói ra (`useAnnounce()`), hoặc chuyển focus tới nội dung vừa tới.
- Khi chuyển động được giảm, các chấm nhấp nháy tại chỗ thay vì chạy vòng.

## Adapter

Chạy trên mọi adapter. Vòng lặp chạy trên `frames` của adapter (với extension `motion`) hoặc trên các animation frame của trình duyệt; xem [Host components](/base/host#chuyển-động).

## Theme token

Không có: giao diện đến từ `dot`. [Spinner có style](/components/spinner) dùng theme.
