---
title: Tabs
description: Thanh tab không style, và trạng thái lựa chọn để tự dựng thanh của riêng bạn.
group: Base
order: 30
---

`Tabs` là một thanh tab không style: một hàng (hoặc một cột) tab, trong đó một tab được chọn, dùng cho thanh điều hướng trên cùng của một trang hoặc cho các phần của một màn hình chi tiết. Phím mũi tên di chuyển dọc thanh và bỏ qua các tab bị vô hiệu hoá, OK hoặc một cú click chọn tab đang focus, và focus đi vào thanh ở đúng tab đang chọn, nên bấm Lên từ nội dung luôn quay về chỗ người dùng vừa rời đi. Bạn tự cho nó giao diện; [Tabs](/components/tabs) trong `@tv-ui/component` là cùng thanh đó với giao diện của theme.

`createTabs` chỉ là phần lựa chọn, cho một thanh tab bạn tự vẽ. Câu đọc lên (`tabLabel`) và quy tắc của Home và End (`edgeIndex`, `edgeKey`) là các hàm thuần trong `@tv-ui/core`.

## Import

```tsx
import {
  Tabs,
  createTabs,
  type TabItem,
  type TabState,
  type TabsProps,
} from "@tv-ui/base";
```

## Cách dùng

Các ví dụ cho tab một giao diện chung: tab đang chọn được tô nền (`$pressed`), tab đang focus có viền.

<tv-preview name="base/tabs/usage"></tv-preview>

```tsx
const items: TabItem[] = [
  { value: "home", label: "Home" },
  { value: "movies", label: "Movies" },
  { value: "shows", label: "Shows" },
  { value: "kids", label: "Kids", disabled: true },
  { value: "live", label: "Live TV" },
];

const tab = {
  direction: "row",
  align: "center",
  height: 64,
  padding: [0, 28],
  radius: 12,
  color: "#00000000",
  border: { width: 0, color: "#3b82f6ff" },
  $pressed: { color: "#3b82f6ff" },
  $focus: { border: { width: 4, color: "#3b82f6ff" } },
} satisfies BoxStyleSheet;

<Tabs autofocus items={items} gap={8} tabStyle={tab} textColor="#fafafaff" />;
```

Một tab không có chiều rộng sẽ vừa với nhãn của nó: cho `tabStyle` một `direction` dạng hàng và để `justify` ở đầu, hoặc cho nó một `width`.

### Tab kèm nội dung

Thanh giữ lựa chọn; phần nội dung bên dưới là của bạn. Ở dạng controlled, `value` đang chọn quyết định nội dung hiển thị. Xuống đi từ thanh vào nội dung, và Lên quay về tab đang chọn, không phải tab được focus lần cuối:

<tv-preview name="base/tabs/panels"></tv-preview>

```tsx
const [value, setValue] = createSignal("home");

<List orientation="vertical" gap={40}>
  <Tabs
    autofocus
    items={items}
    value={value()}
    onValueChange={setValue}
    tabStyle={tab}
  />
  <List gap={24}>
    <For each={rowFor(value())}>{(card) => <Card {...card} />}</For>
  </List>
</List>;
```

### Lựa chọn đi theo focus

Với `activation="automatic"`, di chuyển tới một tab là chọn nó, như màn hình chính của TV đổi các hàng nội dung khi người dùng lướt qua. `activationDelay` chờ đến khi focus dừng lại, để lướt qua các tab không tải từng tab một:

<tv-preview name="base/tabs/automatic"></tv-preview>

```tsx
<Tabs
  autofocus
  items={items}
  activation="automatic"
  activationDelay={300}
  value={value()}
  onValueChange={setValue}
  tabStyle={tab}
/>;
```

### Nội dung tab của riêng bạn

`tabStyle` nhận một hàm theo trạng thái của tab để giao diện đổi theo trạng thái, và `tab` vẽ nội dung: ở đây là một con số trong chấm đỏ.

<tv-preview name="base/tabs/custom"></tv-preview>

```tsx
<Tabs
  autofocus
  items={[
    { value: "inbox", label: "Inbox", badge: 4 },
    { value: "sent", label: "Sent" },
    { value: "drafts", label: "Drafts", badge: 1 },
  ]}
  gap={8}
  tabStyle={(s) => ({
    ...tab,
    height: 72,
    padding: [0, 24],
    gap: 12,
    color: s.selected ? "#fafafaff" : "#262626ff",
  })}
  tab={(item, state) => (
    <>
      <Text fontSize={30} color={state().selected ? "#0a0a0aff" : "#fafafaff"}>
        {item.label}
      </Text>
      {item.badge !== undefined && (
        <Box
          width={40}
          height={40}
          radius={20}
          color="#dc2626ff"
          direction="row"
          justify="center"
          align="center"
        >
          <Text fontSize={24}>{String(item.badge)}</Text>
        </Box>
      )}
    </>
  )}
/>;
```

### Nút trước và sau các tab

