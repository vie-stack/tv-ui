---
title: Theme
description: Các theme token theo ngữ nghĩa và context cung cấp chúng.
group: Base
order: 10
---

Module theme của base định nghĩa **theme là gì**, chứ không phải nó trông như thế nào. Module này cho bạn kiểu `ThemeTokens`, một `ThemeProvider` để đưa theme vào context và `useTheme` để đọc nó. Các component base không đi kèm theme mặc định: hãy tự mang theme của bạn, hoặc dùng các theme có sẵn trong [`@tv-ui/component`](/components/theme).

## Import

```tsx
import { ThemeProvider, useTheme, type ThemeTokens } from "@tv-ui/base";
// The token types and helpers, without Solid, for adapters and tools:
import { type Easing, easingToCss, colorToNumber } from "@tv-ui/core";
```

## Cách dùng

<tv-preview name="base/theme/usage"></tv-preview>

```tsx
const myTheme: ThemeTokens = {
  colors: {
    background: "#000000ff",
    foreground: "#ffffffff",
    surface: "#111111ff",
    surfaceForeground: "#ffffffff",
    primary: "#e50914ff",
    primaryForeground: "#ffffffff",
    secondary: "#222222ff",
    secondaryForeground: "#ffffffff",
    muted: "#222222ff",
    mutedForeground: "#999999ff",
    destructive: "#dc2626ff",
    destructiveForeground: "#ffffffff",
    border: "#333333ff",
    ring: "#ffffffff",
  },
  radius: { sm: 6, md: 10, lg: 16, full: 999 },
  spacing: { xs: 8, sm: 16, md: 24, lg: 40, xl: 64 },
  typography: {
    fontFamily: "Geist",
    sm: { fontSize: 24, lineHeight: 32 },
    md: { fontSize: 30, lineHeight: 40 },
    lg: { fontSize: 40, lineHeight: 52 },
  },
  focus: { ringWidth: 4, scale: 1 },
  motion: { duration: 200, easing: "ease-out" },
};

function App() {
  return (
    <ThemeProvider theme={myTheme}>
      <HomePage />
    </ThemeProvider>
  );
}

function Tile() {
  const theme = useTheme();
  return (
    <Box
      width={300}
      height={170}
      color={theme.colors.surface}
      radius={theme.radius.lg}
    />
  );
}
```

## API

### `ThemeProvider`

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `theme` | `ThemeTokens` | bắt buộc | Các token mà mọi component bên dưới đọc. |
| `children` | `Element` | | Cây con nhận theme. |

### `useTheme(fallback?)`

Trả về `ThemeTokens` được cung cấp gần nhất. Khi không có provider nào phía trên nơi gọi, hàm trả về `fallback`, và khi cũng không có fallback thì hàm ném lỗi `useTheme: no ThemeProvider above this component and no fallback theme given`.

| Tham số | Kiểu | Mô tả |
| --- | --- | --- |
| `fallback` | `ThemeTokens` (không bắt buộc) | Được trả về khi không có `ThemeProvider` nào được mount phía trên. |

### `ThemeTokens`

Token mang tính ngữ nghĩa: component hỏi một ý nghĩa như `primary` hay `surface`, không bao giờ hỏi một trường riêng cho từng component.

