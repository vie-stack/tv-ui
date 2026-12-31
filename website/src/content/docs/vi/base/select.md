---
title: Select
description: "Một lựa chọn trong một danh sách: ô không style, mở ra một menu phía trên màn hình."
group: Base
order: 19
---

`Select` là một select không style: một ô nhận focus hiện lựa chọn đang chọn, và một menu các lựa chọn mà **OK**, một cú click hay một cú chạm mở ra trong overlay của adapter. Trong menu, D-pad di chuyển, **OK** chọn, và **Back** đóng nó; focus quay về ô. Giao diện của ô đến từ `style`, của menu từ `look`, còn `renderValue` và `renderItem` vẽ nội dung theo cách của bạn. Các lựa chọn, tìm kiếm, gõ để nhảy và các câu đọc lên đến từ `@tv-ui/core` (`flattenSelect`, `filterSelect`, `typeahead`, `selectLabel`), vốn không có Solid bên trong.

## Import

```tsx
import { Select } from "@tv-ui/base";
```

Menu cần overlay của adapter. Với `@tv-ui/adapter-solidtv`:

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";

const { render } = createRendererWith([overlay]);
```

## Cách dùng

`items` liệt kê các lựa chọn: chuỗi, `{ value, label, description?, disabled? }`, hoặc `{ group, options }`. Không có `style`, ô là một hộp tối chuyển xanh khi có focus:

<tv-preview name="base/select/usage"></tv-preview>

```tsx
<Select
  label="Quality"
  items={["Auto", "1080p", "720p", "480p"]}
  defaultValue="Auto"
  width={360}
  height={64}
  look={{ fontSize: 30 }}
/>;
```

### Tìm kiếm

`search` nhận một hàm vẽ ô tìm kiếm của menu. `selectSearch()` từ `@tv-ui/base/select/search` vẽ một [Input](/base/input) của base; module này là tùy chọn, nên select không có tìm kiếm sẽ không mang theo ô nhập:

<tv-preview name="base/select/search"></tv-preview>

```tsx
import { selectSearch } from "@tv-ui/base/select/search";

<Select
  label="Country"
  placeholder="Choose a country"
  items={countries}
  search={selectSearch()}
  width={420}
  maxVisible={5}
/>;
```

Một ô của riêng bạn nhận `SelectSearchProps`: `value` và `onValueChange` của chuỗi tìm, `placeholder`, `width`, `height`, `look` của menu, và `onKey(event, editing)`, các phím của menu, để gọi trước tiên từ hàm xử lý phím của ô. `menuKeys(props)` từ cùng module chính là hàm xử lý đó dưới dạng một [extension của Input](/base/input#extension).

### Ô và menu có style

`style` là giao diện của ô, với các trạng thái `$focus` và `$disabled`, như mọi focusable. `look` là của menu: màu nền, màu lựa chọn có focus, bo góc, chiều cao hàng:

<tv-preview name="base/select/styled"></tv-preview>

```tsx
<Select
  label="Speed"
  items={["0.5x", "1x", "1.5x", "2x"]}
  defaultValue="1x"
  width={300}
  height={64}
  style={{
    color: "#262626ff",
    radius: 12,
    padding: [0, 24],
    $focus: { border: { width: 4, color: "#3b82f6ff" } },
  }}
  look={{
    fontSize: 28,
    menuColor: "#171717ff",
    focusColor: "#a855f7ff",
    radius: 20,
    itemHeight: 60,
  }}
/>;
```

### Nội dung của riêng bạn

`renderValue(option)` vẽ nội dung của ô (`option` là `null` khi chưa chọn gì) và `renderItem(option, state)` vẽ nội dung từng lựa chọn, với `state.focused` và `state.selected`. `chevron={false}` bỏ mũi tên của ô:

<tv-preview name="base/select/custom"></tv-preview>

```tsx
<Select
  label="Rating"
  items={["G", "PG", "PG-13", "R"].map((r) => ({ value: r, label: r }))}
  defaultValue="PG"
  width={300}
  height={64}
  chevron={false}
  renderValue={(option) => (
    <Box direction="row" gap={12} align="center">
      <Text fontSize={22} color="#a3a3a3ff">
        Max
      </Text>
      <Text fontSize={30}>{option?.label ?? "-"}</Text>
    </Box>
  )}
  renderItem={(option, state) => (
    <Box direction="row" gap={12} align="center">
      <Box
        width={10}
        height={10}
        radius={5}
        color={state.selected ? "#22c55eff" : "#00000000"}
      />
      <Text fontSize={28} color={state.focused ? "#ffffffff" : "#d4d4d4ff"}>
        {option.label}
      </Text>
    </Box>
  )}
