---
title: Sheet
description: Một bảng không style dọc theo một cạnh của stage, suốt chiều dài cạnh đó, trượt vào và giữ remote.
group: Base
order: 18
---

`Sheet` là một [Dialog](/base/dialog) đặt dọc theo một cạnh của stage, suốt chiều dài cạnh đó: một ngăn kéo cho cài đặt, bộ lọc hoặc menu bên cạnh màn hình mà nó thuộc về. Khi có `motion`, nó trượt vào từ cạnh đó và trượt ra trở lại. Mọi thứ khác (focus đi vào và quay lại, phím mũi tên bị giữ bên trong, Back và lần nhấn bên ngoài đóng nó) hoạt động như trong một dialog.

Hình chữ nhật đến từ `sheetRect(side, size, stage, hidden)` trong `@tv-ui/core/overlay`.

## Import

```tsx
import { Sheet, useOverlay, type SheetProps } from "@tv-ui/base";
```

## Cách dùng

<tv-preview name="base/sheet/usage"></tv-preview>

```tsx
<Sheet
  title="Settings"
  color="#171717ff"
  padding={40}
  direction="column"
  gap={24}
  motion={{ duration: 250 }}
  trigger={(sheet) => (
    <Button label="Settings" onPress={sheet.open}>
      <Text>Settings</Text>
    </Button>
  )}
>
  <Text>Settings</Text>
  <Close />
</Sheet>;
```

### Các cạnh

`side` là cạnh: `"right"` (mặc định), `"left"`, `"top"` hoặc `"bottom"`. `size` là chiều rộng khi ở bên trái hoặc phải (640) và chiều cao khi ở trên hoặc dưới (400):

<tv-preview name="base/sheet/sides"></tv-preview>

```tsx
<List gap={24}>
  {(["left", "right", "top", "bottom"] as const).map((side) => (
    <Sheet
      side={side}
      size={side === "top" || side === "bottom" ? 320 : 560}
      motion={{ duration: 250 }}
      trigger={(sheet) => (
        <Button label={side} onPress={sheet.open}>
          <Text>{side}</Text>
        </Button>
      )}
    >
      <Close />
    </Sheet>
  ))}
</List>;
```

## Props

Mọi prop của [Dialog](/base/dialog#props) trừ `x`, `y`, `width`, `height`, `top`, `margin` và `entrance`, cộng thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `side` | `"left" \| "right" \| "top" \| "bottom"` | `"right"` | Cạnh mà nó nằm dọc theo và trượt vào. |
| `size` | `number` | `640` ngang, `400` dọc | Chiều rộng (trái, phải) hoặc chiều cao (trên, dưới). |
| `exitMotion` | `Motion` | `motion` | Hiệu ứng ra, khi nó rời đi theo đường cong hay thời gian khác lúc vào (nhanh dần ra khỏi cạnh sau khi chậm dần vào chỗ). Được đặt lên bảng ngay khi nó đã vào xong, để mọi adapter dùng nó cho lúc ra. |
| `scrimMotion` | `Motion` | của bảng | Lớp phủ mờ dần, cả hai chiều. |
| `pull` | `SheetPull` | | Một cú kéo bảng đang mở về phía cạnh của nó: `{ by, held?, back?, across? }`. Khi `held`, bảng đi theo ngay và lớp phủ mờ theo (mất hẳn ở `across`, mặc định là kích thước bảng); thả ra với `back` nó trở lại theo chuyển động vào. Đặt `held: false` một khung hình trước khi đóng, để nó rời đi từ chỗ đang đứng theo chuyển động ra. Cú kéo của ngăn kéo menu dùng nó. |
| `drag` | `DialogDrag` | | Kéo để đóng trên màn hình cảm ứng hoặc bằng chuột: `dragToClose()` từ `@tv-ui/base/dialog/drag`. Khi có pill, nó là bottom sheet bất kể `side` (`size` giữ cách đỉnh stage 48), kèm pill để kéo xuống. Xem [Dialog](/base/dialog#kéo-để-đóng). Chỉ đọc một lần. |

## Trạng thái

Như [Dialog](/base/dialog#trạng-thái); khi có `motion`, độ dời của bảng chạy từ ngoài stage vào vị trí của nó, và lớp phủ mờ dần. Nó rời đi theo `exitMotion` khi được truyền (Sheet có style truyền `motion.sheet.exit` của theme), lớp phủ theo `scrimMotion`. Khi giảm chuyển động, nó chỉ mờ dần vào và ra tại chỗ.

## Focus và phím remote

Như [Dialog](/base/dialog#focus-và-phím-remote). Mặc định sheet giữ các phím mũi tên (`trap`); với `trap={false}` và không có lớp phủ, một bảng bên cạnh cho phím mũi tên quay lại màn hình bên cạnh nó.

## Chuột và con trỏ

Như [Dialog](/base/dialog#chuột-và-con-trỏ): một lần nhấn lên lớp phủ đóng nó mà không nhấn gì phía sau, và một dialog trên sheet tự đóng một mình.

## Cảm ứng

Chạm bên trong tới nội dung của nó, chạm bên ngoài đóng nó. Có `drag` thì ngón tay kéo pill xuống để đóng nó.

## Trợ năng

`title` và `description` được đọc lên khi nó mở; focus đi vào và quay lại.

## Adapter

Như [Dialog](/base/dialog#adapter): `Overlay`, `FocusScope` và `viewport()`.

## Theme token

Không có.
