---
title: Number Input
description: "Ô nhập số chưa có style: một Input chỉ nhận số, với nút bước ở hai bên."
group: Base
order: 20
---

`NumberInput` là ô nhập số chưa có style: một [Input](/base/input) của base chỉ nhận số, với nút − và + ở hai bên. Remote di chuyển giữa ba phần này bằng Left và Right. OK trên một nút sẽ tăng hoặc giảm một bước; OK trên ô sẽ bắt đầu sửa, khi đó Up và Down đổi giá trị theo bước và bàn phím ảo hiện bàn phím số. Khi sửa xong, giá trị được làm tròn theo số chữ số thập phân và giữ trong khoảng `min` tới `max`. Giữ một nút thì nó lặp lại.

Trạng thái nằm trong `createNumberField`, nên một ô của riêng bạn (như [Number Input](/components/number-input) có style) có cùng cách đọc số, cách bước và các phím.

## Import

```tsx
import {
  NumberInput,
  StepIcon,
  createNumberField,
  holdToRepeat,
  type NumberInputProps,
} from "@tv-ui/base";
```

## Cách dùng

Ô nhận mọi prop giao diện của [Input](/base/input); `style` vẽ khung và focus của nó:

<tv-preview name="base/number-input/usage"></tv-preview>

```tsx
<NumberInput
  label="Copies"
  defaultValue={1}
  min={1}
  max={9}
  style={{
    padding: [12, 20],
    color: "#262626ff",
    radius: 12,
    border: { width: 2, color: "#404040ff" },
    $focus: { border: { width: 4, color: "#3b82f6ff" } },
  }}
  fontSize={30}
  textColor="#fafafaff"
/>;
```

### Số thập phân

Ô hiện số chữ số thập phân bằng số chữ số của `step` (`decimals` đặt riêng), và bàn phím ảo có phím dấu thập phân. `0.1 + 0.2` bước ra `0.3`, không bao giờ là `0.30000000000000004`:

<tv-preview name="base/number-input/decimals"></tv-preview>

```tsx
<NumberInput label="Speed" defaultValue={1} min={0.25} max={2} step={0.25} />;
```

### Nút của riêng bạn

`stepperStyle` vẽ các nút, `stepperSize` đặt cỡ và `stepperLabels` đặt tên để đọc lên. `steppers={false}` chỉ để lại ô nhập:

<tv-preview name="base/number-input/custom"></tv-preview>

```tsx
<NumberInput
  label="Temperature"
  defaultValue={21.5}
  step={0.5}
  min={16}
  max={30}
  width={440}
  height={72}
  stepperSize={72}
  stepperStyle={{
    color: "#262626ff",
    radius: 36,
    direction: "row",
    justify: "center",
    align: "center",
    $focus: { color: "#a855f7ff" },
  }}
  stepperLabels={["Cooler", "Warmer"]}
/>;
```

### Kéo ngang để chỉnh số

Import `numberScrub()` từ `@tv-ui/base/number-input/scrub` và truyền vào `scrub` để kéo ngang thay đổi giá trị bằng con trỏ `ew-resize` (được giữ khi kéo nếu có extension `desktop` của adapter; giữ **Shift** để chỉnh mịn, **Alt** để bước lớn; click bình thường vẫn mở nhập chữ):

<tv-preview name="base/number-input/scrub"></tv-preview>

```tsx
import { numberScrub } from "@tv-ui/base/number-input/scrub";

<NumberInput
  label="Opacity"
  defaultValue={75}
  min={0}
  max={100}
  scrub={numberScrub()}
/>;
```

### Ô của riêng bạn trên `createNumberField`

`createNumberField(props)` giữ giá trị và văn bản. Trải `input` của nó lên bất kỳ `Input` nào và gọi `step` từ các nút của bạn; `holdToRepeat` lặp lại khi giữ nút và `StepIcon` vẽ dấu − hoặc + (biểu tượng `minus` và `plus` của bộ icon khi adapter vẽ được ảnh, nếu không thì bằng các thanh):

