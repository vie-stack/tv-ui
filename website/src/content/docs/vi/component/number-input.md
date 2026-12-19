---
title: Number Input
description: Ô nhập số có style với nút bước, cho số lượng, giá, kênh và cài đặt.
group: Component
order: 30
---

`NumberInput` nhận một số: số lượng, giá, kênh, nhiệt độ. Nó là ô có khung của theme với nút − và + nằm trong khung, nhãn phía trên và gợi ý hoặc lỗi phía dưới. Khung hiện vòng focus khi ô hoặc một trong hai nút có focus, và tối đi khi đang sửa. Nó được xây dựng trên [Number Input](/base/number-input) của base.

Trên TV, các nút là cách nhanh: Left và Right tới chúng và OK bước một lần. OK trên ô bắt đầu sửa bằng chữ số từ remote hoặc bàn phím ảo, khi đó Up và Down cũng đổi giá trị theo bước. Khi sửa xong, giá trị được làm tròn và giữ trong khoảng `min` tới `max`.

## Import

```tsx
import { NumberInput } from "@tv-ui/component";
```

## Cách dùng

<tv-preview name="component/number-input/usage"></tv-preview>

```tsx
<NumberInput label="Copies" defaultValue={1} min={1} max={9} />;
```

### Controlled

`value` và `onValueChange` giữ số trong state của bạn. Ô trống là `null`:

<tv-preview name="component/number-input/controlled"></tv-preview>

```tsx
const [age, setAge] = createSignal<number | null>(18);

<NumberInput
  label="Age"
  value={age()}
  onValueChange={setAge}
  min={0}
  max={120}
/>;
```

### Khoảng và bước

`min` và `max` giới hạn giá trị: một nút mờ đi ở đầu mút của nó, và số gõ vượt quá một đầu được đưa về khi sửa xong. `step` đặt một bước và `largeStep` số bước của Page Up và Page Down. `step` thập phân hiện bấy nhiêu chữ số thập phân:

<tv-preview name="component/number-input/range"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <NumberInput
    label="Volume (0 to 100, step 5)"
    defaultValue={50}
    min={0}
    max={100}
    step={5}
    largeStep={4}
  />
  <NumberInput
    label="Speed (step 0.25)"
    defaultValue={1}
    min={0.25}
    max={2}
    step={0.25}
  />
</List>;
```

### Định dạng, tiền tố và hậu tố

`decimals` cố định số chữ số sau dấu thập phân và `separator` nhóm hàng nghìn khi ô không được sửa. `prefix` hay `suffix` là chuỗi thì được vẽ mờ, cho đơn vị tiền tệ hay đơn vị đo; một phần tử thì được vẽ như nó là:

<tv-preview name="component/number-input/format"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <NumberInput
    label="Price"
    prefix="$"
    defaultValue={1499.5}
    decimals={2}
    separator=","
    min={0}
    width={400}
  />
  <NumberInput
    label="Distance"
    suffix="km"
    defaultValue={12.5}
    step={0.1}
    min={0}
    width={400}
  />
</List>;
```

### Kích thước

`size` lấy cỡ chữ, chiều cao ô và các nút từ thang `sm`, `md` (mặc định) và `lg` của theme:

<tv-preview name="component/number-input/sizes"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <NumberInput size="sm" label="Small" defaultValue={1} width={280} />
  <NumberInput label="Medium (default)" defaultValue={2} width={320} />
  <NumberInput size="lg" label="Large" defaultValue={3} width={360} />
</List>;
```

### Gợi ý, lỗi, chỉ đọc và vô hiệu hóa

`description` là gợi ý phía dưới ô. `error` làm khung đỏ và hiện thông báo của nó thay cho gợi ý (`true` đánh dấu mà không có thông báo). `readOnly` hiện giá trị và tắt các nút; `disabled` làm mờ và không nhận focus:

<tv-preview name="component/number-input/states"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <NumberInput
    label="Seats"
    description="Up to 8 per order"
    defaultValue={2}
    min={1}
    max={8}
  />
  <NumberInput label="Tickets" defaultValue={12} error="At most 10 tickets" />
  <NumberInput label="Read-only" defaultValue={4} readOnly />
  <NumberInput label="Disabled" defaultValue={4} disabled />
</List>;
```

