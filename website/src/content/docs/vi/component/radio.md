---
title: Radio
description: Nhóm radio có style để chọn một trong vài lựa chọn.
group: Component
order: 26
---

`RadioGroup` và `Radio` cho người xem chọn đúng một trong vài lựa chọn vừa đủ hiện trên màn hình: chất lượng phát, chế độ hình ảnh, gói đăng ký. Mỗi radio là một vòng tròn có viền, có chấm ở giữa khi được chọn, theo sau là nhãn và một dòng mô tả tùy chọn. Chúng được xây dựng trên [Radio](/base/radio) của base.

Trên TV, nhóm là một nhóm focus: D-pad di chuyển giữa các radio, và **OK** chọn radio đang có focus. Focus đi vào nhóm sẽ đáp xuống radio đang được chọn. Với danh sách lựa chọn dài hơn mà cần gọn, hãy dùng select.

## Import

```tsx
import { Radio, RadioGroup } from "@tv-ui/component";
```

## Cách dùng

`options` tạo sẵn các radio; một chuỗi vừa là giá trị vừa là nhãn:

<tv-preview name="component/radio/usage"></tv-preview>

```tsx
<RadioGroup options={["Auto", "1080p", "720p", "480p"]} defaultValue="Auto" />;
```

### Radio là children

Tự viết các radio khi bạn muốn đặt chúng trong bố cục của riêng mình, hoặc với props riêng. Nhóm chọn radio có `value` bằng giá trị của nhóm:

<tv-preview name="component/radio/children"></tv-preview>

```tsx
<RadioGroup defaultValue="en">
  <Radio value="en" label="English" />
  <Radio value="de" label="Deutsch" />
  <Radio value="it" label="Italiano" />
</RadioGroup>;
```

### Controlled

Nơi sở hữu giữ giá trị và cập nhật nó từ `onValueChange`:

<tv-preview name="component/radio/controlled"></tv-preview>

```tsx
const [quality, setQuality] = createSignal("Auto");

<Box direction="column" gap={24}>
  <RadioGroup
    options={["Auto", "1080p", "720p"]}
    value={quality()}
    onValueChange={setQuality}
  />
  <Text>{`Streaming quality: ${quality()}`}</Text>
</Box>;
```

`value` có thể là kiểu bất kỳ: số, chuỗi, đối tượng. `null` nghĩa là không chọn radio nào.

### Nằm ngang

`orientation="horizontal"` xếp các radio thành một hàng; Left và Right di chuyển giữa chúng, Up và Down rời khỏi nhóm:

<tv-preview name="component/radio/horizontal"></tv-preview>

```tsx
<RadioGroup
  orientation="horizontal"
  options={["Small", "Medium", "Large"]}
  defaultValue="Medium"
/>;
```

### Mô tả

Một lựa chọn dạng đối tượng nhận `description`: một dòng chữ nhạt dưới nhãn, cũng được đọc lên:

<tv-preview name="component/radio/descriptions"></tv-preview>

```tsx
<RadioGroup
  defaultValue="standard"
  options={[
    { value: "basic", label: "Basic", description: "One screen, HD" },
    {
      value: "standard",
      label: "Standard",
      description: "Two screens, Full HD",
    },
    {
      value: "premium",
      label: "Premium",
      description: "Four screens, 4K and HDR",
    },
  ]}
/>;
```

### Nội dung thêm

Children của một `Radio` nằm dưới nhãn và mô tả: một mức giá, một huy hiệu, phần tử bất kỳ:

<tv-preview name="component/radio/content"></tv-preview>

```tsx
<RadioGroup orientation="horizontal" defaultValue="year">
  <Radio value="month" label="Monthly" description="Cancel any time">
    <Text color={theme.colors.primary}>$9.99 / month</Text>
  </Radio>
  <Radio value="year" label="Yearly" description="Two months free">
    <Text color={theme.colors.primary}>$99 / year</Text>
  </Radio>
</RadioGroup>;
```

### Kích thước

`size` chọn cỡ chữ và vòng tròn theo thang chữ `sm`, `md` và `lg` của theme; đặt trên nhóm, nó áp cho các radio tạo từ `options`:

<tv-preview name="component/radio/sizes"></tv-preview>

