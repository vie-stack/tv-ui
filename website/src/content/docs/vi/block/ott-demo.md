---
title: Ứng dụng OTT
description: Một ứng dụng xem phim chạy được, ghép từ các block.
group: Block
order: 60
---

`apps/ott` trong repository là một ứng dụng xem phim nhỏ, làm từ các block và các component của kit, để xem chúng chạy cùng nhau và để bắt đầu một ứng dụng của bạn. Ứng dụng chạy trong trình duyệt trên một stage từ 1920×1080 trở lên, co giãn để phủ kín cửa sổ, và điều khiển bằng phím mũi tên, Enter, Escape (hoặc Backspace) như nút Back của remote, hoặc bằng chuột.

Thử ngay trên trang này: [trang OTT](/apps/ott) giới thiệu các màn hình và cách điều khiển, còn [bản xem thử](/apps/ott/preview/) chạy chính ứng dụng.

## Chạy ứng dụng

```sh
pnpm install
# http://localhost:5174
pnpm --filter ott dev
# file tĩnh trong apps/ott/dist
pnpm --filter ott build
```

## Màn hình

| Màn hình | Block |
| --- | --- |
| Hồ sơ | `ProfilePicker` |
| Trang chủ | `TopNav`, `HeroBanner`, `ContinueWatchingRail`, `ContentRail` |
| Phim lẻ, Phim bộ | `TopNav`, `CardGrid`, `LoadingState` |
| Trang phim | `TitleDetail`, `EpisodeList`, `ContentRail` |
| Trình phát | `PlayerControls` trên một video giả lập (ảnh nền và đồng hồ) |
| Tìm kiếm | `SearchPanel` |
| Cài đặt | `SettingsList`, `EmptyState` |

## Cách ghép ứng dụng

- **Route**: ứng dụng định tuyến bằng `@solidjs/router` 2 (`createRouter` trong `apps/ott/src/router.tsx`), mỗi màn hình một route dưới base của bản build: `/`, `/home`, `/movies`, `/series`, `/search`, `/settings`, `/title/:id`, `/watch/:id/:episode?` và `/message/:kind`. Nút Back và Forward của trình duyệt đều chạy, và đường dẫn tới một màn hình có thể chia sẻ hoặc tải lại. Sân khấu là một canvas, không có thẻ link nào, nên màn hình chuyển bằng `navigate` của router, qua ba hàm: `push` mở một màn hình đè lên màn hiện tại (thêm một mục lịch sử), `showSection` hiện một mục của thanh trên thay cho màn hiện tại, và `back` để quay lại.
- **Back**: một bộ xử lý phím ở gốc ứng dụng biến Escape và Backspace thành Back, trừ khi một block đã xử lý phím đó. Khi ứng dụng đã thêm mục lịch sử, Back chính là Back của trình duyệt. Ở mục lịch sử mà ứng dụng được mở (một đường dẫn được chia sẻ hoặc dấu trang), Back mở màn hình cha thay cho màn hiện tại, do `info.parent` của route chỉ ra: trình phát về trang phim, trang phim về Trang chủ. Ở Trang chủ và màn hồ sơ, Back không làm gì.
- **Tiêu điểm**: mỗi màn hình khi mount đặt `autofocus` vào điều khiển đầu tiên; thanh trên và nội dung nằm trong một `List` dọc, nên Lên và Xuống chuyển giữa hai phần. Khi quay lại một màn hình, tiêu điểm trở về đúng điều khiển đã giữ nó, ví dụ thẻ phim bạn vừa mở trong một hàng, đã ở đúng chỗ ngay khung hình đầu tiên, không có hoạt ảnh cuộn hay tiêu điểm (bộ nhớ tiêu điểm của `@tv-ui/app`, xem [Ứng dụng mới](/docs/new-app)).
- **Dữ liệu** là giả: tên phim, nội dung và tên người đều hư cấu, ảnh là ảnh minh họa từ Lorem Picsum, dùng miễn phí theo Unsplash License. Không có thương hiệu hay logo thật. Home có 24 tựa phim với ảnh riêng; Movies, Series và Search có 112 tựa (56 phim lẻ và 56 phim bộ, tám hàng bảy cột ở 1920×1080), phần còn lại được ghép từ hai danh sách từ và mỗi tựa dùng ảnh của một trong 24 tựa kia, nên trình duyệt không tải thêm ảnh nào cho chúng.
- **Trình phát**: video là giả lập; các nút điều khiển ẩn sau ba giây không bấm phím và hiện lại khi bấm bất kỳ phím nào.

