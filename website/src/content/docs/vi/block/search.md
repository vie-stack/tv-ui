---
title: SearchPanel
description: "Một màn hình tìm kiếm: ô truy vấn, bàn phím ảo và lưới kết quả."
group: Block
order: 51
---

`SearchPanel` là cả một màn hình tìm kiếm: truy vấn trong một ô phía trên [OnScreenKeyboard](/blocks/keyboard), và kết quả trong một [CardGrid](/blocks/grid) bên cạnh. App giữ truy vấn và kết quả, nên có thể tìm tại chỗ hoặc gọi một dịch vụ, và debounce tùy ý.

## Import

```tsx
import { SearchPanel } from "@tv-ui/block/search";
```

## Cách dùng

<tv-preview name="block/search/usage"></tv-preview>

```tsx
const [query, setQuery] = createSignal("");
const results = createMemo(() =>
  catalog.filter((t) => t.title.toLowerCase().includes(query())),
);

<SearchPanel
  query={query()}
  onQueryChange={setQuery}
  results={results()}
  onSelect={(item) => navigate(`/title/${item.id}`)}
/>;
```

Khi chưa có truy vấn, hãy đưa vào `results` thứ gì đó hữu ích (các phim phổ biến): tiêu đề khi đó là "Popular".

## Bố cục bàn phím

Mặc định bàn phím là a đến z và 0 đến 9, sáu phím một hàng, cùng Space, Delete và Clear. Để gõ bằng các bố cục của [Keyboard](/components/keyboard), đưa vào `keyboard` một `searchKeyboard(layouts)` từ `@tv-ui/block/search/keyboard`: bố cục đầu tiên hiện ra, và các phím bố cục của nó (`?123`, `ABC`) chuyển qua lại giữa chúng. App tiếng Việt truyền `vietnameseLayout`: gõ một từ rồi gõ dấu của nó (`v`, `i`, `ê`, `t`, rồi phím nặng cho ra `việt`).

```tsx
import { symbolsLayout, symbolsMoreLayout } from "@tv-ui/component";
import { vietnameseLayout } from "@tv-ui/component/keyboard/layouts";
import { SearchPanel } from "@tv-ui/block/search";
import { searchKeyboard } from "@tv-ui/block/search/keyboard";

<SearchPanel
  query={query()}
  onQueryChange={setQuery}
  results={results()}
  keyboard={searchKeyboard([
    vietnameseLayout,
    symbolsLayout,
    symbolsMoreLayout,
  ])}
/>;
```

Cả hai đều là tùy chọn: app giữ bàn phím mặc định không mang theo Keyboard lẫn bố cục nào. Bàn phím rộng bằng hàng dài nhất của các bố cục, phím có cùng cỡ với bàn phím mặc định, và kết quả lấy phần bề rộng còn lại. Back gọi `onBack` và bàn phím thật vẫn gõ được, như ở bàn phím mặc định.

### Bàn phím TV gọn