`prefix` và `suffix` là các điểm focus nằm cùng hàng (nút quay lại, nút tìm kiếm): phím mũi tên đi tiếp tới chúng khi qua tab đầu và tab cuối.

<tv-preview name="base/tabs/prefixSuffix"></tv-preview>

```tsx
<Tabs
  autofocus
  items={items.slice(0, 3)}
  tabStyle={tab}
  prefix={
    <Button label="Back" width={64} height={64} style={look}>
      <Text fontSize={30}>{"<"}</Text>
    </Button>
  }
  suffix={
    <Button label="Search" width={140} height={64} style={look}>
      <Text fontSize={30}>Search</Text>
    </Button>
  }
/>;
```

### Tab dọc

`orientation="vertical"` xếp các tab thành cột; Lên và Xuống di chuyển giữa chúng, dùng cho các mục của một màn hình cài đặt:

<tv-preview name="base/tabs/vertical"></tv-preview>

```tsx
<Tabs
  autofocus
  orientation="vertical"
  items={items}
  gap={8}
  tabStyle={{ ...tab, width: 320 }}
/>;
```

### Chỉ báo trượt

`indicator={tabsIndicator(options)}`, từ `@tv-ui/base/tabs/indicator`, vẽ giao diện của tab đang chọn một lần, phía sau các tab, và trượt nó (vị trí và chiều rộng) sang tab vừa được chọn thay vì chuyển ngay lập tức. Đưa giao diện qua options (`color`, `radius`, `border`; `place` đổi box của một tab thành box của chỉ báo, cho vạch gạch dưới nhãn) và bỏ `$pressed` khỏi `tabStyle`. Vị trí, kích thước, nền và clip của thanh (`x`, `y`, `width`, `height`, `grow`, `color`, `radius`, `clip`) chuyển sang một box bao quanh list, nên chỉ báo nằm giữa nền của thanh và các tab. Nó trượt trong `motion` (mặc định 200 ms, ease-out); vị trí đầu tiên hiện ngay, và khi giảm chuyển động mọi lần dời cũng vậy. Một nhãn nhận màu chữ đang chọn (`selectedTextColor`, hoặc một `tab` đọc `covered`) khi chỉ báo phủ được một nửa nhãn, và nhãn cũ trả lại màu đó khi chỉ báo rời khỏi một nửa nhãn, nên nhãn không bao giờ hiện màu chữ đang chọn ở ngoài nền: thời điểm được tính một lần cho mỗi lần dời từ đường cong của motion, không có gì chạy theo từng khung hình. Chỉ báo nằm trong nội dung của list (mỗi tab nằm trong một box vừa với nó, box của tab đầu tiên giữ chỉ báo bên dưới mọi tab), nên trong một thanh cuộn các tab của nó (có `width` và `clip`, như các tab của panel trên điện thoại) nó cuộn cùng các tab; một tab mà app chọn khi đang ở ngoài vùng nhìn thấy sẽ được cuộn vào vùng nhìn thấy trong lúc chỉ báo trượt tới, với extension `scroll` của adapter (bật sẵn trong các hàm khởi động của `@tv-ui/app`). Chỉ khi đó mỗi tab mới báo vị trí qua `onLayout`: thanh không dùng nó không mang theo code này. Phía trên là cùng thanh đó với nền đang chọn của từng tab, vốn nhảy:

<tv-preview name="base/tabs/indicator"></tv-preview>

```tsx
import { tabsIndicator } from "@tv-ui/base/tabs/indicator";

<Tabs
  items={items}
  tabStyle={{ height: 64, padding: [0, 28], color: "#00000000" }}
  indicator={tabsIndicator({ color: "#3b82f6ff", radius: 12 })}
/>;
```

### Thanh của riêng bạn trên `createTabs`

```tsx
const tabs = createTabs({ items, defaultValue: "movies" });

tabs.value(); // "movies"
tabs.select("shows"); // calls onValueChange, keeps it when uncontrolled
```

## Props

