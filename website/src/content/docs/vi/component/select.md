---
title: Select
description: Select có style để chọn một lựa chọn trong một danh sách mở ra trên màn hình.
group: Component
order: 29
---

`Select` hiện lựa chọn đang chọn trong một ô có khung, với nhãn ở trên và dòng gợi ý hoặc lỗi ở dưới. **OK**, một cú click hay một cú chạm mở ra một menu các lựa chọn phía trên màn hình; người xem di chuyển trong đó bằng D-pad và chọn bằng **OK**. Nó hợp với danh sách quá dài để bày ra thành [radio](/components/radio): quốc gia, track âm thanh, hẹn giờ tắt. Nó được xây dựng trên [Select](/base/select) của base.

Menu được vẽ trong overlay của adapter. Với `@tv-ui/adapter-solidtv`, tạo renderer với extension `overlay`:

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";

const { render } = createRendererWith([overlay]);
```

## Import

```tsx
import { Select } from "@tv-ui/component";
```

## Cách dùng

`items` liệt kê các lựa chọn; một chuỗi vừa là giá trị vừa là nhãn:

<tv-preview name="component/select/usage"></tv-preview>

```tsx
<Select
  label="Quality"
  items={["Auto", "1080p", "720p", "480p"]}
  defaultValue="Auto"
/>;
```

Menu mở ra ở lựa chọn đang chọn. **Back** đóng nó mà không đổi gì, và dù thế nào focus cũng quay về ô.

### Controlled

Bên sở hữu giữ giá trị và cập nhật nó từ `onValueChange`:

<tv-preview name="component/select/controlled"></tv-preview>

```tsx
const [quality, setQuality] = createSignal<string | null>("Auto");

<Box direction="column" gap={24}>
  <Select
    label="Quality"
    items={["Auto", "1080p", "720p"]}
    value={quality()}
    onValueChange={setQuality}
  />
  <Text>{`Streaming quality: ${quality()}`}</Text>
</Box>;
```

### Placeholder và xóa lựa chọn

`placeholder` hiện khi chưa chọn gì. `clearable` thêm một lựa chọn ở đầu menu, mang nhãn của placeholder, để đặt giá trị về `null`. `maxVisible` đặt số lựa chọn hiện cùng lúc; phần còn lại cuộn như danh sách select của một trang web (phím, con lăn, thanh cuộn của ứng dụng bên cạnh chúng, kéo, vuốt), và menu mở ra đã cuộn tới lựa chọn đang chọn:

<tv-preview name="component/select/placeholder"></tv-preview>

```tsx
<Select
  label="Country"
  placeholder="Choose a country"
  items={countries}
  clearable
  maxVisible={5}
/>;
```

### Lựa chọn có mô tả

Một lựa chọn có thể là một đối tượng với `value` thuộc kiểu bất kỳ, một `label`, một dòng `description` nhạt và `disabled`:

<tv-preview name="component/select/options"></tv-preview>

```tsx
<Select
  label="Plan"
  defaultValue="standard"
  items={[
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
    {
      value: "family",
      label: "Family",
      description: "Coming soon",
      disabled: true,
    },
  ]}
/>;
```

Lựa chọn bị vô hiệu hóa thì mờ đi và bị D-pad bỏ qua.

### Nhóm

`{ group, options }` đặt các lựa chọn dưới một tiêu đề. Tiêu đề được đọc cùng lựa chọn đầu tiên của nhóm:

<tv-preview name="component/select/groups"></tv-preview>

```tsx
<Select
  label="Audio"
  defaultValue="en-51"
  items={[
    {
      group: "English",
      options: [
        { value: "en-51", label: "English 5.1" },
        { value: "en-st", label: "English Stereo" },
        { value: "en-ad", label: "English (Audio Description)" },
      ],
    },
    {
      group: "Other languages",
      options: [
        { value: "de", label: "Deutsch" },
        { value: "es", label: "Espanol" },
        { value: "it", label: "Italiano" },
      ],
    },
  ]}
/>;
```

### Tìm kiếm

Với danh sách dài, `search` thêm một ô tìm kiếm ở đầu menu. Nó là tùy chọn, nằm trong module riêng, nên select không có tìm kiếm sẽ không mang theo ô nhập:

<tv-preview name="component/select/search"></tv-preview>

```tsx
import { selectSearch } from "@tv-ui/component/select/search";

<Select
  label="Country"
  placeholder="Choose a country"
  items={countries}
  search={selectSearch()}
  searchPlaceholder="Search countries"
  maxVisible={5}
/>;
```

Chữ gõ từ bàn phím đi thẳng vào ô tìm kiếm, và focus chuyển tới kết quả khớp đầu tiên. Với remote, **Up** từ lựa chọn đầu tiên tới ô tìm kiếm và **OK** mở bàn phím ảo; **Down** quay lại các kết quả. Việc tìm kiếm không phân biệt hoa thường và dấu, và tìm cả trong mô tả; `match` thay thế cách tìm này, và `emptyText` hiện khi không có gì khớp (mặc định `"No results"`). `selectSearch(options)` chuyển `options` tiếp cho [Input](/components/input), để thêm `prefix` hay `inputMode`.

### Kích thước

`size` lấy chiều cao và cỡ chữ của ô, và của menu, từ thang của theme:

<tv-preview name="component/select/sizes"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <Select size="sm" label="Small" items={["One", "Two"]} width={360} />
  <Select label="Medium (default)" items={["One", "Two"]} width={420} />
  <Select size="lg" label="Large" items={["One", "Two"]} width={480} />
</List>;
```

