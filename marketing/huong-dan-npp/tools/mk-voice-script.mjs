import fs from 'node:fs';
import { CHAPTERS } from './content.mjs';
const out = [{ id: 'intro', text: 'Xin chào anh chị. Đây là hướng dẫn sử dụng trang web quản lý dành cho nhà phân phối Eurohouse, từ cách đăng nhập đến xử lý đơn hàng, kho, công nợ và hoá đơn. Mời anh chị cùng xem.' }];
CHAPTERS.forEach((c, ci) => {
  out.push({ id: `ch${ci + 1}`, text: `Phần ${ci + 1}. ${c.title}.` });
  c.parts.forEach((p, pi) => { if (!p.skipVideo) out.push({ id: `p${ci + 1}-${pi + 1}`, text: p.say }); });
});
out.push({ id: 'outro', text: 'Vậy là anh chị đã nắm các thao tác chính của trang quản lý nhà phân phối Eurohouse. Nếu cần hỗ trợ thêm, hãy liên hệ Eurohouse hoặc người phụ trách khu vực của anh chị. Chúc anh chị làm việc hiệu quả.' });
fs.writeFileSync('../voice-script.json', JSON.stringify(out, null, 1)); console.log(out.length, 'lời đọc');
