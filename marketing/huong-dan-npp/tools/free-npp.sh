#!/bin/bash
# Giải phóng chỗ đăng nhập của NPP demo (mỗi NPP chỉ được 2 máy tính cùng lúc).
/e/LELOIGLOBAL_CODEX/pg/pgsql/bin/psql.exe -h 127.0.0.1 -p 55433 -U euro_dev -d eurohouse_demo -At -c "update \"NppDeviceSession\" set \"revokedAt\"=now() where \"revokedAt\" is null;" >/dev/null
