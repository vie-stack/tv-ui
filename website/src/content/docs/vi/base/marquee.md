---
title: Marquee
description: Một dòng chữ không style tự chạy ngang khi mục của nó được focus hoặc hover, nếu chữ dài hơn khung.
group: Base
order: 48
---

`Marquee` vẽ một dòng chữ trong một khung rộng `width`. Chữ vừa khung thì đứng yên. Chữ quá dài bị cắt bằng dấu ba chấm, và khi marquee đang `active` (mục của nó được focus hoặc hover) nó đứng một lúc, rồi chạy ngang với tốc độ đều để đọc được cả dòng, dừng ở cuối lượt và chạy lại từ đầu. Khi hết `active`, chữ trở về vị trí đầu và lại bị cắt bằng dấu ba chấm. Nó không nhận focus: đặt nó trong focusable mà nó đặt tên, và bật nó bằng `createMarqueeTrigger`.

## Import

```tsx
import { Marquee, createMarqueeTrigger } from "@tv-ui/base";
```

## Cách dùng

Dùng remote đi tới một hàng, hoặc rê chuột lên nó: tiêu đề không vừa khung bắt đầu chạy sau một giây.

<tv-preview name="base/marquee/usage"></tv-preview>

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
      <Marquee
        fontSize={30}
        lineHeight={40}
        color="#fafafaff"
        width={420}
        active={trigger.active()}
      >
        {props.title}
      </Marquee>
    </Focusable>
  );
}
```

`createMarqueeTrigger(props)` trả về `active`, là `true` khi focusable giữ focus và vòng focus đang hiện, hoặc khi con trỏ đang hover nó, và `focusable`, các handler `onFocusChange` và `onHover` để spread lên nó. Chúng gọi cả `onFocusChange` và `onHover` của `props` bạn truyền vào, nên focusable vẫn giữ handler riêng.

### Nhịp chạy và vòng lặp

Không có `active`, marquee luôn chạy. Dòng đầu dùng mặc định, dòng thứ hai `loop="reset"`, dòng thứ ba chạy nhanh hơn, chờ ngắn hơn và khoảng cách rộng hơn, dòng cuối không bao giờ active.

<tv-preview name="base/marquee/options"></tv-preview>

```tsx
<Marquee {...line}>{title}</Marquee>
<Marquee {...line} loop="reset" pause={1000}>
  {title}
</Marquee>
<Marquee {...line} speed={120} delay={300} gap={120}>
  {title}
</Marquee>
<Marquee {...line} active={false}>
  {title}
</Marquee>
```

Một lượt:

1. Đứng ở đầu trong `delay` (mặc định 1 giây), vẫn bị cắt bằng dấu ba chấm.
2. Chạy sang trái với `speed` pixel mỗi giây (mặc định 60), nên tiêu đề dài chạy lâu hơn tiêu đề ngắn.
3. Dừng `pause` (mặc định 1,5 giây) ở cuối lượt.
4. Bắt đầu lại. Với `loop="gap"`, mặc định, một bản sao của dòng chữ chạy theo sau cách `gap` pixel (64), nên cuối lượt tiêu đề quay về đúng chỗ ban đầu, đọc lại từ chữ đầu, không có cú nhảy. Với `loop="reset"`, dòng chữ chỉ chạy tới khi cuối dòng chạm mép phải của khung, dừng ở đó, rồi hiện lại phần đầu ngay lập tức.

Vòng lặp có khoảng cách là mặc định vì trên TV nó không bao giờ nhảy: mắt theo một chuyển động mượt và tiêu đề quay về đầu, nơi lượt sau chờ.

## Props

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `children` | `string` | bắt buộc | Chữ, trên một dòng. |
| `width` | `number` | bắt buộc | Độ rộng khung. Chữ rộng hơn bị cắt bằng dấu ba chấm, và chạy khi `active`. |
| `active` | `boolean` | `true` | Có chạy hay không. Lấy từ `createMarqueeTrigger`. |
| `speed` | `number` | `60` | Pixel mỗi giây. Chữ nét nhất khi tốc độ là số pixel nguyên mỗi khung hình: 60 trên màn hình 60 Hz, 50 trên màn hình 50 Hz. |
| `delay` | `number` | `1000` | Mili giây đứng yên trước mỗi lượt. |
| `pause` | `number` | `1500` | Mili giây đứng yên ở cuối mỗi lượt. |
| `loop` | `"gap" \| "reset"` | `"gap"` | Cách bắt đầu lại, xem ở trên. |
| `gap` | `number` | `64` | Với `loop="gap"`: số pixel giữa cuối dòng chữ và bản sao. |
| `fontFamily`, `fontSize`, `fontWeight`, `lineHeight`, `color` | | | Kiểu chữ. Khung cao `lineHeight` (1,3 lần `fontSize` nếu không có). |
| `x`, `y`, `alpha` | `number` | | Vị trí và độ mờ của khung. |

## Trạng thái

| Trạng thái | Hiển thị |
| --- | --- |
| vừa khung | Chữ đứng yên. Không có đồng hồ nào chạy. |
| quá dài, không active | Bị cắt ở `width` bằng dấu ba chấm (với extension `truncate` của adapter, mọi ký tự vừa chỗ đều được giữ trước nó). Không có đồng hồ nào chạy. |
| quá dài, active | Sau `delay`, cả dòng chữ và bản sao, không bị cắt, chạy trong một khung cắt chúng ở `width`. |
| giảm chuyển động | Không bao giờ chạy: bị cắt bằng dấu ba chấm. |

## Focus và phím remote

Marquee không nhận focus. Nó chạy khi focusable bao quanh giữ focus (với `createMarqueeTrigger`), và dừng khi focus rời đi.

## Chuột và con trỏ

Với [`usePointer`](/base/pointer) và extension `hover` của adapter, `createMarqueeTrigger` bật nó khi con trỏ ở trên focusable và tắt khi con trỏ rời đi. Khi đang dùng con trỏ, vòng focus bị ẩn (`focusVisible` của adapter), và marquee của mục đang focus cũng dừng: chỉ mục đang hover chạy.

## Trợ năng

Chữ không tự được đọc: focusable bao quanh mang `label`, nên chứa cả tiêu đề. Khi giảm chuyển động (cài đặt của nền tảng hoặc `motion.reduced` của theme), chữ không bao giờ chạy.

## Adapter

Chạy trên mọi adapter: cần chữ, một khung cắt và `measureText` của adapter. Nó dịch một box mang dòng chữ (và bản sao) trong khung cắt, một box [`smooth`](/base/host): được vẽ ở mỗi khung hình, tới phần lẻ của pixel, nên mỗi khung hình dịch nó đúng bằng quãng thời gian của khung đó, ở mọi cỡ canvas. Không có chữ nào được layout hay vẽ lại khi nó chạy, và khi đứng yên nó nằm trên pixel nguyên, nét. Nó chạy theo đồng hồ khung hình của adapter (`frames`, từ extension `motion`); không có thì theo các animation frame của trình duyệt. Hover cần extension `hover`. Trên thực tế chỉ một marquee chạy cùng lúc: cái đang focus hoặc đang hover.

## Theme token

Không có. [Marquee](/components/marquee) có style đọc theme.
