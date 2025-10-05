/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    globals: true, // これでvitestが提供するAPIをglobalで利用できるようにする→テストコードでテスト関数のimportいらなくなる　なおtsの場合はtsconfigらへんでそのAPIたちの型を与える必要がある
    environment: 'jsdom', // テスト環境をjsdomにする nodeだとブラウザテストできない、したいのはコンポーネントのブラウザテストですもの
    setupFiles: ['./src/tests/unit/App.test.tsx'], // んーこれ詳細にテストパス渡さないと駄目なんか？ディレクトリじゃいけないんか？なんかエラー出るんあ
  },
})
