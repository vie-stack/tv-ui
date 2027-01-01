---
title: Sheet
description: Một bảng có style trượt vào từ một cạnh màn hình, cho cài đặt, bộ lọc và menu.
group: Component
order: 28
---

`Sheet` là một bảng dọc theo một cạnh của màn hình, suốt chiều cao (hoặc chiều rộng) của cạnh đó, phía trên ứng dụng đã được làm tối: một ngăn kéo. Dùng nó cho nội dung đi kèm màn hình phía sau thay vì thay thế màn hình đó: cài đặt phát video bên cạnh video, bộ lọc cho một lưới, menu điều hướng, trợ giúp. Nó có phần đầu với tiêu đề, phần thân và phần chân tùy chọn, giống một [Dialog](/components/dialog), và được xây dựng trên [Sheet](/base/sheet) của base.

Trên TV, remote ở lại trong sheet khi nó đang mở, **Back** đóng nó, và focus quay về nút đã mở nó.

## Import

```tsx
import { Sheet, useOverlay } from "@tv-ui/component";
```

## Cách dùng

<tv-preview name="component/sheet/usage"></tv-preview>

```tsx
<Sheet
  title="Playback settings"
  description="Applies to this TV only."
  trigger={(d) => <Button onPress={d.open}>Settings</Button>}
>
  <List orientation="vertical" gap={16}>
    <Switch label="Autoplay next episode" defaultPressed />
    <Switch label="Autoplay previews" />
    <Switch label="Skip intros" defaultPressed />
  </List>
</Sheet>;
```

### Vị trí

`side` là cạnh mà nó trượt vào: `"right"` (mặc định), `"left"`, `"top"` hoặc `"bottom"`:

<tv-preview name="component/sheet/placement"></tv-preview>

```tsx
<List gap={24}>
  {(["left", "right", "top", "bottom"] as const).map((side) => (
    <Sheet
      side={side}
      title={`From the ${side}`}
      trigger={(d) => <Button onPress={d.open}>{side}</Button>}
    >
      <Close variant="primary">Close</Close>
    </Sheet>
  ))}
</List>;
```

### Kích thước

`size` là chiều rộng khi ở bên trái hoặc phải (mặc định 640) và chiều cao khi ở trên hoặc dưới (400):

<tv-preview name="component/sheet/size"></tv-preview>

```tsx
<List gap={24}>
  <Sheet
    size={480}
    title="Narrow"
    trigger={(d) => <Button onPress={d.open}>480</Button>}
  />
  <Sheet
    size={960}
    title="Wide"
    trigger={(d) => <Button onPress={d.open}>960</Button>}
  />
  <Sheet
    side="bottom"
    size={280}
    title="Short"
    trigger={(d) => <Button onPress={d.open}>Bottom 280</Button>}
  />
</List>;
```

### Bộ lọc

Phần chân chứa các hành động; phím mũi tên đi xuống từ mục cuối cùng tới nó:

<tv-preview name="component/sheet/filters"></tv-preview>

```tsx
const [genres, setGenres] = createSignal<string[]>([]);

<Sheet
  title="Filter"
  trigger={(d) => <Button onPress={d.open}>Filter</Button>}
  footer={
    <>
      <Close>Cancel</Close>
      <Button onPress={() => applyFilter(genres())}>Apply</Button>
    </>
  }
>
  <List orientation="vertical" gap={8}>
    {["Drama", "Comedy", "Documentary", "Kids"].map((g) => (
      <Checkbox
        label={g}
        onPressedChange={(on) =>
          setGenres((list) => (on ? [...list, g] : list.filter((x) => x !== g)))
        }
      />
    ))}
  </List>
</Sheet>;
```

### Menu điều hướng

Một sheet từ bên trái làm thành menu cho cả ứng dụng. Một mục đóng nó bằng `useOverlay()`:

<tv-preview name="component/sheet/navigation"></tv-preview>

```tsx
function Item(props: { children: string }) {
  const sheet = useOverlay();
  return (
    <Button
      variant="ghost"
      width={480}
      onPress={() => (navigate(props.children), sheet.close())}
    >
      {props.children}
    </Button>
  );
}

<Sheet
  side="left"
  size={560}
  title="Menu"
  closeButton={false}
  trigger={(d) => <Button onPress={d.open}>Menu</Button>}
>
  <List orientation="vertical" gap={8}>
    {["Home", "Movies", "Series", "My list", "Settings"].map((p) => (
      <Item>{p}</Item>
    ))}
  </List>
</Sheet>;
```

