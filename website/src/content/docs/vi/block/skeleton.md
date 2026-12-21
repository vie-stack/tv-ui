---
title: Khung chờ của trang
description: Các ô giữ chỗ đúng vị trí của rail, lưới, hero, trang phim và tìm kiếm, để không gì dịch chuyển khi nội dung về.
group: Block
order: 55
---

Một màn hình đang chờ dữ liệu có thể cho thấy mọi thứ sẽ nằm ở đâu: đúng các thẻ, phím và nút ấy ở đúng chỗ ấy, kèm những tiêu đề app đã biết. Mỗi khung chờ nhận các prop bố cục của block nó thay và đọc cùng một mã bố cục, nên nội dung về nằm khít lên nó.

## Import

```tsx
import {
  GridSkeleton,
  HeroSkeleton,
  RailSkeleton,
} from "@tv-ui/block/skeleton";
```

Khung chờ là tùy chọn: không block nào import chúng, và app không dùng thì không mang theo chút mã nào.

## Cách dùng

<tv-preview name="block/skeleton/rail"></tv-preview>

Hiện khung chờ trong lúc dữ liệu đang về, với chính các prop của rail:

```tsx
const rail = { x: 64, width: 1856, title: "Popular" };

<Show when={movies()} fallback={<RailSkeleton {...rail} />}>
  <ContentRail {...rail} items={movies()} />
</Show>;
```

Chúng là các ô đứng yên màu [`skeletonColor(theme)`](/components/skeleton), màu của thẻ khi ảnh đang tải: không hẹn giờ, không khung hình nào, nên TV không tốn gì trong lúc chờ. Muốn khung chờ nhấp nháy, dùng [`LoadingState`](/blocks/states) hoặc [Skeleton](/components/skeleton).

## Hero

<tv-preview name="block/skeleton/hero"></tv-preview>

```tsx
<HeroSkeleton height={600} lines={3} actions={[168, 140]} />;
```

Chữ của hero tựa trên hàng nút, nên nút, dòng thông tin và mô tả giữ nguyên chỗ dù tiêu đề dài hay ngắn.

## Các khung chờ

| Component | Thay cho | Prop |
| --- | --- | --- |
| `RailSkeleton` | [`ContentRail`](/blocks/rail) | `x`, `y`, `width`, `title`, `variant`, `cardWidth`, `showText`; `count` (mặc định đủ số thẻ nhìn thấy). |
| `GridSkeleton` | [`CardGrid`](/blocks/grid) | `x`, `y`, `width`, `title`, `variant`, `columns`, `cardWidth`, `showText`, `rowGap`; `rows` (mặc định 2). |
| `HeroSkeleton` | [`HeroBanner`](/blocks/hero) | `width`, `height`, `contentWidth`; `lines`: số dòng mô tả (mặc định 3), `actions`: bề rộng các nút. |
| `TitleDetailSkeleton` | [`TitleDetail`](/blocks/title-detail) | `width`, `height`, `top`, `poster`, `backdrop` (chỗ của nó ngang đầu một trang hẹp); những gì app đã biết: `title`, `logo` (trang vẽ một `logo`: chỗ của tiêu đề là khung của nó, `detailLogoSize`, tiêu đề tựa vào cạnh dưới), `meta`, `tags`, `description`, `renderPoster(width, height)`; `credits`: số dòng (0 là không có), `actions`: bề rộng nút; con: một `RailSkeleton`. Skeleton của một trang hẹp có các chỗ của bố cục hẹp. |
| `SearchSkeleton` | [`SearchPanel`](/blocks/search) | `width`, `height`, `placeholder`, `resultsTitle`, `variant`, `columns`, `cardWidth`, `showText`, `rows`; `layouts`: các bố cục đưa cho `searchKeyboard`; `filters`: nhãn các chip `SearchFilters` của nó. |
| `SearchResultsSkeleton` | phần kết quả của màn hình tìm kiếm | Như trên, đặt vào `empty` trong lúc đang tìm. |
| `ActionsSkeleton` | một hàng nút | `x`, `y`, `widths`: cho `actions` của hero hoặc trang phim. |
| `TextSkeleton` | các dòng chữ | `x`, `y`, `width`, `size`, `lines`. |
| `CardPlace` | một thẻ, và nhận tiêu điểm | `x`, `y`, `width`, `height` (`cardSize`), `label`, `onFocus`. |

`railHeight(theme, props)` và `gridHeight(theme, props)` cho chiều cao mà rail hoặc lưới sẽ có: một `Box` trống cao đúng vậy giữ chỗ cho hàng ngoài tầm nhìn, nên trang dài có đủ chiều dài trước khi các hàng được dựng.

## Tiêu điểm và phím remote

Khung chờ không nhận tiêu điểm. Giữ tiêu điểm ở menu của màn hình trong lúc nó hiện, rồi đặt `autofocus` cho nội dung khi nội dung về.

Trên một trang dài có các hàng được dựng lần lượt, giữ phím Xuống có thể tới một hàng trước khi có thẻ. Đặt một `CardPlace` lên thẻ đầu của khung chờ: tiêu điểm tới đó, có viền như thẻ thật, và remote đi tiếp được. Bấm OK trên đó không làm gì. Khi hàng về, đưa tiêu điểm cho hàng bằng [`useFocus`](/base/host).

```tsx
<RailSkeleton title="Popular" />
<CardPlace
  y={56}
  {...cardSize("poster")}
  label="Popular"
  onFocus={loadNextRows}
/>
```

## Chuột và con trỏ

Khung chờ không phản ứng với con trỏ.

## Trợ năng

Khung chờ không đọc gì. Đọc thông báo chờ bằng [`useAnnounce`](/base/host), hoặc dùng `LoadingState`, vốn tự đọc.

## Token của theme

`colors.secondary` (qua `skeletonColor`), `surface`, `border`, `background`, `foreground`, `mutedForeground`; `typography`, `spacing` và `radius` như của các block được thay.
