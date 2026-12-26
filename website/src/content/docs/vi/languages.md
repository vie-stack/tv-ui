---
title: Ngôn ngữ và giao diện lúc chạy
description: Đổi ngôn ngữ hay giao diện sáng tối của ứng dụng khi nó đang chạy, ngay tại chỗ - createI18n từ @tv-ui/app/i18n và liveTheme - để focus, vị trí cuộn, hộp thoại đang mở và chữ đang gõ đều được giữ.
group: Guide
order: 1.65
---

Cài đặt ngôn ngữ hay nút chuyển sáng tối thay đổi ứng dụng khi nó đang chạy. Trong một ứng dụng tv-ui, nó thay đổi **ngay tại chỗ**: mọi chữ và mọi màu được vẽ lại ở chỗ của chúng, không gì bị tạo lại. Focus, vị trí cuộn của mọi danh sách, hộp thoại hay menu đang mở và chữ đang gõ trong ô nhập đều ở nguyên chỗ cũ, không có khung hình trống.

Quy tắc cho mọi ứng dụng: **không bao giờ vẽ lại cả ứng dụng để đổi ngôn ngữ hay giao diện.** Một `<Show when={lang()} keyed>` (hay một `key` ở gốc, hay một lần mount lại) quanh ứng dụng tạo lại mọi node, nên focus, vị trí cuộn, hộp thoại và ô nhập đều bắt đầu lại từ đầu. Hãy dùng giao diện phản ứng và `t()` dưới đây.

## Ngôn ngữ: `createI18n`

`createI18n` từ `@tv-ui/app/i18n` (tùy chọn) giữ ngôn ngữ trong một signal. `t(key)` đọc nó, nên một chuỗi đưa cho component ở chỗ nó vẽ (một prop, một con) đổi theo ngôn ngữ.

```tsx
import { createI18n } from "@tv-ui/app/i18n";
import { Button } from "@tv-ui/component";

const en = { play: "Play", episodes: "{{count}} episodes" };

export const i18n = createI18n<"en" | "vi", keyof typeof en>({
  fallback: "en",
  messages: en,
  // Another language: its strings, or a loader so it is downloaded only when chosen.
  languages: { vi: () => import("./vi") },
  lang: localStorage.getItem("lang") === "vi" ? "vi" : "en",
});
export const { t } = i18n;

function Actions(props: { count: number }) {
  return (
    <>
      <Button>{t("play")}</Button>
      <Button variant="secondary">
        {t("episodes", { count: props.count })}
      </Button>
    </>
  );
}

// A setting: the language's strings load first, then every text changes in place.
const choose = (lang: "en" | "vi") => i18n.setLang(lang);
```

| Tên | Kiểu | Mô tả |
| --- | --- | --- |
| `createI18n` | `(options) => I18n` | Các ngôn ngữ của ứng dụng. |
| `options.fallback` | `string` | Mã của ngôn ngữ dự phòng. |
| `options.messages` | `Record<Key, string>` | Các chuỗi của ngôn ngữ dự phòng: đủ mọi khóa. |
| `options.languages` | `{ [lang]: strings \| () => Promise<strings> }` | Các ngôn ngữ khác. Hàm tải có thể trả về một module có `default` là các chuỗi. Khóa nào một ngôn ngữ bỏ trống thì hiện chuỗi của ngôn ngữ dự phòng. |
| `options.lang` | `string` | Ngôn ngữ lúc bắt đầu (một cài đặt đã lưu). Mặc định là ngôn ngữ dự phòng. |
| `i18n.lang` | `() => string` | Ngôn ngữ đang hiện (một signal). |
| `i18n.setLang` | `(lang) => Promise<void>` | Tải các chuỗi của ngôn ngữ nếu chưa có, rồi hiện nó. |
| `i18n.ready` | `() => Promise<void>` | Xong khi ngôn ngữ lúc bắt đầu đã có chuỗi: hãy chờ nó trước khung hình đầu tiên. |
| `i18n.t` | `(key, values?) => string` | Chuỗi trong ngôn ngữ đang hiện, `{{name}}` lấy từ `values`. |

Hãy đọc `t()` ở chỗ chữ được vẽ. Một chuỗi chép vào một `const` lúc khởi tạo (`const label = t("play")`) giữ ngôn ngữ cũ của nó; hãy viết `() => t("play")` hoặc đặt lời gọi trong JSX.

## Tiếng Trung, Nhật và Thái: `lineBreaks`

Các ngôn ngữ này không viết dấu cách giữa các từ, còn renderer chỉ xuống dòng ở dấu cách, nên cả câu nằm trên một dòng và bị cắt. Extension `lineBreaks` (tự chọn dùng) xuống dòng cho chúng: tiếng Trung và Nhật giữa các ký tự (không bao giờ để dấu đóng hay kana nhỏ ở đầu dòng), tiếng Thái, Lào, Khmer và Miến Điện giữa các từ, do từ điển có sẵn của trình duyệt tìm ra (`Intl.Segmenter`; không có thì giữa các ký tự). Các dòng được tính khi chữ, font hoặc bề rộng thay đổi, không tính ở mỗi khung hình, và mọi văn bản khác giữ nguyên.

```tsx
import { lineBreaks } from "@tv-ui/adapter-viestack/line-breaks";

const { render } = await startVieStack({ theme, add: [lineBreaks] });
```

Với `@tv-ui/adapter-solidtv` thì dùng `@tv-ui/adapter-solidtv/line-breaks`, trong `add` của `startSolidTV`. Ở cả hai, đặt nó sau `truncate` nếu bạn tự liệt kê các extension.

Font mặc định không có các chữ này. @js-stack/renderer vẽ chúng bằng một font của thiết bị; với `@tv-ui/adapter-solidtv` hãy nạp một font có đủ chữ.

## Giao diện: `liveTheme`

`liveTheme` từ `@tv-ui/component/theme/live` (tùy chọn) là nửa giao diện: đưa cho `ThemeProvider`, hay `theme` của `AppFrame`, một giao diện sống, và việc chuyển sẽ tô lại mọi node tại chỗ. Xem [Theme](/components/theme).

```tsx
<AppFrame theme={liveTheme(() => (dark() ? darkTheme : lightTheme))}>
  <Screens />
</AppFrame>;
```

## Mã riêng của ứng dụng cần giữ phản ứng

- **Chữ:** `t()` trong một prop hay một con, hoặc một hàm gọi nó. Không bao giờ là một chuỗi tính một lần lúc khởi tạo.
- **Màu:** một token đọc ở chỗ nó được vẽ (`color={theme.colors.primary}`), không bao giờ chép vào một `const` lúc khởi tạo.
- **Hình ứng dụng tự vẽ** (một canvas, một texture làm từ chữ): vẽ chúng trong một effect đọc `t()` và giao diện, để việc chuyển vẽ lại chúng.
- **Token giao diện riêng của ứng dụng** bên cạnh của kit: cùng Proxy `liveTheme` dùng được cho bất kỳ đối tượng token nào.

Cả hai adapter qua cùng một spec: việc đổi ngôn ngữ và giao diện giữ vị trí và focus của một danh sách đã cuộn, một hộp thoại đang mở và chữ đang gõ trong nó, và không tạo lại hàng nào.

## Chi phí

Tùy chọn: ứng dụng chỉ có một ngôn ngữ không mang chút nào của `@tv-ui/app/i18n`, và ứng dụng chỉ có một giao diện không mang chút nào của `liveTheme`. Các ứng dụng `app-i18n` và `theme-live` của bước kiểm tra kích thước đo từng phần.