## Chuột và máy tính

- **Chuột và phím** luôn khớp nhau: di chuột đưa ứng dụng vào chế độ con trỏ, trong đó trỏ vào một mục làm màu nền của nó đổi nhẹ trong khi vòng focus ở yên chỗ các phím để lại, và nhấp là chuyển focus và nhấn; một phím mũi tên đưa về chế độ phím, ẩn con trỏ và đi tiếp từ focus. Chế độ nằm ở `<html data-input="pointer|key">`.
- **Con trỏ chuột**: như trên một trang web, con trỏ là `pointer` trên những gì click sẽ bấm (thẻ, nút, tab, công tắc, các thanh cuộn), `grab` trên phần còn lại của một danh sách kéo được (màn hình, một hàng phim, một lưới), `grabbing` khi đang kéo, và mũi tên mặc định ở những chỗ khác. Kit đặt nó trên canvas; CSS trang của `@tv-ui/app` ẩn nó trong chế độ phím bằng `cursor: none !important`.
- **Cuộn**: ứng dụng phủ kín cửa sổ như một ứng dụng gốc, và trang của trình duyệt không bao giờ cuộn: stage co giãn theo cửa sổ, phía nào cửa sổ còn dư thì stage rộng (hoặc cao) thêm, và canvas phủ đúng cửa sổ. Mọi thứ cuộn bên trong canvas: con lăn và trackpad cuộn thứ nằm dưới con trỏ, còn focus đứng yên. Sau đó một phím mũi tên đi một bước từ focus khi hàng của nó vẫn còn hiện, kể cả khi chuột đã cuộn thẻ của nó ra khỏi hàng: Right tới thẻ kế bên, và hàng cuộn thẻ đó vào tầm nhìn. Hàm khởi động của ứng dụng thêm `nearestVisible` của adapter theo mặc định, nên Down vào một hàng phim đã bị cuộn ngang sẽ rơi vào một thẻ đang hiện, gần focus nhất, không có gì cuộn ngược lại. Và khi chuột hay ngón tay đã cuộn màn hình khiến hàng có focus bị khuất, phím mũi tên kế tiếp focus một hàng đang hiện trọn vẹn, gần hàng cũ nhất (hàng đầu tiên ở trên cùng khi hàng cũ ở phía trên, hàng cuối cùng ở dưới cùng khi nó ở phía dưới), trong cột của focus trên Movies và Series, và màn hình không nhảy ngược lại. Một hàng không có thẻ nào hiện trọn vẹn vẫn nhận thẻ nó còn nhớ, được cuộn về đúng chỗ. Khi chuột hay ngón tay đang được dùng, viền focus ẩn đi (`focusVisible` của adapter), và phím kế tiếp hiện lại nó ở chỗ phím đi tới; hover vẫn giữ dáng của nó.
- **Mọi màn hình đều cuộn được**: ứng dụng đưa thanh cuộn của mình một lần, làm thanh mặc định của `ScrollBarProvider` (trong khung của `@tv-ui/app`), và list của mọi block vẽ nó ([Mọi màn hình cuộn được theo mặc định](/components/scroll-bar#mọi-màn-hình-cuộn-được-theo-mặc-định)): Home, Movies, Series, Search và Settings cuộn như một trang dưới thanh menu, trang của một tựa phim cuộn trên ảnh nền, và kết quả tìm kiếm cuộn bên cạnh bàn phím, bằng con lăn, thanh cuộn, kéo và vuốt, mỗi khi chúng cao hơn cửa sổ. Màn hình vừa khung thì không xê dịch. Khi cuộn tới cuối, mọi trang giữ dưới hàng cuối khoảng lề bằng hai bên (64), bằng phím hay con trỏ đều như nhau.
- **Cảm ứng**: mọi thiết bị có màn hình cảm ứng (`hasTouch` từ `@tv-ui/app`: số điểm chạm hoặc một con trỏ thô, không bao giờ dựa vào user agent hay kích thước cửa sổ) đều nhận `touch` của adapter: điện thoại, máy tính bảng, và laptop có cả chuột lẫn màn hình cảm ứng, nơi chuột và ngón tay dùng xen kẽ được mà không cần tải lại. Một cú vuốt cuộn list bên dưới và trôi tiếp.
- **Bố cục**: mọi màn hình dàn theo kích thước của stage (`stage` từ `@tv-ui/app`), nên trên cửa sổ rộng (21:9) hoặc cao, ảnh nền, hero, trình phát và thanh menu chạm tới mọi cạnh, các hàng phim chạy tới cạnh phải, và lưới của Movies, Series và Search thêm cột (thẻ không nhỏ hơn kích thước gốc) rồi nới thẻ một chút để các cột lấp đầy bề rộng giữa hai lề: khoảng trống bên trái cột đầu bằng bên phải cột cuối, ở mọi kích thước cửa sổ. Movies và Series cuộn như một trang, giống Home: các hàng của lưới nằm trong list của màn hình (`CardGrid flat`), nên thanh menu và tiêu đề cuộn đi cùng chúng, dưới một thanh cuộn của trang. Các lưới chỉ tạo những hàng ở gần vùng nhìn ([Các hàng được tạo gần vùng nhìn](/blocks/grid#rows-made-near-the-view)): trên TV, Movies giữ khoảng 210 đến 270 node thay vì 490, và khi quay lại một màn hình, focus về đúng thẻ trước đó, hàng của nó được tạo lại và cuộn vào tầm nhìn. Chữ giữ cỡ của theme, và vùng an toàn vẫn là `spacing.xl` (64) mỗi bên. Ở 1920×1080 các màn hình y hệt trên TV.
- **Trình phát**: nhấp hoặc kéo trên thanh thời gian để tua, qua [`pointerSeek`](/blocks/player-controls#mouse-and-pointer) (tùy chọn); di chuột làm hiện các nút điều khiển.
- Đổi kích thước cửa sổ sẽ tải lại trang, để dựng stage theo kích thước mới: renderer cố định kích thước khi khởi động. TV không bao giờ đổi kích thước nên không tốn gì cho việc này.

## Xuất bản

Trang tài liệu xuất bản ứng dụng cùng với nó: [thư viện ứng dụng](/apps) của trang liệt kê ứng dụng, trang giới thiệu ở `/apps/ott`, và bản build ở `/apps/ott/preview/`. Trang được phục vụ tại `vie-stack.github.io/tv-ui`, nên ứng dụng ở https://vie-stack.github.io/tv-ui/apps/ott/preview/. Trang chủ của tổ chức tại `vie-stack.github.io` liệt kê mọi dự án vie-stack, và thư viện tại https://vie-stack.github.io/apps liệt kê ứng dụng của chúng; nó chuyển các địa chỉ cũ `/apps/ott` và `/apps/ott/preview/` về ứng dụng ở đây. Một lần build làm cả hai, như workflow Pages chạy:

```sh
# Build trang và ứng dụng
BASE_PATH=/tv-ui \
  pnpm --filter "website..." build
```

- Website phụ thuộc vào package `ott`, nên bản build làm ứng dụng trước. `apps/ott/vite.config.js` đọc cùng `BASE_PATH` và build ứng dụng cho `<base>/apps/ott/preview/`. `OTT_BASE` đặt một đường dẫn khác. Không có cả hai, ứng dụng dùng URL tương đối và chạy từ bất kỳ thư mục nào.
- Bản build của trang chép `apps/ott/dist` vào `website/dist/apps/ott/preview/`. Nó dừng lại nếu ứng dụng được build cho một đường dẫn khác.
- Host tĩnh không có file ở URL của một màn hình, như `/apps/ott/preview/title/northern-line`. GitHub Pages trả về `404.html` của trang ở đó, và trang này đưa trình duyệt về ứng dụng với `?route=title/northern-line`. Ứng dụng đặt lại URL trước khi router đọc nó, nên router mở đúng màn hình đó.