```tsx
<List orientation="horizontal" gap={64}>
  <RadioGroup size="sm" options={["Small", "Option"]} defaultValue="Small" />
  <RadioGroup size="md" options={["Medium", "Option"]} defaultValue="Medium" />
  <RadioGroup size="lg" options={["Large", "Option"]} defaultValue="Large" />
</List>;
```

### Vô hiệu hóa

Một lựa chọn bị vô hiệu hóa sẽ mờ đi và bị D-pad cũng như con trỏ bỏ qua; một nhóm bị vô hiệu hóa vô hiệu hóa mọi radio của nó và giữ nguyên giá trị:

<tv-preview name="component/radio/disabled"></tv-preview>

```tsx
<List orientation="horizontal" gap={64}>
  <RadioGroup
    defaultValue="wifi"
    options={[
      { value: "wifi", label: "Wi-Fi" },
      {
        value: "ethernet",
        label: "Ethernet",
        description: "No cable",
        disabled: true,
      },
      { value: "mobile", label: "Mobile hotspot" },
    ]}
  />
  <RadioGroup disabled options={["On", "Off"]} defaultValue="Off" />
</List>;
```

### Chọn khi nhận focus

Mặc định các phím mũi tên chỉ di chuyển focus và **OK** mới chọn, nên lướt qua các lựa chọn không bao giờ vô tình đổi một thiết lập. `followFocus` chọn radio mà focus vừa tới, như nhóm radio trên máy tính làm với phím mũi tên. Hãy dùng nó ở nơi thay đổi rẻ và thấy ngay, chẳng hạn một bộ lọc:

<tv-preview name="component/radio/followFocus"></tv-preview>

```tsx
<RadioGroup
  followFocus
  orientation="horizontal"
  options={["Movies", "Series", "Kids"]}
  defaultValue="Movies"
/>;
```

### Một màn hình cài đặt

Vài nhóm đặt cạnh nhau, mỗi nhóm dưới một tiêu đề, trong một [List](/components/list) ngang để Left và Right di chuyển giữa chúng:

<tv-preview name="component/radio/settings"></tv-preview>

```tsx
const [mode, setMode] = createSignal("standard");

<List orientation="horizontal" gap={96}>
  <Box direction="column" gap={16} width={360}>
    <Text>Picture mode</Text>
    <RadioGroup
      value={mode()}
      onValueChange={setMode}
      options={[
        { value: "vivid", label: "Vivid" },
        { value: "standard", label: "Standard" },
        {
          value: "cinema",
          label: "Cinema",
          description: "Warmer, as the director meant",
        },
        { value: "game", label: "Game", description: "Lowest input lag" },
      ]}
    />
  </Box>
  <Box direction="column" gap={16} width={360}>
    <Text>Sound output</Text>
    <RadioGroup
      options={["TV speakers", "Soundbar", "Bluetooth"]}
      defaultValue="TV speakers"
    />
  </Box>
</List>;
```

## Props

### RadioGroup

Nhận mọi prop của [List của base](/base/list) trừ `selected` và `onSelectedChange` (`orientation`, `gap`, `wrap`, `autofocus`, bố cục), cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `options` | `(string \| RadioOption<V>)[]` | | Các radio được tạo sẵn. Một đối tượng có `value`, `label`, và tùy chọn `description` và `disabled`. |
| `value` | `V \| null` | | Giá trị controlled. `null` nghĩa là không chọn radio nào. |
| `defaultValue` | `V \| null` | | Giá trị ban đầu khi uncontrolled. |
| `onValueChange` | `(value: V) => void` | | Được gọi với giá trị của radio mà OK, một cú click hay một cú chạm vừa chọn. |
| `orientation` | `"vertical" \| "horizontal"` | `"vertical"` | Hướng xếp các radio và hướng của các phím mũi tên di chuyển giữa chúng. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Kích thước của các radio tạo từ `options`. |
| `disabled` | `boolean` | `false` | Vô hiệu hóa mọi radio của nhóm. |
| `followFocus` | `boolean` | `false` | Chọn radio nhận được focus. |
| `wrap` | `boolean` | `false` | Qua radio cuối cùng, phím mũi tên tiếp tục từ radio đầu tiên. |
| `children` | `Element` | | Các radio của riêng bạn, sau các radio tạo từ `options`. |

