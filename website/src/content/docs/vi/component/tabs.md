---
title: Tabs
description: Thanh tab có style với năm variant và ba kích thước.
group: Component
order: 50
---

`Tabs` là thanh tab có style cho thanh điều hướng trên cùng của một trang hoặc các phần của một màn hình: `underline` (một đường dưới tab đang chọn), `pill`, `segmented` (một rãnh mà tab đang chọn nổi lên trong đó), `outline`, `chip` (mỗi tab là một chip có nền, cho một hàng bộ lọc phía trên danh sách kết quả) hoặc `nav` (giao diện của các mục trên thanh menu, để các phần của một trang giống menu của app). Tab đang focus có màu nền focus của theme (hoặc vòng viền bên ngoài, với `focusStyle="ring"`; không phóng to), badge được vẽ thành viên thuốc nhỏ sau nhãn, và nhãn dài bị cắt bằng dấu ba chấm. Đây là [Tabs của base](/base/tabs) với giao diện của theme, nên phím, con trỏ và câu đọc lên đều giống nhau.

## Import

```tsx
import { Tabs, type TabItem } from "@tv-ui/component";
```

## Cách dùng

<tv-preview name="component/tabs/usage"></tv-preview>

```tsx
const items: TabItem[] = [
  { value: "home", label: "Home" },
  { value: "movies", label: "Movies" },
  { value: "shows", label: "Shows" },
  { value: "kids", label: "Kids", disabled: true },
  { value: "live", label: "Live TV" },
];

<Tabs autofocus items={items} onValueChange={(v) => navigate(v)} />;
```

### Variant

<tv-preview name="component/tabs/variants"></tv-preview>

```tsx
<List orientation="vertical" gap={40}>
  <Tabs items={items} variant="underline" />
  <Tabs items={items} variant="pill" />
  <Tabs items={items} variant="segmented" />
  <Tabs items={items} variant="outline" />
  <Tabs items={items} variant="chip" />
  <Tabs items={items} variant="nav" />
</List>;
```

### Kích thước

<tv-preview name="component/tabs/sizes"></tv-preview>

```tsx
<List orientation="vertical" gap={40}>
  <Tabs items={items} variant="pill" size="sm" />
  <Tabs items={items} variant="pill" size="md" />
  <Tabs items={items} variant="pill" size="lg" />
</List>;
```

### Badge và tab bị vô hiệu hoá

`badge` (một con số, `"New"`) được vẽ sau nhãn và đọc sau nhãn. Tab bị vô hiệu hoá bị làm mờ và phím mũi tên bỏ qua nó.

<tv-preview name="component/tabs/badges"></tv-preview>

```tsx
const items: TabItem[] = [
  { value: "all", label: "All" },
  { value: "downloads", label: "Downloads", badge: 3 },
  { value: "new", label: "New", badge: "12" },
  { value: "rented", label: "Rented", disabled: true },
];

<List orientation="vertical" gap={40}>
  <Tabs autofocus variant="pill" items={items} />
  <Tabs variant="segmented" items={items} />
</List>;
```

### Tab kèm nội dung

Ở dạng controlled, tab đang chọn quyết định nội dung bên dưới. Xuống đi vào nội dung; Lên quay về tab đang chọn.

<tv-preview name="component/tabs/panels"></tv-preview>

```tsx
const [value, setValue] = createSignal("movies");

<List orientation="vertical" gap={48}>
  <Tabs autofocus items={items} value={value()} onValueChange={setValue} />
  <Row category={value()} />
</List>;
```

### Lựa chọn đi theo focus

`activation="automatic"` chọn tab mà focus dừng lại, sau `activationDelay`: nội dung đổi khi người dùng lướt qua các tab, không cần bấm OK.

<tv-preview name="component/tabs/automatic"></tv-preview>

```tsx
<Tabs
  autofocus
  variant="segmented"
  items={items}
  activation="automatic"
  activationDelay={300}
  value={value()}
  onValueChange={setValue}
/>;
```

### Nhãn dài và nhiều tab

`maxTabWidth` cắt nhãn dài bằng dấu ba chấm; nhãn vẫn được đọc đầy đủ. Thanh rộng hơn chỗ của nó sẽ cuộn khi focus tới mép.

<tv-preview name="component/tabs/scrolling"></tv-preview>

```tsx
<Tabs
  autofocus
  maxTabWidth={260}
  items={categories.map((label) => ({ value: label, label }))}
/>;
```