### Nội dung dài

Phần thân của sheet giống của dialog: không bao giờ tràn ra ngoài màn hình. Phần thân lấy chỗ mà stage còn lại, trừ lề, padding, phần đầu và phần chân; nội dung cao hơn chỗ đó cuộn bên trong phần thân, còn tiêu đề, nút × và các nút bấm đứng yên, như modal của một trang web. Khi cuộn, nội dung chạy qua khoảng cách tới phần đầu và qua padding tới mép dưới của panel (hoặc tới phần chân), và khi cuộn hết, bằng phím, con lăn, kéo hay vuốt đều như nhau, thì chỉ cách mép đúng bằng padding. Bạn không phải đặt gì. Khi phần thân có control (các dòng cài đặt, một danh sách lựa chọn), **Up** và **Down** giữ thứ tự của chúng và phần thân cuộn để control đang focus hiện ra trọn vẹn, cả vòng focus. Khi chỉ có văn bản, phần thân là một điểm dừng focus mà **Down** và **Up** cuộn từng bước, rồi chuyển xuống phần chân. Con lăn và trackpad cuộn nó theo từng pixel, chuột hay ngón tay kéo được nó và nó trôi tiếp, và thanh cuộn nằm trong padding bên phải của panel, không bao giờ đè lên nội dung (trên TV là một thanh mảnh ở đó). Một List trong phần thân được phần thân cuộn: đừng đặt chiều cao riêng cho nó.

Với `bodyHeight`, phần thân luôn cao như vậy và cuộn phần dài hơn theo cùng cách, ở đây là văn bản cuộn bằng **Up** và **Down**, con lăn và thao tác kéo:

<tv-preview name="component/sheet/help"></tv-preview>

```tsx
<Sheet
  title="Remote control help"
  bodyHeight={720}
  trigger={(d) => <Button onPress={d.open}>Help</Button>}
>
  <Box direction="column" gap={24}>
    {keys.map(([key, text]) => (
      <Box direction="column" gap={4}>
        <Text>{key}</Text>
        <Text width={540}>{text}</Text>
      </Box>
    ))}
  </Box>
</Sheet>;
```

### Một biểu mẫu

<tv-preview name="component/sheet/form"></tv-preview>

```tsx
<Sheet
  size={760}
  title="Add a profile"
  trigger={(d) => <Button onPress={d.open}>Add profile</Button>}
  footer={
    <>
      <Close>Cancel</Close>
      <Close variant="primary">Add</Close>
    </>
  }
>
  <List orientation="vertical" gap={24}>
    <Input label="Name" placeholder="Who is watching?" width={680} />
    <Switch label="Kids profile" />
  </List>
</Sheet>;
```

### Tùy chọn

`scrim={false}` để ứng dụng không bị làm tối (nó vẫn không nhận con trỏ), `closeOnPressOutside={false}` bỏ qua lần nhấn bên ngoài, `animated={false}` hiện nó mà không trượt:

<tv-preview name="component/sheet/options"></tv-preview>

```tsx
<List gap={24}>
  <Sheet
    scrim={false}
    title="No scrim"
    trigger={(d) => <Button onPress={d.open}>No scrim</Button>}
  />
  <Sheet
    closeOnPressOutside={false}
    title="Outside press ignored"
    trigger={(d) => <Button onPress={d.open}>Keep on outside press</Button>}
  />
  <Sheet
    animated={false}
    title="No slide"
    trigger={(d) => <Button onPress={d.open}>No animation</Button>}
  />
</List>;
```

### Chuyển động

Từ cạnh bên, nó vào trong 300 ms theo `[0.05, 0.7, 0.1, 1]`, nhanh lúc đầu rồi chậm dần vào chỗ, và ra trong 200 ms theo `[0.3, 0, 0.8, 0.15]`, chậm lúc đầu rồi nhanh dần ra khỏi cạnh. Lớp phủ (`colors.sheetOverlay`, đen 60% trừ khi theme đặt nó, nhạt hơn của dialog để ứng dụng bên cạnh vẫn đọc được) mờ dần trong 200 ms `"ease-in-out"` mỗi chiều. Chỉ `x` hoặc `y` và độ mờ của lớp phủ thay đổi, thứ mà TV cũ vẽ được mà không phải dàn lại gì. Theme có thể đặt chuyển động riêng trong `motion.sheet` (các theme desktop: 250 ms `"ease-out"` cả hai chiều); `animated={false}` hiện nó ngay, và khi giảm chuyển động thì nó chỉ mờ dần. Khi neo ở đáy nhờ kéo để đóng, nó chuyển động như dialog (bên dưới). Nút đầu dùng chuyển động mặc định, nút thứ hai dùng một theme có `motion.sheet` trượt đều cả hai chiều:

<tv-preview name="component/sheet/motion"></tv-preview>

```tsx
const even = { duration: 300, easing: "ease-out" } as const;

<List gap={24}>
  <Sheet
    side="left"
    title="Default motion"
    trigger={(d) => <Button onPress={d.open}>Default</Button>}
  />
  <ThemeProvider
    theme={{
      ...darkTheme,
      motion: { ...darkTheme.motion, sheet: { enter: even, exit: even } },
    }}
  >
    <Sheet
      side="left"
      title="Even"
      trigger={(d) => <Button onPress={d.open}>Even</Button>}
    />
  </ThemeProvider>
  <Sheet
    side="left"
    animated={false}
    title="None"
    trigger={(d) => <Button onPress={d.open}>None</Button>}
  />
</List>;
```

### Kéo để đóng

`drag={dragToClose()}`, từ `@tv-ui/component/dialog/drag`, biến sheet thành bottom sheet trên màn hình cảm ứng (con trỏ chính là loại thô) hoặc khi có chuột (con trỏ loại mịn), bất kể `side`: nó trượt lên từ cạnh dưới, rộng hết stage, trong 200 ms (`motion` của theme, không phải 300 ms của sheet cạnh bên) với một pill ở đầu, đi theo ngón tay hoặc chuột kéo pill xuống, và đóng khi thả ra đủ xa hoặc hất nhanh xuống; nếu không thì bật về. Trên TV chỉ có remote nó vẫn ở cạnh của nó. Các tùy chọn giống [Dialog](/components/dialog#kéo-để-đóng). Với extension `pointerTarget` của adapter, vùng tiêu đề cũng kéo được nó ([Vùng tiêu đề](/components/dialog#vùng-tiêu-đề)). Preview truyền `touch: true` để giao diện cảm ứng hiện trên mọi màn hình:

<tv-preview name="component/sheet/drag"></tv-preview>

```tsx
import { dragToClose } from "@tv-ui/component/dialog/drag";

<Sheet
  title="Audio and subtitles"
  drag={dragToClose()}
  trigger={(d) => <Button onPress={d.open}>Audio</Button>}
>
  <List orientation="vertical" gap={16}>
    <Switch label="Subtitles" defaultPressed />
    <Switch label="Audio description" />
  </List>
</Sheet>;
```

## Props

Mọi prop của [Sheet base](/base/sheet#props) đều được nhận (`side`, `size`, `open`, `defaultOpen`, `onOpenChange`, `trigger`, `closeOnBack`, `closeOnPressOutside`, `onBeforeClose`, `onClose`, `trap`, `restoreFocus` và các prop box của bảng), với những bổ sung sau:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `side` | `"left" \| "right" \| "top" \| "bottom"` | `"right"` | Cạnh mà nó trượt vào. |
| `size` | `number` | `640`, `400` | Chiều rộng (trái, phải) hoặc chiều cao (trên, dưới). |
| `title` | `string` | | Tiêu đề; cũng được đọc lên. Theo độ đậm tiêu đề của theme (`typography.weight.title`, 600 trong các theme của bộ kit, khi ứng dụng đã tải mặt chữ đó). |
| `description` | `string` | | Văn bản dưới tiêu đề, rộng hết phần trong của khung (chỉ tiêu đề chừa chỗ cho nút ×); cũng được đọc lên. |
| `titleAlign` | `"start" \| "center"` | `"start"` | Vị trí của tiêu đề và mô tả ở phần đầu; `"center"` căn giữa chúng theo toàn bộ chiều rộng phần đầu. |
| `headerFade` | `HeaderFade` | | Làm mờ dần nội dung cuộn ở ngay dưới phần đầu: `headerFade()` từ `@tv-ui/component/dialog/header-fade` (xem [Khoảng trống dưới tiêu đề](/components/dialog#khoảng-trống-dưới-tiêu-đề)). Chỉ đọc một lần. |
| `icon` | `Element` | | Trước tiêu đề. |
| `children` | `Element` | | Phần thân. |
| `footer` | `Element` | | Các nút ở dưới cùng. |
| `footerAlign` | `"start" \| "center" \| "end"` | `"end"` | Vị trí các nút của phần chân. |
| `closeButton` | `boolean` | `true` | Một nút × ở phần đầu. |
| `closeLabel` | `string` | `"Close"` | Điều nút × đọc lên. |
| `bodyHeight` | `number` | chỗ stage còn lại | Chiều cao của phần thân: nội dung dài hơn cuộn trong đó, mỗi control được đưa vào tầm nhìn, chỉ có văn bản thì là một điểm dừng focus. Không có nó, phần thân cao bằng nội dung, nhiều nhất là chỗ stage còn lại. |
| `bodyLabel` | `string` | `title` | Điều phần thân cuộn đọc lên. |
| `scrim` | `boolean` | `true` | Làm tối ứng dụng phía sau. |
| `animated` | `boolean` | `true` | `false`: không trượt. |
| `drag` | `DialogDrag` | | Kéo để đóng trên màn hình cảm ứng hoặc bằng chuột: `dragToClose()` từ `@tv-ui/component/dialog/drag` (xem [Kéo để đóng](#kéo-để-đóng)). Chỉ đọc một lần. |

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| đang mở | Trượt vào từ cạnh của nó trong 300 ms, chậm dần vào chỗ (hoặc theo `motion.sheet.enter` của theme), lớp phủ mờ dần vào. Khi giảm chuyển động thì chỉ mờ dần. |
| mở | Một bảng tô `colors.surface`, cạnh viền 2px `colors.border`, đệm `spacing.lg`, phía trên ứng dụng được làm tối bằng `colors.sheetOverlay` (nếu không có thì `colors.overlay`; khi neo ở đáy thì `colors.overlay`). |
| đang đóng | Trượt ra trong 200 ms, nhanh dần ra khỏi cạnh (hoặc theo `motion.sheet.exit`), lớp phủ mờ đi; focus đã quay về, và trong lúc đó nó không nhận phím hay lần nhấn nào. |
| đang kéo | Có kéo để đóng: đi theo ngón tay xuống, rồi đóng hoặc bật về. |

## Focus và phím remote

| Phím | Hành động |
| --- | --- |
| **OK** / **Enter** | Nhấn mục đang có focus. |
| **Up** / **Down** | Di chuyển qua phần đầu, phần thân và phần chân. |
| **Left** / **Right** | Di chuyển trong một hàng (phần chân), không bao giờ ra khỏi sheet. |
| **Back** / **Escape** | Đóng nó, trừ khi `closeOnBack` là `false` hoặc `onBeforeClose` từ chối. |

Khi nó mở, focus đi tới mục đầu tiên của nó; khi nó đóng, quay về trigger.

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy, rê chuột đánh dấu thứ nằm dưới con trỏ bên trong sheet, click để chuyển focus và nhấn, con lăn, trackpad, thao tác kéo và thanh cuộn của nó cuộn một phần thân cuộn (không bao giờ cuộn ứng dụng phía sau sheet), và một cú click lên phần ứng dụng bị làm tối sẽ đóng nó (trừ khi `closeOnPressOutside` là `false`) mà không nhấn gì ở đó. Ứng dụng không nhận rê chuột, con trỏ chuột, click phải hay lần nhấn nào khi nó đang mở hoặc đang rời đi; một dialog mở trên sheet tự đóng một mình khi click lên lớp phủ của chính nó.

## Cảm ứng

Một cú chạm để nhấn, chạm bên ngoài để đóng, vuốt để cuộn một phần thân cuộn. Với [kéo để đóng](#kéo-để-đóng), sheet là bottom sheet kèm pill: kéo nó xuống để đóng.

## Trợ năng

Khi mở, tiêu đề và mô tả được đọc lên, rồi mục đang có focus tự đọc tên mình. Phần còn lại của ứng dụng nằm ngoài tầm với cho tới khi nó đóng.

## Adapter

Như [Dialog](/components/dialog#adapter): `Overlay` và `FocusScope`, các module `overlay` và `focusScope` của `@tv-ui/adapter-solidtv`.

## Theme token

`colors.surface`, `surfaceForeground`, `mutedForeground`, `border`, `ring`, `muted`, `overlay`, `sheetOverlay` (tùy chọn); `typography.fontFamily`, `sm`, `md`, `lg`; `spacing.xs`, `sm`, `md`, `lg`; `radius.sm`, `full`; `focus.ringWidth`, `scale`; `motion.duration`, `easing`, `sheet` (tùy chọn).
