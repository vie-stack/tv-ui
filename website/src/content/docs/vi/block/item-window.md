---
title: Item Window
description: Chỉ tạo những hàng ở gần khung nhìn trong một danh sách dài mà app tự vẽ các hàng.
group: Block
order: 42.5
---

`useItemWindow` cho danh sách gồm các hàng do app tự vẽ điều mà [ContentRail](/blocks/rail#long-rails) và [CardGrid](/blocks/grid) làm với thẻ của chúng: chỉ tạo những hàng ở gần khung nhìn và gần tiêu điểm. Dùng nó cho danh sách dài không gồm các thẻ thường, như các tập của một mùa phim có chữ nằm cạnh ảnh, các bài đánh giá hay các chương.

## Import

```tsx
import { useItemWindow } from "@tv-ui/block/item-window";
```

Nó là một module riêng và không có trong gốc của gói: app không import nó thì không mang theo chút mã nào.

## Cách dùng

<tv-preview name="block/item-window/usage"></tv-preview>

```tsx
function Chapters(props: { chapters: Chapter[] }) {
  const row = useItemWindow<Chapter>({
    count: () => props.chapters.length,
    width: () => 900,
    height: () => 88,
    render: (chapter, index, focus) => (
      <Focusable
        width={900}
        height={88}
        label={chapter().title}
        onPress={() => play(index())}
        {...focus}
      >
        <Text>{chapter().title}</Text>
      </Focusable>
    ),
  });
  return (
    <List orientation="vertical" autofocus>
      <For each={props.chapters} keyed={(chapter) => chapter.id}>
        {row}
      </For>
    </List>
  );
}
```

Gọi nó một lần, ở nơi tạo danh sách. Nó trả về hàm vẽ một mục vào đúng chỗ, dùng cho `For` có khóa là id.

- Đưa `focus` cho phần tử nhận tiêu điểm của mục. Mục có `onFocusChange` riêng thì gọi `focus.onFocusChange` từ đó.
- Đọc `item()` và `index()` ở nơi chúng được vẽ, đừng đọc một lần lúc khởi tạo: hàng rời khung nhìn sẽ nhận mục của hàng sắp vào.
- Mọi mục có cùng kích thước.

### Trong một rail

`ContentRail` có `renderItem` sẽ tạo mọi mục, vì nó không biết chiều rộng của chúng. Hãy vẽ chúng qua cửa sổ này:

```tsx
const card = useItemWindow<Review>({
  orientation: "horizontal",
  count: () => reviews().length,
  width: () => 600,
  height: () => 300,
  render: (review, _index, focus) => (
    <ReviewCard review={review()} {...focus} />
  ),
});

<ContentRail
  items={reviews()}
  height={300}
  renderItem={(item, index) => card(() => reviews()[index()] ?? item, index)}
/>;
```

Rail chỉ gọi `renderItem` một lần cho mỗi `id`, nên hãy đọc mục từ danh sách theo vị trí của nó để theo kịp nội dung mới.

## Tùy chọn

| Tùy chọn | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `count` | `() => number` | bắt buộc | Số mục trong danh sách. |
| `width`, `height` | `() => number` | bắt buộc | Kích thước của mỗi mục, tính bằng pixel của sân khấu. |
| `render` | `(item: Accessor<T>, index: Accessor<number>, focus: ItemWindowFocus) => Element` | bắt buộc | Vẽ một mục: một phần tử nhận tiêu điểm, được đưa `focus`. |
| `orientation` | `"vertical" \| "horizontal"` | `"vertical"` | Hướng của danh sách. Đọc một lần. |
| `buffer` | `() => number` | chiều dài một mục | Các mục được tạo cách khung nhìn bao xa, tính bằng pixel của sân khấu. |

## Cách hoạt động

- **Mỗi mục giữ một ô đúng kích thước của nó**, nên danh sách, trang chứa nó và thanh cuộn vẫn đo đủ mọi mục.
- **Giữ phím không tạo thêm hàng nào.** Các hàng đã rời khung nhìn được dùng lại cho các hàng sắp vào, và các hàng cạnh tiêu điểm luôn có sẵn.
- **Bánh xe chuột, kéo và vuốt** tạo hàng ngay lập tức, nên lướt nhanh không thấy hàng trống.
- **Tiêu điểm được đưa tới một hàng chưa tạo** (khi quay lại màn hình đã nhớ hàng đó) sẽ tạo hàng ấy rồi dừng ở đó.

Danh sách có thể tự cuộn hoặc nằm trong một trang cuộn. Nó cần `view` và `onScroll` của adapter ([Host components](/base/host)), do phần mở rộng `reveal` thêm vào và được các hàm khởi động của `@tv-ui/app` bật sẵn. Không có chúng thì mọi mục đều được tạo.