### Không nút, phím mũi tên luôn đổi giá trị

`steppers={false}` chỉ để lại ô. Với `arrowKeys="always"`, Up và Down đổi giá trị mà không cần sửa, như số kênh; khi đó chúng không chuyển focus, nên hãy đặt ô như vậy ở chỗ Left và Right dẫn đi tiếp:

<tv-preview name="component/number-input/plain"></tv-preview>

```tsx
<NumberInput
  label="Channel"
  defaultValue={101}
  min={1}
  max={999}
  steppers={false}
  arrowKeys="always"
  width={240}
/>;
```

### Sự kiện

`onValueChange` nhận mỗi lần gõ làm đổi số, mỗi bước, và giá trị được giữ trong khoảng khi sửa xong:

<tv-preview name="component/number-input/events"></tv-preview>

```tsx
const [log, setLog] = createSignal("Nothing yet");

<NumberInput
  label="Quantity"
  defaultValue={1}
  min={0}
  max={20}
  onValueChange={(v) => setLog(`Value: ${v ?? "empty"}`)}
/>;
```

### Kéo ngang để chỉnh số

Import `numberScrub()` từ `@tv-ui/component/number-input/scrub` và truyền vào `scrub` để kéo ngang thay đổi số từ nhãn hoặc từ ô khi chưa chỉnh sửa, với con trỏ `ew-resize` (được giữ khi kéo nếu có extension `desktop` của adapter):

<tv-preview name="component/number-input/scrub"></tv-preview>

```tsx
import { numberScrub } from "@tv-ui/component/number-input/scrub";

<NumberInput
  label="Opacity"
  suffix="%"
  defaultValue={75}
  min={0}
  max={100}
  scrub={numberScrub()}
  width={320}
/>;
```

## Props