### Gợi ý, lỗi và vô hiệu hóa

`description` thêm dòng gợi ý dưới ô. `error` làm khung chuyển đỏ, và một chuỗi sẽ thay dòng gợi ý. `disabled` làm mờ ô; nó không nhận focus và không mở ra:

<tv-preview name="component/select/states"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <Select
    label="Subtitles"
    description="Shown on every title"
    items={["Off", "English", "Deutsch"]}
    defaultValue="Off"
  />
  <Select
    label="Profile"
    placeholder="Choose a profile"
    items={["Kids", "Guest"]}
    error="Choose a profile to go on"
  />
  <Select label="Region" items={["Europe"]} defaultValue="Europe" disabled />
</List>;
```

### Giá trị và lựa chọn tùy biến

`renderValue` vẽ nội dung của ô và `renderItem` vẽ từng lựa chọn bên trong hàng của nó; `renderItem` biết lựa chọn có đang có focus và có đang được chọn hay không. `menuWidth` đặt chiều rộng của menu tách khỏi chiều rộng của ô:

<tv-preview name="component/select/custom"></tv-preview>

```tsx
const swatch = (color: string) => (
  <Box width={28} height={28} radius={14} color={color} />
);
const row = (option: SelectOption | null, color = theme.colors.foreground) => (
  <Box direction="row" align="center" gap={16}>
    {option ? swatch(option.value) : null}
    <Text color={color}>{option?.label ?? "No color"}</Text>
  </Box>
);

<Select
  label="Subtitle color"
  items={[
    { value: "#ef4444ff", label: "Red" },
    { value: "#f59e0bff", label: "Amber" },
    { value: "#22c55eff", label: "Green" },
    { value: "#3b82f6ff", label: "Blue" },
  ]}
  defaultValue="#f59e0bff"
  width={360}
  menuWidth={280}
  renderValue={(option) => row(option)}
  renderItem={(option, state) =>
    row(option, state.focused ? "#ffffffff" : theme.colors.foreground)
  }
/>;
```

### Sự kiện

`onOpenChange` nghe menu mở và đóng; `onValueChange` nhận giá trị và lựa chọn được chọn:

<tv-preview name="component/select/events"></tv-preview>

```tsx
const [log, setLog] = createSignal("Nothing yet");

<Box direction="column" gap={24}>
  <Select
    label="Speed"
    items={["0.5x", "1x", "1.5x", "2x"]}
    defaultValue="1x"
    onOpenChange={(open) => setLog(open ? "Opened" : "Closed")}
    onValueChange={(value) => setLog(`Chose ${value}`)}
  />
  <Text>{log()}</Text>
</Box>;
```

Truyền `open` để tự điều khiển menu.

### Một màn hình cài đặt

Các select trong một [List](/components/list) dọc: **Up** và **Down** di chuyển giữa chúng, **OK** mở một cái. Menu mở bên dưới ô của nó, hoặc bên trên khi bên dưới không đủ chỗ; `placement` ép một trong hai:

<tv-preview name="component/select/form"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <Select
    label="Picture mode"
    items={["Vivid", "Standard", "Cinema", "Game"]}
    value={mode()}
    onValueChange={setMode}
  />
  <Select
    label="Sound output"
    items={["TV speakers", "Soundbar", "Bluetooth"]}
    defaultValue="TV speakers"
  />
  <Select
    label="Sleep timer"
    items={["Off", "15 minutes", "30 minutes", "1 hour"]}
    defaultValue="Off"
    placement="above"
  />
</List>;
```

## Props

