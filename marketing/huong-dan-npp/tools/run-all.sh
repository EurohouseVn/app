#!/bin/bash
# Quay lại toàn bộ clip và ảnh chú thích web NPP. Chạy: bash run-all.sh
export MSYS_NO_PATHCONV=1
cd "$(dirname "$0")"
set -e
bash free-npp.sh
for s in s01-login s02-tongquan s03-coso s04-giamau s05-taodon; do node $s.mjs | tail -1; done
node mk-order2.mjs 1 | tail -1
for s in s06-donhang s07-kho s08-kinh s09-quet s10-baogia s11-congno s12-hoadon s13-baocao; do node $s.mjs | tail -2; done
echo ALL-DONE