/>;
```

## Props

Nhận mọi prop của [Focusable](/base/host#focusable) trừ `children`, `onPress`, `onKeyDown` và `label` (`width`, `height`, `disabled`, `autofocus`, `onFocusChange`…), cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `items` | `SelectItem<V>[]` | bắt buộc | Chuỗi, lựa chọn `{ value, label, description?, disabled? }`, hoặc nhóm `{ group, options }`. |
| `value` | `V \| null` | | Giá trị controlled. `null` nghĩa là không chọn gì. |
| `defaultValue` | `V \| null` | | Giá trị ban đầu khi uncontrolled. |
| `onValueChange` | `(value: V \| null, option: SelectOption<V> \| null) => void` | | Được gọi với lựa chọn vừa chọn, hoặc `null` khi xóa. |
| `open` | `boolean` | | Trạng thái mở controlled. |
| `onOpenChange` | `(open: boolean) => void` | | Được gọi khi menu mở hoặc đóng. |
| `placeholder` | `string` | | Hiện, và được đọc lên, khi chưa chọn gì. |
| `label` | `string` | | Được đọc trước giá trị. |
| `clearable` | `boolean \| string` | `false` | Một lựa chọn ở đầu menu để xóa giá trị; một chuỗi là nhãn của nó (mặc định: placeholder, nếu không thì `"None"`). |
| `search` | `SelectSearch` | | Vẽ một ô tìm kiếm ở đầu menu. |
| `searchPlaceholder` | `string` | `"Search"` | Placeholder của ô tìm kiếm. |
| `match` | `(option, query) => boolean` | | Lựa chọn có khớp chuỗi tìm hay không. Mặc định: nhãn hoặc mô tả chứa chuỗi tìm, không phân biệt hoa thường và dấu. |
| `emptyText` | `string` | `"No results"` | Hiện khi tìm không thấy gì. |
| `menuWidth` | `number` | của ô | Chiều rộng của menu. |
| `maxVisible` | `number` | `6` | Số lựa chọn hiện cùng lúc; phần còn lại cuộn (phím, con lăn, thanh cuộn, kéo, vuốt: xem bên dưới). `6.5` hiện thêm nửa lựa chọn kế tiếp, để thấy là còn nữa ở nơi thanh cuộn chỉ hiện khi đang cuộn (điện thoại). |
| `scrollBar` | `ScrollBarFeature` | của ứng dụng | Thanh cuộn bên cạnh các lựa chọn khi có nhiều hơn `maxVisible`: `scrollBar()` từ `@tv-ui/component/scroll-bar`. Mặc định là `bar` của `ScrollBarProvider` gần nhất (không có trên TV). Nó được vẽ trong phần đệm ở mép phải của menu, bên trong viền, không bao giờ đè lên một lựa chọn. |
| `placement` | `"auto" \| "below" \| "above"` | `"auto"` | Nơi menu mở ra: `auto` mở bên dưới, hoặc bên trên khi bên dưới không đủ chỗ. Khi cả hai phía đều thiếu chỗ, nó dùng phía rộng hơn và thấp lại; các lựa chọn cuộn bên trong. |
| `stageHeight` | `number` | của stage | Chiều cao mà menu phải nằm gọn bên trong. |
| `equals` | `(a: V, b: V) => boolean` | `Object.is` | So sánh các giá trị. |
| `renderValue` | `(option: SelectOption<V> \| null) => Element` | | Vẽ nội dung của ô. Mặc định: nhãn, hoặc placeholder. |
| `renderItem` | `(option: SelectOption<V>, state: SelectItemState) => Element` | | Vẽ một lựa chọn bên trong hàng của nó. Mặc định: nhãn, mô tả và một chấm khi được chọn. |
| `style` | `BoxStyleSheet` | | Giao diện của ô. Mặc định: nền tối chuyển sang `focusColor` khi có focus. |
| `look` | `SelectLook` | | Giao diện của menu, xem bên dưới. |
| `chevron` | `boolean` | `true` | Một mũi tên ở cuối ô: icon vector `chevronDown`, nằm giữa theo cả hai chiều (`Chevron` vẽ bằng thanh khi adapter không có ảnh). |
| `width`, `height` | `number` | `400`, `itemHeight` | Kích thước của ô. |
| `labelPress` | `(handlers: SelectLabelPress) => void` | | Nhận `onPointerDown` và `onPress`: trải chúng lên một `Focusable` của bạn (nhãn của ô), và một cú click hay chạm vào nó mở hoặc đóng menu như trên ô. Chỉ đọc một lần. |

`SelectLook`: `fontFamily`, `fontSize` (26), `textColor`, `mutedColor` (placeholder, tiêu đề nhóm, mô tả), `menuColor`, `focusColor`, `focusTextColor`, `checkColor`, `border`, `radius` (12), `padding` (8), `itemHeight` (`fontSize * 2`), `itemPadding` (20), `offset` (8, giữa ô và menu). Ô chọn lấy cùng khoảng lề, nên chữ trong ô bắt đầu đúng chỗ chữ của các lựa chọn và mũi tên kết thúc cách mép đúng bằng chỗ chữ bắt đầu, thẳng với cuối dấu của lựa chọn đang chọn.

Một giá trị hay một lựa chọn quá dài so với hộp của nó giữ trên một dòng, cắt bằng dấu ba chấm (`maxLines={1}`): giá trị của ô trước mũi tên, nhãn và mô tả của một lựa chọn trước dấu chọn. Ô và lựa chọn vẫn đọc lên cả nhãn. Một `renderValue` hay `renderItem` của riêng bạn tự đặt kích thước cho chữ của nó.

`Chevron` là mũi tên của ô dưới dạng component (`color`, `size`), cho một `renderValue` của riêng bạn.

## Trạng thái

| Trạng thái | Khi nào |
| --- | --- |
| `$focus` | Ô đang có focus. |
| `$disabled` | Select bị vô hiệu hóa: nó không nhận focus và không mở ra. |

## Focus và phím remote

- **Enter** / OK trên ô mở menu, focus ở lựa chọn đang chọn (hoặc lựa chọn đầu tiên không bị vô hiệu hóa, khi chưa chọn gì), hiện ngay trong danh sách: một menu dài mở ra đã cuộn tới nó, không có hiệu ứng cuộn.
- Một chữ cái gõ từ bàn phím trên ô chọn lựa chọn kế tiếp bắt đầu bằng chữ đó, không mở menu; các chữ gõ liền nhau (trong 0,8 giây) tạo thành một tiền tố, và gõ lặp một chữ sẽ đi lần lượt qua các lựa chọn bắt đầu bằng chữ đó.
- Trong menu, **Up** và **Down** di chuyển giữa các lựa chọn, bỏ qua lựa chọn bị vô hiệu hóa; danh sách cuộn để focus luôn trong tầm nhìn. Ở hai đầu, và với **Left** và **Right**, các phím vẫn ở trong menu.
- **Enter** / OK chọn lựa chọn đang có focus. Các chữ cái nhảy giống như trên ô, hoặc với `search`, gõ vào ô tìm kiếm.
- **Back** / **Escape** đóng menu mà không đổi gì. Focus quay về ô khi menu đóng.

Khi con trỏ đang được dùng với một adapter ẩn dáng focus (`focusVisible` với `@tv-ui/adapter-solidtv`), `focusColor` và `focusTextColor` của lựa chọn có focus (và `focused` trong `renderItem`) cũng không được vẽ. Focus vẫn ở nguyên chỗ, và phím kế tiếp vẽ lại nó (xem [Host components](/base/host#dáng-focus-khi-dùng-con-trỏ)).

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy, click hay chạm vào ô mở menu, và lần nữa thì đóng nó lại, như select của một trang web (cú bấm bên ngoài menu đi kèm không bao giờ mở lại nó); focus quay về ô. Rê chuột lên một lựa chọn sẽ đánh dấu nó, click hay chạm sẽ chọn nó, và một cú bấm ở chỗ khác bên ngoài menu sẽ đóng nó.

Một menu có nhiều lựa chọn hơn `maxVisible` cuộn như danh sách select của một trang web. Với extension `scroll` của adapter, con lăn và trackpad cuộn các lựa chọn theo từng pixel khi con trỏ ở trên chúng (không bao giờ cuộn trang phía sau menu, kể cả khi đã tới hai đầu, và focus vẫn ở nguyên chỗ), và thanh cuộn (`scrollBar`, hoặc của ứng dụng) kéo được chúng; không có thanh cuộn thì con lăn vẫn cuộn chúng. Với `dragScroll`, kéo chuột hay vuốt ngón tay sẽ di chuyển chúng và trôi tiếp, không chọn gì. Phím mũi tên kế tiếp đi tiếp từ lựa chọn có focus và đưa nó trở lại tầm nhìn.

Menu đang mở luôn nằm sát ô của nó: nếu ô di chuyển (stage đổi kích thước hoặc xoay, nội dung xung quanh thay đổi), menu đi theo ngay trong cùng khung hình, và nó đóng khi ô ra khỏi tầm nhìn. Không gì phía sau cuộn khi menu đang mở: con lăn ở bên cạnh menu, cú vuốt quá đầu danh sách, hay focus chuyển tới lựa chọn đang được chọn đều không làm cuộn.

## Trợ năng

Ô đọc `selectLabel`: `"<label>, pop-up button, <value>"`, placeholder khi chưa chọn gì, rồi `"expanded"` khi đang mở và `"dimmed"` khi bị vô hiệu hóa. Mỗi lựa chọn đọc `selectOptionLabel`: tiêu đề nhóm (ở lựa chọn đầu tiên của nhóm), nhãn, mô tả, `"selected"`, `"dimmed"` và vị trí, `"3 of 10"`. Một chữ cái gõ trên ô đang đóng sẽ đọc lên lựa chọn vừa được chọn.

## Adapter

Cần `Overlay` và `bounds` của adapter, vốn là tùy chọn trong [host contract](/base/host): menu được đặt dưới ô theo vị trí của ô trên stage. Thiếu chúng, menu không mở ra, và một cảnh báo được ghi lại. Adapter test có cả hai.

## Theme token

Không có.
