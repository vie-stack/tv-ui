---
title: RankRail
description: Bảng top 10, mỗi poster đứng cạnh số thứ hạng lớn của nó.
group: Block
order: 41.5
---

`RankRail` là một [ContentRail](/blocks/rail) cho bảng xếp hạng: "Top 10 tuần này". Mỗi poster đứng cạnh một con số lớn, là vị trí của nó trong `items`, và che mép phải của con số. Con số là chữ số nét đậm, nhạt dần về phía cạnh dưới của poster, nơi nó đứng. Số 1 bắt đầu ngay ở mép trái của hàng, thẳng với tiêu đề, và số 10 có đủ chỗ nó cần.

## Import

```tsx
import { RankRail } from "@tv-ui/block/rank-rail";
```

Nó là một module riêng: app không có bảng xếp hạng thì không mang theo chút mã nào.

## Cách dùng

<tv-preview name="block/rank-rail/usage"></tv-preview>

```tsx
<RankRail
  autofocus
  title="Top 10 this week"
  items={trending.slice(0, 10)}
  onSelect={(item) => navigate(`/title/${item.id}`)}
/>;
```

Mục đầu tiên là số 1. Mọi thẻ được tạo ngay một lượt, nên hãy đưa một danh sách ngắn: mười tựa, không phải một trang cứ dài thêm.

## Focus cố định

<tv-preview name="block/rank-rail/focusMaskRail"></tv-preview>

Nó nhận `fixedFocus`, `scrollPastEnd` và `focusMask` của một rail. Viền của mask ôm poster, không bao giờ ôm con số. Viền đứng yên từ 2 đến 9, vì các số này có chỗ rộng bằng nhau; nó trượt khi rời số 1, vốn hẹp hơn, và khi tới số 10, vốn rộng hơn.

```tsx
import { focusMask } from "@tv-ui/component/list/focus-mask";

<RankRail
  title="Top 10 this week"
  items={top}
  fixedFocus
  scrollPastEnd
  focusMask={focusMask()}
/>;
```

## Số có viền

<tv-preview name="block/rank-rail/outline"></tv-preview>

`numberOutline` vẽ một đường viền quanh các chữ số, nằm bên trong mép của chúng: con số giữ nguyên cỡ và chỗ, vòng focus vẫn ôm poster. Chữ số màu dịu với viền màu chữ thì đọc rõ trên mọi nền, sáng hay tối.

```tsx
const theme = useTheme();

<RankRail
  title="Top 10 this week"
  items={top}
  numberColor={theme.colors.muted}
  numberOutline={theme.colors.foreground}
/>;
```

## Khi đang tải

<tv-preview name="block/rank-rail/skeleton"></tv-preview>

`RankRailSkeleton` vẽ tiêu đề, các con số (đã biết trước) và chỗ của các poster, đúng nơi rail vẽ chúng, nên không gì dịch chuyển khi poster về.

```tsx
const rail = { x: 64, width: 1856, title: "Top 10 this week" };

<Show when={movies()} fallback={<RankRailSkeleton {...rail} />}>
  <RankRail {...rail} items={movies().slice(0, 10)} />
</Show>;
```

## Props

Mọi prop của [ContentRail](/blocks/rail#props) trừ `variant` (luôn là `poster`), `showText`, `titleMarquee`, `renderItem` và `height`, cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `numberColor` | `Color` | `colors.mutedForeground` | Màu của các con số ở phía trên; xuống đến chân số còn 30%. |
| `numberOutline` | `Color` | không có | Đường viền quanh các chữ số, vẽ bên trong mép của chúng; xuống đến chân số còn 60%. |
| `numberOutlineWidth` | `number` | 1,4% chiều cao con số | Độ dày đường viền, tính bằng pixel của stage: 3 với poster rộng 240. |

Các con số theo `cardWidth`: chữ số cao bằng 0,64 chiều cao poster.

Chúng được vẽ bằng hình vector, nên cần extension `image` của adapter. Không có nó, con số là chữ thường bằng phông của theme, ở cùng chỗ, không có viền.

`RankRailSkeleton` nhận `x`, `y`, `width`, `title`, `cardWidth`, `numberColor`, `numberOutline`, `numberOutlineWidth`, `from` (thứ hạng đầu tiên nó vẽ, ở đúng chỗ của thứ hạng ấy, cho một rail đã tạo xong các thẻ đầu; mặc định 1) và `count` (thứ hạng cuối; mặc định 10).

`rankRailHeight(theme, { title, cardWidth })` là chiều cao của rail, còn `useRankLayout(() => cardWidth)` cho biết chỗ của các con số và poster, để bạn tự vẽ khung chờ.

## Focus và phím điều khiển

Như [ContentRail](/blocks/rail#focus-and-remote-keys): Trái và Phải đi giữa các thẻ, Enter gọi `onSelect`. Con số và poster của nó là một điểm dừng. Viền focus chỉ ôm poster, và không gì phóng to.

## Chuột và con trỏ

Như một [ContentRail](/blocks/rail#mouse-and-pointer). Bấm hoặc chạm vào con số mở tựa phim như khi bấm vào poster; hiệu ứng hover và hiệu ứng nhấn của ngón tay hiện trên poster.

## Trợ năng

Mỗi thẻ đọc thứ hạng, rồi đọc như một [Card](/blocks/card#accessibility): "3, Northern Line, 2020".

## Token của theme

Các token của [ContentRail](/blocks/rail#theme-tokens) và [Card](/blocks/card#theme-tokens); các con số dùng `colors.mutedForeground`. Chữ số là của Geist, dù theme dùng phông nào.