Mọi prop của [Number Input của base](/base/number-input#props) trừ các prop giao diện (`fontSize`, `textColor`, `style`, `padding`, `height`, `stepperStyle`, `stepperSize` và các prop tương tự), cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `label` | `string` | | Chữ phía trên ô, cũng được đọc lên. Một dòng, cắt bằng `…` theo bề rộng của ô khi dài hơn. |
| `description` | `string` | | Gợi ý phía dưới ô, cũng được đọc lên. |
| `error` | `string \| boolean` | | Khung đỏ, và thông báo phía dưới thay cho `description`. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Cỡ chữ, chiều cao và các nút theo thang của theme. |
| `prefix`, `suffix` | `Element \| string` | | Trước và sau số; chuỗi được vẽ mờ. |
| `value` | `number \| null` | | Giá trị controlled; `null` là trống. |
| `defaultValue` | `number \| null` | `null` | Giá trị ban đầu khi uncontrolled. |
| `onValueChange` | `(value: number \| null) => void` | | Mỗi thay đổi. |
| `min`, `max` | `number` | | Khoảng giá trị. |
| `step`, `largeStep` | `number` | `1`, `10` | Một bước; số bước của Page Up / Page Down. |
| `decimals` | `number` | theo `step` | Số chữ số sau dấu thập phân. |
| `decimal`, `separator` | `string` | `"."`, không có | Dấu thập phân; dấu nhóm hàng nghìn hiện khi không sửa. |
| `arrowKeys` | `"editing" \| "always"` | `"editing"` | Khi nào Up và Down đổi giá trị. |
| `steppers` | `boolean` | `true` | Các nút − và +, vẽ bằng biểu tượng `minus` và `plus` của bộ icon. |
| `textAlign` | `"start" \| "center"` | `"center"` | Vị trí của con số giữa hai nút. |
| `stepperLabels` | `[string, string]` | `["Decrease", "Increase"]` | Tên các nút, được đọc lên. |
| `width` | `number` | `360` | Chiều rộng khung. |
| `disabled`, `readOnly` | `boolean` | `false` | |
| `scrub` | `NumberScrubFeature` | | Kéo ngang chỉnh số opt-in (`numberScrub()` từ `@tv-ui/component/number-input/scrub`). Đọc một lần. |

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| bình thường | Khung `colors.surface` với viền `colors.border` dày 2 px; các nút trong suốt. |
| có focus | Viền khung thành vòng focus dày `focus.ringWidth` màu `colors.ring`, dù phần nào có focus; nút có focus được tô `colors.muted` và cũng có vòng focus. |
| đang sửa | Khung được tô `colors.background`; caret rộng `caret.width` (3), màu `caret.color` (`colors.ring`), vùng chọn `colors.ring` ở 40%. |
| ở đầu mút | Nút đó có độ mờ đục 40%, focus bỏ qua nó. |
| lỗi | Viền khung `colors.destructive`, thông báo màu `colors.destructive`. |
| vô hiệu hóa | Độ mờ đục 40%. |

## Focus và phím remote

| Phím | Trên một nút | Trên ô, không sửa | Trên ô, đang sửa |
| --- | --- | --- | --- |
| **Left** / **Right** | Tới ô hoặc đi tiếp. | Tới một nút. | Di chuyển caret. |
| **Enter** / OK | Một bước. | Bắt đầu sửa. | Sửa xong. |
| **Up** / **Down** | Chuyển focus. | Chuyển focus (`arrowKeys="always"`: một bước). | Một bước. |
| **Page Up** / **Page Down** | | `largeStep` bước. | `largeStep` bước. |
| **Back** | Không bị giữ lại. | Không bị giữ lại. | Sửa xong. |
| **0**–**9** | | Bắt đầu sửa và gõ nó. | Gõ nó. |

Chỉ gõ được một số: chữ số, một dấu thập phân và một dấu trừ ở đầu khi `min` không đặt hoặc nhỏ hơn 0.

Khi con trỏ đang được dùng với một adapter ẩn dáng focus (`focusVisible` với `@tv-ui/adapter-solidtv`), viền focus của ô (đường viền màu `colors.ring`) cũng không được vẽ. Focus vẫn ở nguyên chỗ, và phím kế tiếp vẽ lại nó (xem [Host components](/base/host#dáng-focus-khi-dùng-con-trỏ)).

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy, rê chuột đổi màu nền của một nút, và trên ô thì pha màu nền của ô, khung giữ nguyên (với tiện ích `hover` của adapter). Bấm một nút sẽ bước một lần, và giữ thì lặp lại (sau 400 ms, cứ 80 ms một lần). Bấm vào ô sẽ sửa nó và đặt caret.

## Cảm ứng

Chạm một nút sẽ bước, giữ ngón tay thì lặp lại. Chạm vào ô mở bàn phím ảo với các chữ số, và phím dấu thập phân khi ô có số thập phân. `"1,234.50"` hay `"１２３"` toàn độ rộng được dán vào sẽ được đọc thành số; văn bản không phải số không được dán.

## Trợ năng

Ô được đọc lên cùng nhãn, giá trị và gợi ý. Các nút được đọc là `"Decrease"` và `"Increase"` (`stepperLabels` đổi tên chúng), và mỗi bước đọc giá trị mới, ngắt câu đang đọc.

## Adapter

Chạy được trên mọi adapter chạy được [Input](/base/input#adapter). Với `@tv-ui/adapter-solidtv`, bàn phím ảo mở với input mode `numeric` hoặc `decimal`.

## Theme token

`colors.surface`, `background`, `foreground`, `mutedForeground`, `muted`, `border`, `ring`, `destructive`; `typography.fontFamily`, `sm` (nhãn, gợi ý), `sm`/`md`/`lg` (ô); `spacing.xs`; `radius.sm` (nút), `radius.md` (khung); `focus.ringWidth`; `caret.blink`.