### Nút trước và sau

`prefix` và `suffix` là các điểm focus nằm cùng hàng:

<tv-preview name="component/tabs/prefixSuffix"></tv-preview>

```tsx
<Tabs
  autofocus
  items={items}
  prefix={<Button variant="ghost">Back</Button>}
  suffix={<Button variant="secondary">Search</Button>}
/>;
```

### Chỉ báo trượt

Mặc định giao diện của tab đang chọn chuyển sang tab mới ngay lập tức. Để nó trượt, truyền `indicator={tabsIndicator()}` từ `@tv-ui/component/tabs/indicator`: giao diện của tab đang chọn (nền của `pill`, nền nổi của tab `segmented`, vạch của `underline`, khung của `outline`) được vẽ một lần, phía sau các tab, và di chuyển cùng chiều rộng của nó sang tab mới trong `motion` của theme (200 ms, ease-out), để mắt theo được lựa chọn. Nó chỉ dời một box theo vị trí và kích thước; không có gì xung quanh phải layout lại. Giao diện focus vẫn là của tab (nền của nó, hoặc vòng bên ngoài nó) và không có gì phóng to. Vị trí đầu tiên hiện ngay, và khi giảm chuyển động (reduced motion) mọi lần dời cũng vậy. Một nhãn đổi sang màu chữ đang chọn khi nền phủ được một nửa nhãn, và nhãn cũ đổi lại khi nền rời khỏi một nửa nhãn, nên không nhãn nào hiện màu chữ đang chọn ở ngoài nền trong lúc trượt. Trong một thanh cuộn các tab của nó (đặt `width` và `clip`), chỉ báo cuộn cùng các tab, và một tab được chọn khi đang ở ngoài vùng nhìn thấy sẽ được cuộn vào trong lúc chỉ báo trượt tới. Đây là tuỳ chọn opt-in: thanh không dùng nó không mang theo chút code nào của nó.

<tv-preview name="component/tabs/sliding"></tv-preview>

```tsx
import { tabsIndicator } from "@tv-ui/component/tabs/indicator";

<Tabs items={items} variant="pill" indicator={tabsIndicator()} />;
```

`tabsIndicator({ color, radius, border, place, motion })` ghi đè giao diện của variant. Một thanh cuộn các tab của nó cũng dùng được chỉ báo:

```tsx
<Tabs
  variant="pill"
  width={900}
  clip
  items={categories}
  indicator={tabsIndicator()}
/>;
```

Một tab được chọn khi đang ở ngoài vùng nhìn thấy (một `value` do app đặt, một panel được vuốt trên điện thoại) sẽ cuộn vào vùng nhìn thấy với extension `scroll` của adapter, bật sẵn trong các hàm khởi động của `@tv-ui/app`; focus vẫn ở nguyên chỗ. Một render prop `tab` vẽ màu chữ đang chọn của nhãn theo `state().covered`, vốn đi theo chỉ báo, không theo `state().selected`.

## Props