```tsx
function Quantity(props: NumberFieldProps) {
  const number = createNumberField(props);
  const minus = holdToRepeat(() => number.step(-1));
  return (
    <List orientation="horizontal" gap={8} selected={1}>
      <Focusable
        width={64}
        height={64}
        label="Fewer"
        disabled={!number.canStep(-1)}
        onPress={() => number.step(-1)}
        onPointerDown={minus.onPointerDown}
        onPointerUp={minus.onPointerUp}
      >
        <StepIcon plus={false} size={24} color="#fafafaff" />
      </Focusable>
      <Input label="Quantity" width={160} {...number.input} />
    </List>
  );
}
```

## Props

Mọi prop của [Input](/base/input#props) trừ `value`, `defaultValue`, `onValueChange`, `format`, `allow`, `pattern`, `inputMode`, `onPaste`, `multiline` và `masked`, cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `value` | `number \| null` | | Giá trị controlled; `null` là ô trống. |
| `defaultValue` | `number \| null` | `null` | Giá trị ban đầu khi uncontrolled. |
| `onValueChange` | `(value: number \| null) => void` | | Mỗi lần sửa làm đổi số, mỗi bước, và giá trị được giữ trong khoảng khi sửa xong. |
| `onEditingChange` | `(editing: boolean) => void` | | Khi bắt đầu gõ vào ô, và khi gõ xong, sau `onValueChange` của giá trị được giữ: ứng dụng áp dụng số ngay có thể chờ đến khi gõ xong. |
| `min`, `max` | `number` | | Khoảng giá trị. Với `min` từ 0 trở lên, ô không nhận dấu trừ. |
| `step` | `number` | `1` | Một bước. |
| `largeStep` | `number` | `10` | Số bước của Page Up / Page Down. |
| `decimals` | `number` | theo `step` | Số chữ số sau dấu thập phân. |
| `decimal` | `string` | `"."` | Dấu thập phân. |
| `separator` | `string` | | Nhóm hàng nghìn khi không sửa, ví dụ `","`. |
| `arrowKeys` | `"editing" \| "always"` | `"editing"` | Up và Down đổi giá trị khi đang sửa; với `"always"` cả khi không sửa, và khi đó chúng không chuyển focus. |
| `announceSteps` | `boolean` | `true` | Đọc giá trị sau mỗi bước. |
| `disabled`, `readOnly` | `boolean` | `false` | Không sửa và không bước; `disabled` cũng không nhận focus. |
| `steppers` | `boolean` | `true` | Các nút − và +. |
| `textAlign` | `"start" \| "center"` | `"center"` | Vị trí của con số giữa hai nút. |
| `stepperStyle` | `BoxStyleSheet` | ô vuông tối, xanh khi có focus | Giao diện các nút. |
| `stepperSize` | `number` | chiều cao của ô | Cỡ các nút. |
| `stepperLabels` | `[string, string]` | `["Decrease", "Increase"]` | Tên các nút, được đọc lên. |
| `width` | `number` | `360` | Cả hàng, tính cả các nút. |
| `gap` | `number` | `8` | Khoảng cách giữa các nút và ô. |
| `scrub` | `NumberScrubFeature` | | Kéo ngang chỉnh số opt-in (`numberScrub()` từ `@tv-ui/base/number-input/scrub`). Đọc một lần. |

### `createNumberField(props)`

Nhận các prop ở trên từ `value` tới `readOnly` và trả về:

| Thành phần | Kiểu | Mô tả |
| --- | --- | --- |
| `draft` | `() => string` | Văn bản đang hiện: như đã gõ khi đang sửa, in kèm nhóm hàng nghìn khi không. |
| `value` | `() => number \| null` | Giá trị. |
| `step` | `(steps: number) => void` | Đổi giá trị theo bước (số âm là giảm), giữ trong khoảng. |
| `commit` | `() => void` | Làm tròn, giữ trong khoảng và in lại văn bản, như khi sửa xong. |
| `input` | `InputProps` | `value`, `onValueChange`, `onEditingChange`, `allow`, `onPaste`, `inputMode` và `extensions` cho một `Input`. |
| `canStep` | `(dir: 1 \| -1) => boolean` | Một bước theo hướng đó có đổi giá trị không; dùng để vô hiệu hóa nút. |

`holdToRepeat(run)` trả về `onPointerDown` và `onPointerUp`: chạy `run` ngay, rồi sau 400 ms cứ 80 ms một lần cho tới khi thả. `StepIcon` nhận `plus`, `size` (độ rộng của dấu) và `color`; nó vẽ biểu tượng `minus` hoặc `plus` khi adapter vẽ được ảnh, nếu không thì vẽ bằng các thanh.

Logic văn bản nằm trong `@tv-ui/core`, không có Solid: `parseNumberText`, `formatNumberText`, `isNumberDraft`, `normalizeDigits`, `clampNumber` và `stepNumber`.

## Trạng thái

| Trạng thái | Khi nào |
| --- | --- |
| `$focus` | Trên `style` của ô khi ô có focus; trên `stepperStyle` khi nút đó có focus. |
| `$disabled` | `disabled`; một nút cũng bị vô hiệu hóa ở đầu mút của khoảng. |

Trạng thái đang sửa không có state riêng: đọc `editing()` qua `fieldRef`.

## Focus và phím remote

Hàng này là một list: Left và Right di chuyển giữa nút −, ô và nút +; ban đầu focus ở ô.

| Phím | Trên một nút | Trên ô, không sửa | Trên ô, đang sửa |
| --- | --- | --- | --- |
| **Enter** / OK | Một bước. | Bắt đầu sửa. | Sửa xong: giá trị được làm tròn và giữ trong khoảng. |
| **Up** / **Down** | Chuyển focus. | Chuyển focus; với `arrowKeys="always"`, một bước. | Tăng hoặc giảm một bước. |
| **Page Up** / **Page Down** | | `largeStep` bước. | `largeStep` bước. |
| **Back** / **Escape** | Không bị giữ lại. | Không bị giữ lại. | Sửa xong, như Enter. |
| Một chữ số | | Bắt đầu sửa và gõ nó. | Gõ nó. |

Ô nhận chữ số, một dấu thập phân và, khi `min` nhỏ hơn 0 hoặc không đặt, một dấu trừ ở đầu; phím khác bị bỏ qua. Chữ số của các hệ chữ khác (Ả Rập, toàn độ rộng và các hệ khác) được gõ thành 0–9.

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy, rê chuột sẽ đánh dấu một nút hoặc ô. Bấm một nút sẽ bước một lần, và giữ 400 ms thì cứ 80 ms lặp lại một lần cho tới khi thả. Bấm vào ô sẽ sửa nó như mọi [Input](/base/input#chuột-và-con-trỏ).

## Cảm ứng

Chạm một nút sẽ bước, giữ ngón tay thì lặp lại. Chạm vào ô mở bàn phím ảo với các chữ số (và phím dấu thập phân khi ô có số thập phân). Một số được dán vào được đọc cùng dấu nhóm và chữ số của mọi hệ chữ: `"1,234.5"` và `"１２３"` được dán thành `1234.5` và `123`; nội dung dán không phải số bị bỏ qua.

## Trợ năng

Ô được đọc lên như một [Input](/base/input#trợ-năng): nhãn và giá trị. Các nút được đọc theo `stepperLabels`, và mỗi bước đọc giá trị mới, ngắt câu đang đọc, nên khi giữ phím người dùng nghe được đang ở đâu.

## Adapter

Chạy được trên mọi adapter chạy được [Input](/base/input#adapter); các nút cần `onPress` và các handler con trỏ của `Focusable`.

## Theme token

Không có.