`searchKeyboard(compactLayouts)` (hoặc `compactVietnameseLayouts`) là bàn phím TV gọn: một cột phím vuông sáu phím một hàng, Space, Delete, Clear và các phím chuyển trang ở trên, rồi a tới z và các chữ số, hẹp bằng bàn phím mặc định, nên một hàng vẫn vừa 5 kết quả trên stage 1920. Tạo các bố cục bằng `withKeyIcons` để có icon của Space, Delete và Clear (xem [Keyboard](/components/keyboard#bàn-phím-tv-gọn)). Với `searchKeyboard`, **Left** từ cột đầu của kết quả (hoặc chip đầu) về phím ở cùng độ cao, phím cuối của hàng đó, khi adapter có `bounds` (extension `overlay`); không có thì về phím bàn phím đang giữ.

```tsx
import { compactLayouts } from "@tv-ui/component/keyboard/layouts";
import { withKeyIcons } from "@tv-ui/component/keyboard/icons";

<SearchPanel
  query={query()}
  onQueryChange={setQuery}
  results={results()}
  keyboard={searchKeyboard(compactLayouts.map(withKeyIcons))}
/>;
```

## Chip lọc

Để lọc kết quả (Tất cả, Phim lẻ, Phim bộ), truyền cho `filters` một `<SearchFilters>` từ `@tv-ui/block/search/filters`: một hàng chip dưới tiêu đề, là thanh [Tabs](/components/tabs) có style với `variant="chip"` và `size="sm"`. Nó nhận các prop của Tabs trừ `variant` và `size`; app giữ giá trị và hỏi lại kết quả trong `onValueChange`.

<tv-preview name="block/search/filters"></tv-preview>

```tsx
import { SearchPanel } from "@tv-ui/block/search";
import { SearchFilters } from "@tv-ui/block/search/filters";

const [kind, setKind] = createSignal("all");

<SearchPanel
  query={query()}
  onQueryChange={setQuery}
  results={results()}
  filters={
    <SearchFilters
      items={[
        { value: "all", label: "Tất cả" },
        { value: "movie", label: "Phim lẻ" },
        { value: "tv", label: "Phim bộ" },
      ]}
      value={kind()}
      onValueChange={setKind}
      activation="automatic"
      activationDelay={300}
    />
  }
/>;
```

Mỗi chip tô `colors.secondary`, chip đang chọn tô `colors.primary`; chip có focus lấy màu tô focus của theme, không phóng to. Đây là tùy chọn: panel không có chip không mang theo Tabs. Truyền cùng các nhãn cho skeleton của panel (`filters={["Tất cả", "Phim lẻ", "Phim bộ"]}` trên `SearchSkeleton` và `SearchResultsSkeleton`), nó vẽ các chip đúng chỗ chúng sẽ hiện.

## Xuống sát mép dưới màn hình

Panel chạm mép dưới của stage (`height` bằng chiều cao stage trừ chỗ nó bắt đầu) cho kết quả cuộn xuống sát mép. Truyền khoảng lề của màn hình vào `endPadding`: khi cuộn tới cuối, hàng cuối dừng cách mép đúng chừng đó, như hàng cuối của một trang.

## Props

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `query` | `string` | bắt buộc | Chữ đã gõ tới giờ. |
| `onQueryChange` | `(query: string) => void` | bắt buộc | Bàn phím đã đổi truy vấn. |
| `results` | `readonly T[]` (`T extends CardItem`) | bắt buộc | |
| `onSelect` | `(item: T, index: number) => void` | | Enter trên một kết quả. |
| `placeholder` | `string` | `"Search titles"` | Hiện khi truy vấn còn trống. |
| `resultsTitle` | `string` | `Results for "…"` hoặc `"Popular"` | Tiêu đề phía trên kết quả. |
| `empty` | `Element` | một dòng "No results" | Hiện khi không có kết quả. |
| `keyboard` | `SearchKeyboard` | a đến z, 0 đến 9 | Một bàn phím khác: `searchKeyboard(layouts)` từ `@tv-ui/block/search/keyboard`, gõ bằng các bố cục của [Keyboard](/components/keyboard). Chỉ đọc một lần. |
| `onBack` | `() => void` | | Back hoặc Escape trên bàn phím. |
| `variant` | `"poster" \| "landscape"` | `"poster"` | Hình dạng thẻ kết quả. |
| `columns` | `number` | vừa bao nhiêu, tối đa `5` | Số kết quả mỗi hàng. Mặc định là số thẻ vừa bề rộng kết quả với `cardWidth`, tối đa 5: năm poster bên cạnh bàn phím mặc định trên stage 1920, ít hơn trên stage hẹp của điện thoại, không thẻ nào bị mép cắt. |
| `cardWidth` | `number` | `200` hoặc `320` | |
| `showText` | `boolean` | `true` | Tên phim dưới thẻ kết quả. |
| `titleMarquee` | `TitleMarquee` | không có | Cho tên phim dài hơn thẻ chạy ngang khi thẻ được focus hoặc hover: `titleMarquee()` từ `@tv-ui/block/card/marquee`, xem [Card](/blocks/card#title-marquee). |
| `autofocus` | `boolean` | `true` | Bàn phím nhận focus khi gắn vào. |
| `width` | `number` | bề rộng stage trừ lề hai bên | `useViewport()` trừ lề hai bên của màn hình (`sideInset`) ở mỗi bên: 1792 trên TV. |
| `height` | `number` | `952` | |
| `endPadding` | `number` | `0` | Khoảng chừa dưới hàng kết quả cuối khi cuộn tới cuối, cộng thêm chỗ cho vòng focus: khoảng lề của màn hình khi panel chạm mép dưới của stage. |
| `filters` | `Element` | không có | Các chip lọc kết quả dưới tiêu đề: `<SearchFilters>` từ `@tv-ui/block/search/filters`. Chỉ đọc một lần. |
| `scrollBar` | `ScrollBarFeature` | thanh mặc định của app | Một thanh cuộn dọc mép phải của kết quả, cho con trỏ và ngón tay: `scrollBar()` từ [`@tv-ui/component/scroll-bar`](/components/scroll-bar). Không có nó thì dùng thanh mặc định của [`ScrollBarProvider`](/components/scroll-bar) gần nhất; không có cả hai thì không có thanh. |

## Trạng thái

- **Truy vấn trống**: placeholder màu `colors.mutedForeground`.
- **Đang gõ**: truy vấn kèm caret.
- **Không có kết quả**: `empty`, hoặc "No results for "…"".

## Focus và phím remote

- Bàn phím nhận focus đầu tiên ([phím](/blocks/keyboard#focus-and-remote-keys)).
- **Right** từ cột cuối của bàn phím sang kết quả (sang các chip trước, khi có `filters`); **Left** từ cột đầu của kết quả, hoặc từ chip đầu, quay lại (với `searchKeyboard`, về phím ở cùng độ cao).
- Khi có `filters`: **Left** và **Right** chuyển giữa các chip, **OK** chọn một chip (với `activation="automatic"`, focus tự chọn sau `activationDelay`); **Down** xuống kết quả và **Up** từ hàng kết quả đầu quay lên các chip.
- Trong kết quả, [phím của lưới](/blocks/grid#focus-and-remote-keys) áp dụng; **Enter** gọi `onSelect`.

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) chạy, các phím, chip và thẻ kết quả nhận con trỏ: hover đánh dấu một phím, chip hay thẻ (màu tô của chip sáng lên một chút), một cú click cho nó focus rồi gõ, chọn chip hoặc gọi `onSelect`. Có thanh cuộn (của riêng nó hoặc mặc định của app) thì kết quả cuộn bằng bánh xe, thanh cuộn, kéo và vuốt mà không dời focus. Kết quả lấp đầy bề rộng của chúng: khoảng sau cột cuối bằng khoảng lưới chừa trước cột đầu. Một cú click hay chạm vào tiêu đề hoặc dòng phụ của thẻ mở thẻ như chạm vào ảnh, và chuột đặt lên thẻ đổi tiêu đề sang màu liên kết của theme (`linkHoverColor`; xem [Card](/blocks/card#the-title-opens-the-card)); một cú kéo hay vuốt bắt đầu trên đó không mở gì.

## Trợ năng

Phím và kết quả tự đọc tên. Đọc số kết quả sau một lần tìm bằng [`useAnnounce`](/base/host) khi có ích.

## Theme tokens

`colors.surface` và `border` (ô truy vấn), `foreground`, `mutedForeground`; khi có `filters`, `secondary` và `secondaryForeground` (chip), `primary` và `primaryForeground` (chip đang chọn), `focus` và `focusForeground`, `radius.full`, `typography.sm`; `typography.lg` (truy vấn), `md`; `spacing.sm`, `md`, `xl`; `radius.md`; cùng các token của [bàn phím](/blocks/keyboard#theme-tokens) và [lưới](/blocks/grid#theme-tokens).