Nhận mọi prop của [Tabs của base](/base/tabs#props) trừ `tabStyle`, `fontFamily`, `fontSize`, `textColor` và `selectedTextColor` (`items`, `value`, `defaultValue`, `onValueChange`, `activation`, `activationDelay`, `disabled`, `tab`, `prefix`, `suffix`, `orientation`, `words`, …), cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `variant` | `"underline" \| "pill" \| "segmented" \| "outline" \| "chip" \| "nav"` | `"underline"` | Giao diện của thanh và tab đang chọn. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Cỡ chữ và padding. |
| `focusStyle` | `"fill" \| "ring"` | `focus.buttons` của theme (`"fill"`) | Cách báo focus: `"fill"` đổi nền tab thành `colors.focus` với chữ màu `colors.focusForeground`; `"ring"` vẽ vòng `focus.ringWidth` màu `colors.ring` bên ngoài nó, sát mép (cách `focus.ringOffset` khi theme đặt). |
| `maxTabWidth` | `number` | | Chiều rộng tối đa của một tab; nhãn dài hơn bị cắt bằng dấu ba chấm. |
| `indicator` | `TabsIndicatorFeature` | | `tabsIndicator()` từ `@tv-ui/component/tabs/indicator`: giao diện đang chọn trượt từ tab này sang tab kia thay vì nhảy (xem [Chỉ báo trượt](#chỉ-báo-trượt)). Đọc một lần. |
| `pressFill` | `boolean` | `true` | Khi có chỉ báo trượt, `false` để chỉ báo trượt trả lời cú ấn của ngón tay: tab không hiện nền ấn. Không có chỉ báo thì nền ấn luôn hiện. |

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| bình thường | Chữ màu `colors.mutedForeground`. |
| đang chọn | `underline`: chữ `colors.foreground` và đường `colors.primary` dày 4 px bên dưới. `pill`: nền `colors.primary` với chữ `primaryForeground`. `segmented`: nổi trên `colors.background` trong rãnh `colors.secondary`. `outline`: khung `colors.border` 2 px. `chip`: nền `colors.primary` với chữ `primaryForeground`, còn chip chưa chọn có nền `colors.secondary` với chữ `secondaryForeground`; cả hai bo góc `radius.full`. `nav`: như một mục của thanh menu ([TopNav](/blocks/top-nav)): nền `colors.secondary` với chữ `colors.foreground`, còn tab chưa chọn trong suốt với chữ `mutedForeground`; bo góc `radius.md` và cách nhau `spacing.xs`. |
| `$focus` | Nền `colors.focus`, chữ `colors.focusForeground`; với `focusStyle="ring"`, vòng `focus.ringWidth` màu `colors.ring` bên ngoài tab và không gì khác, nên tab có focus không bao giờ trông như tab đang chọn. Không phóng to: kích thước giữ nguyên nên không có gì xung quanh dịch chuyển. Theme có `focus.scale` lớn hơn 1 sẽ làm nó to lên ([Theme](/components/theme)). |
| `$disabled` | Độ mờ 40%. |

Màu nền chuyển dần trong `motion.duration`. Với `indicator`, giao diện đang chọn thay vào đó trượt sang tab mới trong `motion.duration`.

Badge là một viên nhỏ sau nhãn: nền `colors.secondary` với chữ `secondaryForeground`, nền `primaryForeground` với chữ `primary` trên tab `pill` hoặc `chip` đang chọn, nền `colors.background` với chữ `foreground` trên `chip` chưa chọn, nền `colors.background` với chữ `foreground` trên tab bình thường của rãnh `segmented` và trên tab `nav` đang chọn, nên nó không bao giờ trùng màu với nền bên dưới.

## Focus và phím remote

- **Trái** / **Phải** di chuyển giữa các tab đang bật (Lên / Xuống khi dọc); **Home** và **End** nhảy về hai đầu.
- **OK** chọn tab đang focus, trừ khi `activation="automatic"` đã chọn rồi.
- Focus đi vào thanh ở tab đang chọn.

Khi con trỏ đang được dùng với một adapter ẩn dáng focus (`focusVisible` với `@tv-ui/adapter-solidtv`), nền và chữ của tab có focus cũng không được vẽ. Focus vẫn ở nguyên chỗ, và phím kế tiếp vẽ lại nó (xem [Host components](/base/host#dáng-focus-khi-dùng-con-trỏ)).

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy, **hover** đánh dấu một tab, **click** chuyển focus tới và chọn nó và **cuộn chuột** di chuyển dọc thanh. Tab bị vô hiệu hoá bỏ qua chúng.

## Cảm ứng

**Chạm** chọn tab.

## Trợ năng

Một tab đọc `"Movies, tab, 2 of 5, selected"`, có badge thì badge đọc sau nhãn: `"Downloads, 3, tab, 2 of 4"`. Nhãn bị cắt vẫn được đọc đầy đủ. `words` dịch câu đọc lên.

## Adapter

Chạy trên mọi adapter: nó chỉ được dựng từ các [host component](/base/host) và theme token, và đo nhãn bằng `measureText`. Dưới `@tv-ui/adapter-solidtv`, góc bo được vẽ qua các shader mặc định của @solidtv/solid (`registerDefaultShaders`).

## Theme token

`colors.foreground`, `mutedForeground`, `primary`, `primaryForeground`, `secondary`, `secondaryForeground`, `background`, `surface`, `border`, `ring`; `typography.fontFamily`, `sm` (badge), `sm`, `md`, `lg` (theo `size`); `spacing.xs`, `sm`, `md`, `lg`; `radius.md`, `lg`, `full`; `focus.ringWidth`, `focus.scale`; `motion.duration`, `motion.easing`.
