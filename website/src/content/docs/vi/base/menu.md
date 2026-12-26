---
title: Menu
description: Menu bật lên không style và trigger mở nó, dưới dạng nút menu hoặc menu ngữ cảnh.
group: Base
order: 31
---

`Menu` là một danh sách hành động vẽ phía trên ứng dụng, cạnh thứ đã mở nó: các hành động thường, mục checkbox (Phụ đề bật hay tắt), mục radio (một ngôn ngữ âm thanh trong nhiều ngôn ngữ), tiêu đề nhóm, đường phân cách và menu con mở ra bên cạnh. Khi đang mở, nó giữ focus của remote: Lên và Xuống di chuyển giữa các mục và không bao giờ rời menu, OK chọn, Back đóng menu, và focus quay về thứ đã mở nó.

`createMenuTrigger` giữ trạng thái mở và đưa ra các prop để mở menu: cho một **nút menu** (OK, click hoặc chạm sẽ mở) hoặc cho một **menu ngữ cảnh** trên bất kỳ điểm focus nào (click chuột phải, nhấn giữ, hoặc phím Menu). [Menu](/components/menu) trong `@tv-ui/component` là cùng menu đó với giao diện của theme, kèm `MenuButton`.

Vị trí của menu (`placePopup`, lật và dịch menu để nằm trong màn hình), tính năng gõ để nhảy và các câu đọc lên là hàm thuần trong `@tv-ui/core`.

## Import

```tsx
import {
  Menu,
  createMenuTrigger,
  MENU_LONG_PRESS,
  type MenuEntry,
  type MenuLook,
  type MenuProps,
} from "@tv-ui/base";
```

