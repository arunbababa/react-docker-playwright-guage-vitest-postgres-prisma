# Vitestでtear downエラーが出たらどうする？原因は？

## エラーの詳細

```
This error was caught after test environment was torn down. Make sure to cancel any running tasks before test finishes:
- cancel timeouts using clearTimeout and clearInterval
- wait for promises to resolve using the await keyword
```

**翻訳**: 「テスト環境が破棄された後にエラーが発生しました。テスト終了前に実行中のタスクをキャンセルしてください」

## 問題の背景

ReactアプリケーションでAPI通信を含むコンポーネントをテストする際、このエラーが発生することがあります。特に`useEffect`内で非同期処理を行うコンポーネントでよく見られます。

## 実際のコード例

### App.tsx（問題のあるコンポーネント）

```typescript
import { getTasks } from "./API"
import { useState, useEffect } from 'react'

const App = () => {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const fetchedTasks = await getTasks()  // ← 非同期処理
        setTasks(fetchedTasks)
      } catch (err) {
        setError(err)
      } finally {
        setLoading(false)  // ← ここでエラーが発生
      }
    }
    fetchTasks()
  }, [])

  if (loading) return <h1>Loading tasks...</h1>
  if (error) return <h1>Error: {error.message}</h1>

  return (
    <div>
      {tasks.map((task) => (
        <div key={task.id}>
          <h2>{task.title}</h2>
          <p>{task.description}</p>
        </div>
      ))}
    </div>
  )
}
```

### 問題のあるテスト

```typescript
// ❌ これがエラーの原因
it('renders heading 1', () => {
  render(<App />);
  // 何もテストしていない
});
```

## エラーが発生する流れ

### 1. テスト実行開始
```typescript
it('renders heading 1', () => {
  render(<App />);  // ← ここでAppコンポーネントがレンダリング
  // テストはここで終了
});
```

### 2. useEffectの非同期処理が開始
```typescript
useEffect(() => {
  const fetchTasks = async () => {
    try {
      const fetchedTasks = await getTasks()  // ← 非同期でAPIを呼ぶ
      setTasks(fetchedTasks)
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)  // ← まだ実行されていない
    }
  }
  fetchTasks()
}, [])
```

### 3. テストが終了
- テスト関数が完了
- テスト環境が破棄される

### 4. 非同期処理が完了
```typescript
// テスト終了後に実行される
setLoading(false)  // ← エラー！テスト環境はもう存在しない
```

## 解決方法

### 方法1: APIをモック化する（推奨）

```typescript
// APIをモック化
vi.mock('../../API', () => ({
  getTasks: vi.fn()
}));

import { getTasks } from '../../API';

it('Appコンポーネントがレンダリングされる', () => {
  // 最小限のモックでエラーを防ぐ
  (getTasks as any).mockResolvedValue([]);
  
  render(<App />);
  // レンダリングできればOK
});
```

### 方法2: 非同期処理を待つ

```typescript
import { waitFor } from '@testing-library/react';

it('タスクが表示される', async () => {
  (getTasks as any).mockResolvedValue([{id: 1, title: 'テスト'}]);

  render(<App />);
  
  // 非同期処理の完了を待つ
  await waitFor(() => {
    expect(screen.getByText('テスト')).toBeInTheDocument();
  });
});
```

### 方法3: 永続的にpending状態にする

```typescript
it('ローディング状態をテスト', () => {
  // 永続的にpending状態にしてローディングを確認
  (getTasks as any).mockImplementation(() => new Promise(() => {}));
  
  render(<App />);
  expect(screen.getByText('Loading tasks...')).toBeInTheDocument();
});
```

## 完全な解決例

### 修正前（エラーが発生）

```typescript
// ❌ エラーが発生するテスト
it('renders heading 1', () => {
  render(<App />);
  // 何もテストしていない
});
```

### 修正後（エラーが解消）

```typescript
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import App from '../../App';

// APIをモック化
vi.mock('../../API', () => ({
  getTasks: vi.fn()
}));

import { getTasks } from '../../API';

describe('Appコンポーネントのテスト', () => {
  it('Appコンポーネントがレンダリングされる', () => {
    // 最小限のモックでエラーを防ぐ
    (getTasks as any).mockResolvedValue([]);
    
    render(<App />);
    // レンダリングできればOK（何もテストしない）
  });

  it('ローディング状態が正しく表示される', () => {
    // 永続的にpending状態にしてローディングを確認
    (getTasks as any).mockImplementation(() => new Promise(() => {}));
    
    render(<App />);
    expect(screen.getByText('Loading tasks...')).toBeInTheDocument();
  });
});
```

## なぜモック化が有効なのか？

### 問題の根本原因
- **非同期処理**がテスト終了後に実行される
- **テスト環境**が破棄された後に状態更新が発生
- **外部依存**（API）がテストの制御外

### モック化の効果
- **同期処理**に変換される
- **テスト環境内**で完結する
- **外部依存**を排除する

## 他の解決方法

### cleanup関数を使用

```typescript
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
});
```

### タイムアウトを設定

```typescript
it('テスト', async () => {
  render(<App />);
  
  // タイムアウトを設定
  await waitFor(() => {
    expect(screen.getByText('期待する内容')).toBeInTheDocument();
  }, { timeout: 5000 });
});
```

## まとめ

tear downエラーの解決方法：

1. **APIをモック化**して外部依存を排除
2. **非同期処理を待つ**（`waitFor()`使用）
3. **永続的にpending状態**にしてローディングをテスト
4. **cleanup関数**でテスト後の処理を適切に管理

**最も効果的な解決方法は、APIをモック化することです。**これにより、テストが外部に依存せず、安定して実行できるようになります。