Nhận mọi prop của [List](/base/list) trừ `children`, `selected` và `onSelectedChange` (`orientation`, `gap`, `wrap`, `autofocus`, vị trí và kích thước), cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `items` | `TabItem[]` | bắt buộc | Các tab: `value`, `label`, `disabled`, `badge`. |
| `value` | `string` | | Lựa chọn dạng controlled: `value` của tab đang chọn. |
| `defaultValue` | `string` | tab bật đầu tiên | Lựa chọn ban đầu khi uncontrolled. |
| `onValueChange` | `(value: string) => void` | | Được gọi với tab vừa được chọn. |
| `activation` | `"manual" \| "automatic"` | `"manual"` | Manual: OK hoặc click mới chọn. Automatic: focus là chọn. |
| `activationDelay` | `number` | `0` | Với automatic, số mili giây focus phải dừng trên một tab trước khi chọn. |
| `disabled` | `boolean` | `false` | Mọi tab bỏ qua OK và con trỏ. |
| `tabStyle` | `BoxStyleSheet \| (state: TabState) => BoxStyleSheet` | một hàng vừa với nhãn | Khung của từng tab; `$pressed` là tab đang chọn. |
| `tabTransition` | `BoxProps["transition"]` | | Transition của từng tab. |
| `tab` | `(item, state: Accessor<TabState>) => Element` | nhãn | Vẽ nội dung một tab. |
| `prefix`, `suffix` | `Element` | | Các điểm focus trước và sau các tab. |
| `onTabFocus` | `(value: string) => void` | | Được gọi khi một tab nhận focus. |
| `scroll` | `ListScroll` | `"edge"` | Khi nào thanh cuộn để giữ tab đang focus trong khung nhìn. |
| `words` | `TabWords` | tiếng Anh | Các từ dùng khi đọc một tab. |
| `fontFamily`, `fontSize`, `textColor`, `selectedTextColor` | | `fontSize` 30 | Chữ của nội dung mặc định. |
| `indicator` | `TabsIndicatorFeature` | | `tabsIndicator()` từ `@tv-ui/base/tabs/indicator`: giao diện đang chọn được vẽ một lần và trượt từ tab này sang tab kia (xem [Chỉ báo trượt](#chỉ-báo-trượt)). Đọc một lần. |

`TabItem`:

| Trường | Kiểu | Mô tả |
| --- | --- | --- |
| `value` | `string` | Định danh tab: thứ mà `value` và `onValueChange` mang theo. |
| `label` | `string` | Chữ của tab, cũng được đọc lên. |
| `disabled` | `boolean` | Bị phím mũi tên bỏ qua, không nhận OK và con trỏ. |
| `badge` | `string \| number` | Một con số hoặc ghi chú ngắn cạnh nhãn, đọc sau nhãn. |

`TabState` (cho `tabStyle` và `tab`): `index`, `selected`, `covered`, `focused`, `disabled`. `covered` cho biết giao diện đang chọn nằm dưới nhãn của tab: hãy vẽ màu chữ đang chọn của nhãn theo nó, không theo `selected`. Khi không có chỉ báo nó bằng `selected`; khi có, nó đổi lúc chỉ báo phủ được một nửa nhãn.

### `createTabs(props)`

Nhận `items`, `value`, `defaultValue` và `onValueChange`, trả về `value()` (giá trị của tab đang chọn) và `select(value)`.

## Trạng thái

| Trạng thái | Khi nào |
| --- | --- |
| `$pressed` | Tab đang chọn. |
| `$focus` | Tab đang focus. |
| `$disabled` | Tab bị vô hiệu hoá, hoặc mọi tab khi có `disabled`. |

## Focus và phím remote

| Phím | Tác dụng |
| --- | --- |
| **Trái** / **Phải** (dọc: **Lên** / **Xuống**) | Tới tab bật kế tiếp, rồi tới `prefix` hoặc `suffix`; với `wrap`, qua cuối thì về đầu. |
| **Home** / **End** | Tới tab bật đầu tiên hoặc cuối cùng. |
| **OK** / **Enter** | Chọn tab đang focus (activation manual). |
| Các phím mũi tên còn lại | Rời thanh, đi vào nội dung. |

Focus đi vào thanh ở tab đang chọn, từ bất kỳ hướng nào.

Khi con trỏ đang được dùng với một adapter ẩn dáng focus (`focusVisible` với `@tv-ui/adapter-solidtv`), trạng thái `focused` mà `tabStyle` và `tab` nhận cũng không được vẽ. Focus vẫn ở nguyên chỗ, và phím kế tiếp vẽ lại nó (xem [Host components](/base/host#dáng-focus-khi-dùng-con-trỏ)).

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy:

- **Hover** gán `$hover` cho một tab; focus vẫn ở chỗ cũ. Click chuyển focus tới tab và chọn nó.
- **Click** chọn tab, giống như OK.
- **Cuộn chuột** trên thanh di chuyển dọc thanh, như phím mũi tên.
- **Bị vô hiệu hoá:** tab bị vô hiệu hoá bỏ qua hover và click.

## Cảm ứng

**Chạm** chọn tab. Một cú vuốt bắt đầu trên thanh sẽ cuộn trang, như ở mọi chỗ khác.

## Trợ năng

Một tab đọc nhãn, vị trí và việc nó có đang được chọn: `"Movies, tab, 2 of 5, selected"`, và có badge thì `"Downloads, 3, tab, 4 of 5"`. Truyền `words` để đọc bằng ngôn ngữ khác:

```tsx
<Tabs
  items={items}
  words={{ tab: "thẻ", of: "trên", selected: "đang chọn" }}
/>;
```

## Adapter

Chạy trên mọi adapter: nó chỉ được dựng từ các [host component](/base/host) (`List`, `Focusable`, `Text`) và `useFocus`. Chỉ báo trượt đọc vị trí của từng tab từ `onLayout` và di chuyển bằng các transition `x`, `y`, `width` và `height` mà mọi adapter đều vẽ.

## Theme token

Không có: giao diện đến từ các prop.
