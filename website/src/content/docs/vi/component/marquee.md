---
title: Marquee
description: Một dòng chữ theo kiểu chữ của theme, tự chạy ngang khi mục của nó được focus hoặc hover, nếu chữ quá dài.
group: Component
order: 68
---

`Marquee` là một dòng chữ theo kiểu chữ của theme. Khi chữ dài hơn `width` nó bị cắt bằng dấu ba chấm, và khi mục của nó được focus hoặc hover, chữ chạy ngang để đọc được cả dòng; chữ vừa khung không bao giờ chạy. Nó được xây dựng trên [Marquee](/base/marquee) của base. Với tiêu đề của card, rail và grid, dùng `titleMarquee()` của [Card](/blocks/card#title-marquee).

## Import

```tsx
import { Marquee, createMarqueeTrigger } from "@tv-ui/component";
```

## Cách dùng

Dùng remote đi tới một hàng, hoặc rê chuột lên nó:

<tv-preview name="component/marquee/usage"></tv-preview>

```tsx
function Row(props: { title: string }) {
  const trigger = createMarqueeTrigger();
  return (
    <Focusable
      label={props.title}
      width={460}
      height={72}
      {...trigger.focusable}
    >
      <Marquee width={420} active={trigger.active()}>
        {props.title}
      </Marquee>
    </Focusable>
  );
}
```

`createMarqueeTrigger()` là `true` khi focusable giữ focus và vòng focus đang hiện, hoặc khi con trỏ đang hover nó. Spread các handler `focusable` của nó lên focusable; truyền `onFocusChange` và `onHover` riêng của focusable vào (`createMarqueeTrigger(props)`) để giữ chúng.

### Kích thước

<tv-preview name="component/marquee/sizes"></tv-preview>

```tsx
<Marquee size="sm" width={360}>
  Small: The Glass Orchard…
</Marquee>
<Marquee size="md" width={360}>
  Medium: The Glass Orchard…
</Marquee>
<Marquee size="lg" width={360}>
  Large: The Glass Orchard…
</Marquee>
```

### Nhịp chạy và vòng lặp

Không có `active`, marquee luôn chạy.

<tv-preview name="component/marquee/timing"></tv-preview>

```tsx
<Marquee width={420}>Gap loop: a copy follows the title round</Marquee>
<Marquee width={420} loop="reset" pause={1000}>
  Reset loop: rests at the end, then shows the start again
</Marquee>
<Marquee width={420} speed={120} delay={300}>
  Faster, shorter delay
</Marquee>
```

Một lượt đứng yên trong `delay` (1 giây), chạy với `speed` pixel mỗi giây (60), dừng `pause` (1,5 giây) rồi bắt đầu lại. `loop="gap"` mặc định cho một bản sao chạy theo sau cách `gap` pixel (64), nên tiêu đề quay về đầu mà không nhảy, dễ theo dõi nhất trên TV. `loop="reset"` dừng khi cuối dòng hiện ra, rồi hiện lại phần đầu ngay lập tức. Xem [Marquee của base](/base/marquee#nhịp-chạy-và-vòng-lặp).

## Props

Mọi prop của [Marquee base](/base/marquee#props) trừ `fontFamily`, `fontSize` và `lineHeight`, cộng thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `children` | `string` | bắt buộc | Chữ, trên một dòng. |
| `width` | `number` | bắt buộc | Độ rộng khung. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Cỡ chữ của theme. |
| `color` | `Color` | `colors.foreground` | Màu chữ. Trên nền focus, truyền `focusFill(theme).ink`. |
| `fontWeight` | `FontWeight` | thường | Độ đậm, như của [`Text`](/base/host#font-weights): tiêu đề vẽ bằng chữ đậm vừa thì truyền `typography.weight?.title`. |
| `active` | `boolean` | `true` | Có chạy hay không. |
| `speed`, `delay`, `pause` | `number` | `60`, `1000`, `1500` | Pixel mỗi giây; mili giây trước và sau mỗi lượt. |
| `loop`, `gap` | `"gap" \| "reset"`, `number` | `"gap"`, `64` | Cách bắt đầu lại. |

## Trạng thái

| Trạng thái | Hiển thị |
| --- | --- |
| vừa khung | Chữ `colors.foreground`, đứng yên. |
| quá dài, không active | Bị cắt bằng dấu ba chấm. |
| quá dài, active | Chạy trong khung sau `delay`. |
| giảm chuyển động | Không bao giờ chạy. |

## Focus và phím remote

Marquee không nhận focus. Nó chạy khi focusable bao quanh giữ focus, qua `createMarqueeTrigger`.

## Chuột và con trỏ

Với [`usePointer`](/base/pointer) và extension `hover` của adapter, marquee của mục đang hover chạy và dừng khi con trỏ rời đi. Khi đang dùng con trỏ, marquee của mục đang focus dừng cùng với vòng focus.

## Trợ năng

Focusable bao quanh đọc cả tiêu đề trong `label`; marquee tự nó không nói gì. Khi giảm chuyển động, nó không bao giờ chạy.

## Adapter

Chạy trên mọi adapter: chữ, một khung cắt, `measureText` và đồng hồ khung hình của adapter (extension `motion`; không có thì một timer 16 ms). Hover cần extension `hover`.

## Theme token

`colors.foreground`; `typography.fontFamily`, `sm`, `md`, `lg`; `motion.reduced`.