### Radio

Nhận mọi prop của [Radio của base](/base/radio) trừ `label` và `children`, cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `value` | `V` | | Giá trị của nó trong nhóm. |
| `label` | `string` | bắt buộc | Chữ bên cạnh vòng tròn, cũng được đọc lên. |
| `description` | `string` | | Một dòng chữ nhạt dưới nhãn, cũng được đọc lên. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Cỡ chữ và cỡ vòng tròn. |
| `disabled` | `boolean` | `false` | Mờ đi, bị bỏ qua khi điều hướng, bỏ qua OK và con trỏ. |
| `checked`, `defaultChecked`, `onCheckedChange` | | | Một radio nằm ngoài nhóm: trạng thái chọn của riêng nó (xem [Radio của base](/base/radio#radio-đứng-riêng)). |
| `children` | `Element` | | Nội dung dưới nhãn và mô tả. |

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| chưa chọn | Vòng tròn trong suốt với viền `colors.border` dày 3 px. |
| đã chọn (`$pressed`) | Viền `colors.primary` và một chấm `colors.primary` hiện dần lên. |
| `$focus` | Cả hàng có nền `colors.surface` và vòng dày `focus.ringWidth` màu `colors.ring`. |
| `$disabled` | Độ mờ đục 40%. |

## Focus và phím remote

| Phím | Hành động |
| --- | --- |
| **Up** / **Down** | Nhóm dọc: tới radio trước hoặc sau, bỏ qua radio bị vô hiệu hóa; qua hai đầu, focus rời khỏi nhóm (hoặc quay vòng, với `wrap`). |
| **Left** / **Right** | Nhóm ngang: như trên, theo hàng. |
| **Enter** / OK | Chọn radio đang có focus và gọi `onValueChange`. Bấm lại radio đang được chọn không đổi gì. |
| **Back** | Không bị giữ lại: ứng dụng nhận nó. |

Focus đi vào nhóm sẽ tới radio đang được chọn, hoặc radio đầu tiên khi chưa chọn radio nào. Với `followFocus`, di chuyển focus cũng chọn luôn.

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy:

- **Rê chuột** chỉ đổi sắc nhẹ phần vòng tròn (giữ nền của hàng nhãn trong suốt); focus vẫn ở chỗ cũ.
- **Click** chọn radio đó, cùng con đường với OK.
- **Con lăn** di chuyển focus trong nhóm, như các phím mũi tên.
- **Bị vô hiệu hóa:** radio bị vô hiệu hóa bỏ qua hover và click.

## Cảm ứng

- **Chạm** vào một radio sẽ focus và chọn nó.
- Một cú vuốt bắt đầu trên radio sẽ cuộn trang.
- Trên điện thoại cầm dọc (theme từ `narrowTheme`), hàng của một radio cao ít nhất 36 pixel CSS (`controlHeight`), khoảng trống trên và dưới nội dung tăng đều.

## Trợ năng

Khi nhận focus, trình đọc màn hình đọc nhãn, vai trò, trạng thái, vị trí trong nhóm và mô tả: `"1080p, radio button, selected, 2 of 4"` hoặc `"Ethernet, radio button, not selected, 2 of 3, No cable"`. Vị trí của một radio được đếm theo thứ tự các radio trong nhóm được mount.

## Adapter

Chạy được trên mọi adapter: nó chỉ được dựng từ các [host component](/base/host) (một List và các Focusable) và theme token. Với `@tv-ui/adapter-solidtv`, góc bo tròn và viền của các vòng tròn được vẽ qua các shader mặc định của @solidtv/solid, do ứng dụng đăng ký khi khởi động (`registerDefaultShaders`).

## Theme token

`colors.foreground`, `mutedForeground`, `primary`, `border`, `surface`, `ring`; `typography.fontFamily`, `sm` (mô tả), `sm`, `md`, `lg` (theo `size`); `spacing.xs`, `sm`, `md` (khoảng cách của nhóm ngang); `radius.md`; `focus.ringWidth`; `motion.duration`, `easing` (chấm hiện dần).
