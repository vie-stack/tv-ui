---
title: Alert Dialog
description: Một dialog có style hỏi xác nhận một hành động, với Cancel và một hành động chính.
group: Component
order: 27
---

`AlertDialog` ngắt người dùng để xác nhận một việc có hậu quả: xóa một hồ sơ, đăng xuất khỏi mọi thiết bị, rời một buổi xem chung, hoặc để báo một điều họ phải ghi nhận. Nó là một [Dialog](/components/dialog) với tiêu đề, thông điệp và hai nút, Cancel và hành động chính, được làm cho remote: Cancel nhận focus, nên một lần bấm **OK** lỡ tay không bao giờ xóa gì. Nó được xây dựng trên [AlertDialog](/base/alert-dialog) của base.

Mặc định nó trông giống nhau ở mọi nơi: một khung tối bo góc (màu `surface` của giao diện), tiêu đề và mô tả căn giữa (mô tả dài xuống dòng, mỗi dòng căn giữa), và hai nút cạnh nhau bên dưới, cùng nhau rộng bằng khung: Cancel bên trái màu `secondary` (xám), hành động chính bên phải tô màu `foreground` của giao diện với chữ màu `background` (nền trắng chữ tối trên giao diện tối, nền gần đen chữ sáng trên giao diện sáng), bất kể `primary` của thương hiệu là gì; với `variant="danger"` nó giữ màu nguy hiểm. Các nút hiện focus bằng vòng quanh nút, không đổi màu nền và không phóng to, nên vẫn rõ nút nào là Cancel. Trên điện thoại cầm dọc, các nút cao ít nhất 36 pixel CSS (`controlHeight`), như mọi nút ở đó. Không có thanh kéo trừ khi bạn truyền `drag`. Câu hỏi khi thoát của `@tv-ui/app` ([Quay lại](/docs/back#hỏi-trước-khi-thoát)) chính là dialog này.

Khác với dialog, một lần nhấn bên ngoài không đóng nó, và nó được đọc lên ngay lập tức, ngắt những gì đang được đọc.

## Import

```tsx
import { AlertDialog } from "@tv-ui/component";
```

## Cách dùng

<tv-preview name="component/alert-dialog/usage"></tv-preview>

```tsx
const [result, setResult] = createSignal("No answer yet");

<AlertDialog
  title="Restart the app?"
  description="Playback stops while the app restarts."
  confirmLabel="Restart"
  onConfirm={() => void setResult("Restarted")}
  onCancel={() => setResult("Cancelled")}
  trigger={(d) => <Button onPress={d.open}>Restart</Button>}
/>;
```

`onConfirm` chạy khi nhấn hành động chính, `onCancel` khi nhấn Cancel, **Back** và nút ×. Cả hai sau đó đóng nó; `onClose(reason)` theo sau kèm lý do.

### Hành động phá hủy

`variant="danger"` tô hành động chính bằng màu phá hủy. Hãy nói điều sẽ xảy ra bằng chính chữ trên nút (`"Delete profile"`, không phải `"OK"`):

<tv-preview name="component/alert-dialog/destructive"></tv-preview>

```tsx
<AlertDialog
  title="Delete this profile?"
  description="Its watch history, list and settings are deleted. This cannot be undone."
  variant="danger"
  confirmLabel="Delete profile"
  icon={<StatusMark glyph="!" />}
  trigger={(d) => (
    <Button variant="danger" onPress={d.open}>
      Delete profile
    </Button>
  )}
/>;
```

### Một thông báo

`cancelLabel={false}` chỉ để lại một nút, cho một thông điệp cần ghi nhận:

<tv-preview name="component/alert-dialog/notice"></tv-preview>

```tsx
<AlertDialog
  title="Download complete"
  description="The episode is ready to watch offline."
  cancelLabel={false}
  confirmLabel="OK"
  trigger={(d) => <Button onPress={d.open}>Show notice</Button>}
/>;
```

### Chờ hành động

Khi `onConfirm` trả về một promise, dialog vẫn mở, các nút bị vô hiệu hóa và có dấu ba chấm sau nhãn của hành động chính (`Sign out…`) cho tới khi promise hoàn tất, rồi đóng. Resolve `false` (hoặc trả về `false` ngay) để giữ nó mở, chẳng hạn khi hành động thất bại:

<tv-preview name="component/alert-dialog/async"></tv-preview>

```tsx
<AlertDialog
  title="Sign out everywhere?"
  description="Every device signed in to this account is signed out."
  variant="danger"
  confirmLabel="Sign out"
  onConfirm={() => api.signOutEverywhere()}
  trigger={(d) => <Button onPress={d.open}>Sign out everywhere</Button>}
/>;
```

Back, nút × và lần nhấn bên ngoài đều bị bỏ qua trong lúc chờ.

### Focus vào hành động chính

Mặc định Cancel nhận focus. Khi hành động chính là lựa chọn an toàn, được mong đợi (cài bản cập nhật, tiếp tục xem), `focusConfirm` bắt đầu ở nó:

<tv-preview name="component/alert-dialog/focusConfirm"></tv-preview>

```tsx
<AlertDialog
  title="Update available"
  description="Version 4.2 fixes playback on some 4K streams."
  confirmLabel="Update now"
  cancelLabel="Later"
  focusConfirm
  trigger={(d) => <Button onPress={d.open}>Check for updates</Button>}
/>;
```

### Do ứng dụng mở

Khi controlled bằng `open` và `onOpenChange`, ứng dụng mở nó khi có chuyện xảy ra, chẳng hạn một thời gian dài không có phím nào được nhấn. Thông điệp có thể thay đổi khi nó đang mở:

<tv-preview name="component/alert-dialog/sessionTimeout"></tv-preview>

```tsx
const [open, setOpen] = createSignal(false);
const [left, setLeft] = createSignal(30);

<AlertDialog
  open={open()}
  onOpenChange={setOpen}
  closeOnBack={false}
  title="Are you still watching?"
  description={`Playback pauses in ${left()} seconds.`}
  confirmLabel="Keep watching"
  cancelLabel="Stop"
  focusConfirm
/>;
```

### Đóng

`closeOnBack={false}` buộc người dùng chọn một câu trả lời. `closeOnPressOutside` cho phép một lần nhấn bên ngoài hủy, và `closeButton` thêm một nút ×:

<tv-preview name="component/alert-dialog/options"></tv-preview>

```tsx
<List gap={24}>
  <AlertDialog
    title="Leave the party?"
    closeOnBack={false}
    confirmLabel="Leave"
    trigger={(d) => <Button onPress={d.open}>Back ignored</Button>}
  />
  <AlertDialog
    title="Clear search history?"
    closeOnPressOutside
    closeButton
    confirmLabel="Clear"
    trigger={(d) => <Button onPress={d.open}>Outside press cancels</Button>}
  />
</List>;
```

## Props

Mọi prop của [Dialog](/components/dialog#props) đều được nhận trừ `footer` (các nút có sẵn), với những thay đổi sau:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `title` | `string` | | Bắt buộc: câu hỏi. Theo độ đậm tiêu đề của theme (`typography.weight.title`, 600 trong các theme của bộ kit, khi ứng dụng đã tải mặt chữ đó). |
| `description` | `string` | | Điều sẽ xảy ra, trong một hai câu. |
| `titleAlign` | `"start" \| "center"` | `"center"` | Vị trí của tiêu đề và mô tả ở phần đầu; `"center"` căn giữa từng dòng của chúng theo toàn bộ chiều rộng phần đầu. |
| `headerFade` | `HeaderFade` | | Làm mờ dần nội dung cuộn ở ngay dưới phần đầu: `headerFade()` từ `@tv-ui/component/dialog/header-fade` (xem [Khoảng trống dưới tiêu đề](/components/dialog#khoảng-trống-dưới-tiêu-đề)). Chỉ đọc một lần. |
| `icon` | `Element` | | Trước tiêu đề. |
| `children` | `Element` | | Thêm nội dung dưới mô tả. |
| `confirmLabel` | `string` | `"OK"` | Chữ của hành động chính. |
| `cancelLabel` | `string \| false` | `"Cancel"` | Chữ của nút hủy; `false` để không có. |
| `variant` | `"default" \| "danger"` | `"default"` | `"danger"`: hành động chính màu phá hủy. |
| `onConfirm` | `() => boolean \| void \| Promise<boolean \| void>` | | Hành động chính. `false` giữ dialog mở; một promise giữ nó mở, ở trạng thái bận, cho tới khi hoàn tất. |
| `onCancel` | `() => void` | | Cancel, Back, Escape, nút × hoặc một lần nhấn bên ngoài. |
| `focusConfirm` | `boolean` | `false` | Hành động chính nhận focus thay cho Cancel. |
| `width` | `number` | `720` | Chiều rộng của bảng. |
| `closeButton` | `boolean` | `false` | Một nút × ở phần đầu. |
| `closeOnPressOutside` | `boolean` | `false` | Một lần nhấn bên ngoài sẽ hủy. |
| `urgent` | `boolean` | `true` | Đọc nó lên ngay lập tức, ngắt lời. |
| `animated` | `boolean` | `true` | `false`: không có hiệu ứng vào hay ra. |

Trên màn hình cảm ứng, `drag={dragToClose()}` từ `@tv-ui/component/dialog/drag` neo nó ở cạnh dưới kèm một pill (khi có chuột nó vẫn ở giữa, kèm pill), như [Dialog](/components/dialog#kéo-để-đóng); kéo để đóng được tính là hủy (`onCancel`), và khi một `onConfirm` bất đồng bộ đang chạy thì nó bật về. Nó xuất hiện và rời đi như Dialog: mờ dần và lớn dần từ 96%, chỉ mờ dần khi giảm chuyển động.

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| mở | Một bảng [Dialog](/components/dialog#trạng-thái), tiêu đề và mô tả căn giữa, Cancel (`secondary`) và hành động chính (nền `foreground`) cạnh nhau rộng bằng khung; nó lớn dần từ 95%. |
| nút có focus | Vòng focus quanh nút, màu nền giữ nguyên. |
| danger | Hành động chính là một [Button](/components/button) `danger`. |
| bận | Cả hai nút bị vô hiệu hóa (độ mờ 40%), có dấu ba chấm sau nhãn của hành động chính. |

## Focus và phím remote

| Phím | Hành động |
| --- | --- |
| **OK** / **Enter** | Nhấn nút đang có focus. |
| **Left** / **Right** | Di chuyển giữa Cancel và hành động chính. |
| **Back** / **Escape** | Hủy (`onCancel`), trừ khi `closeOnBack` là `false` hoặc hành động đang chạy. |

Cancel có focus khi nó mở (hành động chính nếu có `focusConfirm`); phím mũi tên không rời khỏi dialog; focus quay về trigger khi nó đóng.

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy, rê chuột đánh dấu một nút và một cú click chuyển focus tới nút và nhấn nó. Click bên ngoài không làm gì trừ khi đặt `closeOnPressOutside` (khi đó nó đóng dialog và không nhấn gì phía sau); ứng dụng phía sau không nhận rê chuột, con trỏ chuột, click phải, con lăn hay lần nhấn nào.

## Cảm ứng

Một cú chạm nhấn một nút. Chạm bên ngoài không làm gì trừ khi đặt `closeOnPressOutside`.

## Trợ năng

Khi mở, tiêu đề và mô tả được đọc lên ngay lập tức, ngắt lời: `"Delete this profile?, Its watch history, list and settings are deleted. This cannot be undone."`, rồi tới nút đang có focus: `"Cancel, button"`. Các nút là [Button](/components/button) thông thường và đọc nhãn của chúng; khi đang bận, hành động chính bị vô hiệu hóa.

## Adapter

Như [Dialog](/components/dialog#adapter): nó cần `Overlay` và `FocusScope`, các module `overlay` và `focusScope` của `@tv-ui/adapter-solidtv`.

## Theme token

Các token của [Dialog](/components/dialog#theme-token), của [Button](/components/button) cho `secondary` và `danger`, cùng `foreground` và `background` cho hành động chính.
