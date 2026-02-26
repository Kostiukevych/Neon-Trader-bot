import fs from 'fs'
import path from 'path'

console.log('📦 Building project...')

// Создаем папку dist если её нет
if (!fs.existsSync('dist')) {
    fs.mkdirSync('dist', { recursive: true })
}
if (!fs.existsSync('dist/public')) {
    fs.mkdirSync('dist/public', { recursive: true })
}

// Копируем index.html
if (fs.existsSync('client/index.html')) {
    fs.copyFileSync('client/index.html', 'dist/public/index.html')
    console.log('✅ Copied index.html')
} else {
    console.error('❌ client/index.html not found!')
    process.exit(1)
}

// Копируем server файл (сборка сервера)
import { build } from 'esbuild'

await build({
    entryPoints: ['server/index.ts'],
    bundle: true,
    platform: 'node',
    target: 'node20',
    format: 'esm',
    outfile: 'dist/index.js',
    external: ['express', 'ws', 'fs', 'path', 'url'],
})

console.log('✅ Built server')
console.log('\n🚀 Build complete!')