| Nhóm | Key | Ghi chú |
| --- | --- | --- |
| `colors` | `background`, `foreground`, `surface`, `surfaceForeground`, `primary`, `primaryForeground`, `secondary`, `secondaryForeground`, `muted`, `mutedForeground`, `destructive`, `destructiveForeground`, `border`, `ring`, `info`?, `infoForeground`?, `success`?, `successForeground`?, `warning`?, `warningForeground`?, `focus`?, `focusForeground`? | Mỗi màu là một `Color`: chuỗi `#rrggbbaa` 8 chữ số. Adapter chuyển nó sang dạng mà renderer của nó nhận. `ring` là vòng focus. `info`, `success` và `warning` là tùy chọn, cho các màu trạng thái, mỗi màu có thêm `…Foreground` tùy chọn cho chữ và icon nằm trên nó (Alert, Badge, Tag và Icon có style có màu dự phòng riêng). `focus` và `focusForeground` là màu nền của control dạng nút khi có focus và màu chữ trên nó (mặc định `ring` và trắng). |
| `radius` | `sm`, `md`, `lg`, `full` | Bán kính bo góc tính bằng pixel. |
| `spacing` | `xs`, `sm`, `md`, `lg`, `xl` | Khoảng cách và padding tính bằng pixel. |
| `typography` | `fontFamily`, `sm`, `md`, `lg`, `display`?, `weight`? | Mỗi cỡ chữ là một `TextStyleToken`: `{ fontSize, lineHeight }`. `weight` cho `FontWeight` (400, 500, 600 hoặc 700) của một `title` (tiêu đề của dialog, sheet, trang) và một `heading` (tiêu đề của rail, lưới), mỗi cái đều tùy chọn: không có thì là chữ thường. Các theme có style đặt cả hai là 600. |
| `focus` | `ringWidth`, `ring`?, `ringOffset`?, `buttons`?, `scale` | Độ dày vòng focus tính bằng pixel. `ring`: `"outer"` (mặc định) vẽ vòng viền bên ngoài control, sát mép (cách `ringOffset` pixel, mặc định 0), giống một outline; `"inner"` vẽ bên trong. `buttons`: `"fill"` (mặc định) cho control dạng nút báo focus bằng màu nền `focus`, `"ring"` bằng vòng viền. `scale`: 1 là không phóng (theme của kit), lớn hơn 1 để control có focus to lên. |
| `motion` | `duration`, `easing`, `reduced` (tuỳ chọn) | Transition mặc định: số mili giây và một [`Easing`](#easing). `reduced: true` yêu cầu mọi chỉ báo đang tải giảm chuyển động (xem [Host components](/base/host#chuyển-động)). |
| `caret` (không bắt buộc) | `blink` | Con trỏ của mọi [Input](/components/input#nhấp-nháy-con-trỏ) có style: số mili giây mỗi pha nhấp nháy, hoặc `false` để con trỏ đứng yên. Mặc định 500. `caretBlink` riêng của một ô được ưu tiên. |

### Easing

`Easing` là một đường cong có tên, `"linear"`, `"ease"`, `"ease-in"`, `"ease-out"` hoặc `"ease-in-out"`, hoặc các điểm điều khiển của một đường cong Bézier bậc ba, `[x1, y1, x2, y2]` như trong `cubic-bezier()` của CSS. Mọi adapter đều hỗ trợ tất cả các dạng này: `@tv-ui/adapter-solidtv` truyền dạng CSS (`easingToCss`), còn renderer tự tính tween bằng JavaScript thì dùng `easingToFunction`. Cả hai đều nằm trong `@tv-ui/core`.

```ts
const motion = { duration: 250, easing: [0.2, 0, 0, 1] } as const;
```

Các kiểu token, hàm trợ giúp cho `Color` (`isColor`, `colorToNumber`, `numberToColor`, `colorToRgba`) và hàm trợ giúp cho easing nằm trong `@tv-ui/core`, package không có dependency nào; `@tv-ui/base` export lại các kiểu này.

## Focus và phím remote

Theme không nhận focus và không xử lý phím nào. Vòng focus mặc định ở bên ngoài: một base component nhận `focusRing(theme)` từ `@tv-ui/core` làm `border` của `$focus` sẽ có `{ width, color, offset }`, và mọi adapter vẽ một border có `offset` bên ngoài box, không làm dịch chuyển gì (xem [Host components](/base/host)). Dưới một theme, hover mặc định của `Focusable` chỉ đổi màu nền; viền hover tùy chọn (`focus.hover: hoverOutline`) nằm cùng chỗ với vòng focus.

## Adapter

Theme là dữ liệu thuần và chạy được trên mọi adapter.

## Trợ năng

Không có gì được đọc lên. Hãy giữ `foreground` trên `background` (và mỗi `*Foreground` trên màu đi kèm của nó) ở độ tương phản đủ để đọc được trên TV khi xem từ phía bên kia căn phòng.