Nhận mọi prop của [Select của base](/base/select) trừ `style` (`items`, `value`, `onValueChange`, `placeholder`, `clearable`, `search`, `renderItem`…), cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `label` | `string` | | Chữ phía trên ô, cũng được đọc lên. Một dòng, dàn theo bề rộng của ô: nhãn vừa trong ô luôn hiện đủ trên mọi màn hình (trình duyệt của điện thoại có thể vẽ font rộng hơn một chút so với khi đo), và chỉ nhãn dài hơn ô mới bị cắt bằng `…` ở mép ô. Click hay chạm vào nó mở hoặc đóng menu, như trên ô; remote không bao giờ dừng ở nó. |
| `description` | `string` | | Dòng gợi ý dưới ô. |
| `error` | `string \| boolean` | | Đánh dấu giá trị không hợp lệ: khung đỏ, và một chuỗi hiện bên dưới thay cho `description`. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Chiều cao và cỡ chữ, cho ô và menu. |
| `width` | `number` | `480` | Chiều rộng của ô, và của menu nếu không đặt `menuWidth`. Một giá trị hay một lựa chọn dài hơn thế giữ trên một dòng, cắt bằng dấu ba chấm, và vẫn được đọc lên đầy đủ. |
| `look` | `Partial<SelectLook>` | | Ghi đè giao diện menu của theme (xem [Select của base](/base/select#props)). |

`selectLook(theme, size)` trả về giao diện menu theo một theme, cho một `Select` base của riêng bạn.

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| bình thường | Nền `colors.surface`, viền `colors.border` dày 2 px, `radius.md`. |
| `$focus` | Viền dày `focus.ringWidth` màu `colors.ring`. |
| lỗi | Viền màu `colors.destructive`, và thông báo bên dưới cũng màu đó. |
| `$disabled` | Độ mờ đục 40%. |
| menu | Một thẻ `colors.surface` với viền `colors.border` dày 2 px; lựa chọn có focus tô màu `colors.focus` (chữ `colors.focusForeground`), và một chấm `colors.ring` đánh dấu lựa chọn đang chọn. |

## Focus và phím remote

| Phím | Hành động |
| --- | --- |
| **Enter** / OK trên ô | Mở menu, focus ở lựa chọn đang chọn (hoặc lựa chọn đầu tiên khi chưa chọn gì), đã nằm trong tầm nhìn. |
| Một chữ cái (bàn phím) trên ô | Chọn lựa chọn kế tiếp bắt đầu bằng chữ đó, không mở menu. |
| **Up** / **Down** trong menu | Di chuyển giữa các lựa chọn, bỏ qua lựa chọn bị vô hiệu hóa; danh sách cuộn để focus luôn trong tầm nhìn. Ở hai đầu, focus vẫn ở trong menu. |
| **Left** / **Right** trong menu | Không làm gì: menu giữ lại chúng. |
| **Enter** / OK trên một lựa chọn | Chọn nó và đóng menu. |
| Một chữ cái (bàn phím) trong menu | Nhảy tới lựa chọn kế tiếp bắt đầu bằng các chữ vừa gõ; với `search`, gõ vào ô tìm kiếm. |
| **Back** / **Escape** | Đóng menu mà không đổi gì. |

Khi menu đóng, focus quay về ô.

Khi con trỏ đang được dùng với một adapter ẩn dáng focus (`focusVisible` với `@tv-ui/adapter-solidtv`), nền và chữ của lựa chọn có focus cũng không được vẽ. Focus vẫn ở nguyên chỗ, và phím kế tiếp vẽ lại nó (xem [Host components](/base/host#dáng-focus-khi-dùng-con-trỏ)).

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy:

- **Click** vào ô hay vào nhãn của nó mở menu, và click lần nữa vào một trong hai sẽ đóng nó lại, như select của một trang web; focus quay về ô. **Click** vào một lựa chọn sẽ chọn nó.
- Con trỏ là bàn tay khi ở trên ô và trên chữ của nhãn.
- **Rê chuột** lên ô đổi viền của nó sang `colors.mutedForeground` cùng độ rộng (không có vòng); lên một lựa chọn sẽ đánh dấu nó, và click sẽ chọn nó.
- **Con lăn** và **trackpad** trên một menu dài cuộn các lựa chọn theo từng pixel (không bao giờ cuộn trang phía sau); thanh cuộn của ứng dụng hiện bên cạnh chúng, trong phần đệm của menu, và kéo được chúng. **Kéo** chuột cũng di chuyển chúng, không chọn gì.
- Một cú **click** bên ngoài menu sẽ đóng nó.

## Cảm ứng

- **Chạm** vào ô hay nhãn của nó để mở menu, và chạm lần nữa để đóng; chạm vào một lựa chọn để chọn nó.
- **Vuốt** một menu dài để cuộn các lựa chọn; nó trôi tiếp sau khi nhấc ngón tay và không chọn gì.
- Chạm bên ngoài menu sẽ đóng nó.

## Trợ năng

Ô đọc nhãn, vai trò và giá trị của nó: `"Country, pop-up button, Japan"`, hoặc placeholder khi chưa chọn gì, thêm `"expanded"` khi menu đang mở. Mỗi lựa chọn đọc nhãn, mô tả, `"selected"` và vị trí của nó: `"Japan, selected, 3 of 10"`; lựa chọn đầu tiên của một nhóm bắt đầu bằng tiêu đề của nhóm. Một chữ cái gõ trên ô đang đóng sẽ đọc lên lựa chọn vừa được chọn.

## Adapter

Cần một adapter có overlay (`Overlay` và `bounds`): với `@tv-ui/adapter-solidtv`, đó là extension `overlay` của nó. Thiếu nó, ô vẫn hiện giá trị nhưng menu không mở ra, và một cảnh báo được ghi lại. Mọi thứ khác được dựng từ các [host component](/base/host) và theme token.

## Theme token

`colors.foreground`, `mutedForeground`, `surface`, `border`, `ring`, `destructive`; `typography.fontFamily`, `sm` (nhãn, gợi ý), `sm`, `md`, `lg` (theo `size`); `spacing.xs`, `sm`; `radius.md`; `focus.ringWidth`.
