#!/bin/bash
# Убиваем старые процессы
fuser -k 3000/tcp 5000/tcp
# Запускаем сервер и клиент одновременно
# Используем специальный флаг для поддержки модулей в TypeScript
npx concurrently   "NODE_OPTIONS='--loader ts-node/esm --no-warnings' npx ts-node server/index.ts"   "cd client && npx vite --port 3000 --host"