Menu vẽ trong overlay của adapter: thêm `overlay` ở nơi tạo ứng dụng (xem [Adapter](#adapter)). Ứng dụng không import `Menu` hay overlay thì không phải mang theo chúng.

## Cách dùng

Một nút mở menu: trải `menu.button` lên nút và `menu.menu` lên menu. `onSelect` của một mục chạy sau khi menu đã đóng.

<tv-preview name="base/menu/usage"></tv-preview>

```tsx
const menu = createMenuTrigger();

<>
  <Button label="Options" width={220} height={64} {...menu.button}>
    <Text fontSize={30}>Options</Text>
  </Button>
  <Menu
    {...menu.menu}
    label="Options"
    items={[
      { label: "Play from the start", onSelect: playFromStart },
      { label: "Add to my list", onSelect: addToList },
      { type: "separator" },
      { label: "Not interested", onSelect: hide },
    ]}
  />
</>;
```

Menu nằm dưới nút, thẳng mép trái với nút (`placement="bottom-start"`), và lật lên trên hoặc sang phía kia khi không đủ chỗ. Focus bắt đầu ở mục bật đầu tiên, hoặc ở mục radio đang được chọn.

### Mục checkbox và radio

Mục checkbox đổi trạng thái khi bấm OK và giữ menu mở, để đổi nhiều mục liên tiếp; mục radio chọn rồi đóng menu. Các mục là của bạn: dựng chúng từ state của bạn, menu sẽ theo.

<tv-preview name="base/menu/checkable"></tv-preview>

```tsx
const [subtitles, setSubtitles] = createSignal(true);
const [quality, setQuality] = createSignal("Auto");

<Menu
  {...menu.menu}
  items={[
    {
      type: "checkbox",
      label: "Subtitles",
      checked: subtitles(),
      onCheckedChange: setSubtitles,
    },
    { type: "separator" },
    { type: "label", label: "Quality" },
    ...["Auto", "1080p", "720p"].map((q) => ({
      type: "radio" as const,
      label: q,
      checked: quality() === q,
      onSelect: () => setQuality(q),
    })),
  ]}
/>;
```

Đặt `keepOpen` trên một mục để đổi một trong hai quy tắc trên.

### Menu con, gợi ý và mô tả

Menu con mở ra cạnh mục của nó với Phải, OK hoặc click, và đóng với Trái hoặc Back. `hint` nằm ở cuối mục (giá trị hiện tại, một phím tắt); `description` là dòng thứ hai.

<tv-preview name="base/menu/submenu"></tv-preview>

```tsx
<Menu
  {...menu.menu}
  items={[
    {
      type: "submenu",
      label: "Audio",
      hint: "English",
      items: [
        { type: "radio", label: "English", checked: true },
        { type: "radio", label: "Spanish", checked: false },
      ],
    },
    {
      label: "Report a problem",
      description: "Sends the last minute of logs",
    },
  ]}
/>;
```

### Menu ngữ cảnh

`menu.context(onPress)` đặt lên bất cứ thứ gì có menu riêng, như một poster. Click chuột phải mở menu tại con trỏ, giữ ngón tay trong `MENU_LONG_PRESS` (500 ms) mở menu tại ngón tay, và phím Menu của bàn phím hoặc Shift+F10 mở menu cạnh poster. Một cú chạm hay click không thuộc các trường hợp đó vẫn gọi `onPress`.

<tv-preview name="base/menu/contextMenu"></tv-preview>

```tsx
function Poster(props: { title: string }) {
  const menu = createMenuTrigger();
  return (
    <>
      <Focusable
        label={props.title}
        width={240}
        height={340}
        {...menu.context(() => play(props.title))}
      >
        <Text fontSize={30}>{props.title}</Text>
      </Focusable>
      <Menu
        {...menu.menu}
        label={props.title}
        items={[
          { label: "Play", onSelect: () => play(props.title) },
          { label: "Add to my list", onSelect: () => add(props.title) },
          { label: "Remove from row", destructive: true },
        ]}
      />
    </>
  );
}
```

Remote không có nút chuột phải: hãy cho màn hình của poster một cách khác để tới cùng các hành động (một nút ở màn hình chi tiết, hoặc `keys` như một phím màu: `createMenuTrigger({ keys: ["ColorF0Red"] })`).

### Menu của riêng bạn

Không dùng trigger, `Menu` cần `open` và `onClose`, và một `anchor` (một node, lấy từ `ref`) hoặc một điểm (`x`, `y`) trên stage:

```tsx
const [open, setOpen] = createSignal(false);
let button!: HostNode;

<Menu
  open={open()}
  onClose={() => setOpen(false)}
  anchor={button}
  placement="right-start"
  items={items}
/>;
```

## Props

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `items` | `MenuEntry[]` | bắt buộc | Các mục, xem bên dưới. |
| `open` | `boolean` | bắt buộc | Hiển thị khi là true. |
| `onClose` | `(reason: "select" \| "key" \| "outside") => void` | bắt buộc | Yêu cầu đóng: một mục được chọn, Back hoặc Escape, hoặc nhấn ra ngoài. |
| `anchor` | `HostNode` | | Thứ đã mở menu: menu nằm cạnh nó, và focus quay về nó. |
| `x`, `y` | `number` | | Hoặc một điểm trên stage để mở menu tại đó. |
| `placement` | `PopupPlacement` | `"bottom-start"` | Một cạnh (`top`, `bottom`, `left`, `right`) và một cách căn (`start`, `center`, `end`). Menu lật để nằm trong stage. |
| `offset` | `number` | `8` | Khoảng cách giữa anchor và menu. |
| `width` | `number` | | Chiều rộng tối thiểu; menu nở ra cho vừa các mục. |
| `maxHeight` | `number` | chiều cao stage | Vượt quá thì menu cuộn để giữ mục đang focus trong khung nhìn. |
| `wrap` | `boolean` | `false` | Qua mục cuối, Xuống về mục đầu. |
| `label` | `string` | | Tên menu, đọc lên khi mở. |
| `restoreFocus` | `boolean` | `true` | Focus quay về `anchor` khi menu đóng bằng phím hoặc bằng lựa chọn; không danh sách nào cuộn vì việc đó. |
| `control` | `(menu: MenuControl) => void` | | Trao menu đang mở cho bạn: `bounds()`, vị trí của nó trên stage, và `close()`, đóng nó như một cú nhấn ra ngoài và trả focus về. |
| `look` | `MenuLook` | | Màu, font, kích thước và dấu, xem bên dưới. |
| `item` | `(item, state: Accessor<MenuItemState>) => Element` | icon hoặc dấu, nhãn, mô tả, gợi ý | Tự vẽ nội dung một mục. |
| `words` | `MenuWords` | tiếng Anh | Các từ dùng khi đọc các mục. |

Các mục (`MenuEntry`):

| Loại | Trường |
| --- | --- |
| hành động (bỏ `type` hoặc `"item"`) | `label`, `onSelect`, `keepOpen`, và các trường chung. |
| `"checkbox"` | `checked`, `onCheckedChange(checked)`, `keepOpen` (mặc định `true`). |
| `"radio"` | `checked`, `onSelect`, `keepOpen` (mặc định `false`). |
| `"submenu"` | `items`: các mục của menu nó mở. |
| `"separator"` | Đường kẻ giữa các nhóm; không phải điểm focus. |
| `"label"` | `label`: tiêu đề của một nhóm; không phải điểm focus. |

Mọi mục còn nhận `icon` (trước nhãn, bằng màu chữ của mục: một icon vector của `@tv-ui/base/icons`, một glyph của font hoặc một hàm `(color) => Element`; các nhãn của menu bắt đầu sau cột icon), `hint`, `description`, `disabled`, `destructive` (vẽ bằng `destructiveColor`) và `id`.

`MenuLook`: `fontFamily`, `fontSize` (26), `textColor`, `mutedTextColor`, `destructiveColor`, `color` (màu nền), `focusColor` và `focusTextColor` (mục đang focus), `hoverColor` và `destructiveHoverColor` (mục dưới con trỏ: mặc định là dáng hover của theme, không có gì khi không có theme), `disabledAlpha` (độ mờ của mục bị vô hiệu hoá, 1; menu có sẵn dáng dùng 0.4), `border`, `radius` (12), `padding` (8), `itemHeight` (`fontSize * 2`), `itemPadding` (20), `separatorColor`, và các dấu `checkMark`, `radioMark`, `submenuMark` (`"✓"`, `"●"`, `"›"`): một glyph của font, hoặc một hàm `(color) => Element` để vẽ dấu.

### `createMenuTrigger(options?)`

| Trả về | Mô tả |
| --- | --- |
| `open()` | Menu có đang mở không. |
| `show(at?)` | Mở menu: cạnh trigger, hoặc tại `{ x, y }` trên stage. |
| `close()` | Đóng menu. |
| `button` | Prop cho nút menu: OK, click hoặc chạm sẽ mở menu. |
| `context(onPress?)` | Prop cho menu ngữ cảnh: chuột phải, nhấn giữ, phím Menu. |
| `menu` | `open`, `onClose`, `anchor`, `x` và `y` của menu. |

`options.keys`: các phím mở menu từ trigger. Mặc định `["ContextMenu"]`; Shift+F10 luôn mở.

## Trạng thái

`MenuItemState` của một mục (cho `item`): `focused`, `disabled`, `checked` (mục đang được chọn, hoặc menu con đang mở) và `level` (0 cho menu, 1 cho menu con của nó). Mục đang focus được vẽ bằng `focusColor`; mục bị vô hiệu hoá bị bỏ qua và vẽ theo `disabledAlpha`.

## Focus và phím remote

| Phím | Tác dụng |
| --- | --- |
| **Lên** / **Xuống** | Tới mục bật trước hoặc sau; ở hai đầu focus đứng yên (với `wrap` thì vòng lại). |
| **Home** / **End** | Mục bật đầu tiên hoặc cuối cùng. |
| **OK** / **Enter** | Chọn mục: chạy nó và đóng menu (checkbox đổi trạng thái và menu vẫn mở), hoặc mở menu con. |
| **Phải** | Mở menu con và đi vào đó. |
| **Trái** | Đóng menu con, quay về mục của nó. |
| **Back** / **Escape** | Đóng một tầng: menu con, rồi tới menu. Focus quay về trigger. |
| Một chữ cái | Tới mục kế tiếp bắt đầu bằng những gì vừa gõ trong 700 ms. |
| **Tab** | Được giữ trong menu. |

Trên trigger: **OK** mở menu của nút menu; **Menu** (`ContextMenu`) hoặc **Shift+F10** mở menu ngữ cảnh.

Khi con trỏ đang được dùng với một adapter ẩn dáng focus (`focusVisible` với `@tv-ui/adapter-solidtv`), `focusColor` và `focusTextColor` của mục có focus (và trạng thái `focused` của một mục tự vẽ) cũng không được vẽ. Focus vẫn ở nguyên chỗ, và phím kế tiếp vẽ lại nó (xem [Host components](/base/host#dáng-focus-khi-dùng-con-trỏ)).

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy:

- **Hover** gán `$hover` cho một mục; focus vẫn ở chỗ cũ. Click chuyển focus tới mục và chọn nó.
- **Click** chọn một mục, giống như OK.
- **Click ra ngoài** đóng menu (`onClose("outside")`); focus ở lại nơi con trỏ đặt nó.
- **Cuộn chuột** trên menu di chuyển giữa các mục. Không gì phía sau một menu đang mở cuộn: con lăn ở bên cạnh nó, kéo hay vuốt đều không.
- Menu mở cạnh một `anchor` luôn ở đó: nó đi theo anchor ngay trong cùng khung hình, và đóng (`onClose("outside")`) khi anchor ra khỏi tầm nhìn.
- **Click chuột phải** trên trigger của menu ngữ cảnh mở menu tại con trỏ (cần module `rightClick`). Cho một menu dùng chung cả ứng dụng, xem [Context Menu](/base/context-menu).
- Trong menu mở khi adapter đang ẩn dáng focus (`focusVisible`), phím **Lên** hoặc **Xuống** đầu tiên chỉ làm hiện focus, ở mục đang giữ nó; phím tiếp theo mới di chuyển.

## Cảm ứng

- **Chạm** vào nút menu để mở menu; **chạm** vào một mục để chọn; **chạm ra ngoài** để đóng.
- **Nhấn giữ** (500 ms, không di chuyển quá 12 px) trên trigger của menu ngữ cảnh mở menu tại ngón tay. Một cú chạm ngắn hơn gọi `onPress` của trigger.

## Trợ năng

Khi mở, `label` của menu được đọc lên: `"Options, menu"`. Các mục đọc nhãn và loại: `"Open"`, `"Subtitles, checkbox, checked"`, `"English, option, selected"`, `"Audio, submenu, English"`, rồi tới mô tả. Truyền `words` (`checkbox`, `radio`, `checked`, `notChecked`, `selected`, `submenu`) cho ngôn ngữ khác.

## Adapter

Menu cần hai phần tuỳ chọn của adapter: `Overlay` (một lớp phía trên ứng dụng) và `bounds(node)` (vị trí của anchor), và nó đọc kích thước stage từ `viewport()`. Click chuột phải trên trigger cần `onContextMenu` của `Focusable`. Không có `Overlay` thì không vẽ gì. `@tv-ui/adapter-solidtv` cung cấp chúng dưới dạng module tuỳ chọn:

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";
import { rightClick } from "@tv-ui/adapter-solidtv/right-click";

const { render } = createRendererWith([overlay, rightClick]);
```

`@tv-ui/adapter-test` có đủ tất cả, với stage 1920×1080.

## Theme token

Không có: giao diện đến từ `look`.
