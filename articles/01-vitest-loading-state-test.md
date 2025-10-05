# VitestでAPI通信の間のローディング状態をうまいことテストするには？

## 問題の背景

ReactアプリケーションでAPI通信を行う際、ローディング状態を適切にテストしたい場面があります。しかし、非同期処理を含むコンポーネントのテストは複雑になりがちです。

## 実際のコード例

### App.tsx（テスト対象のコンポーネント）

```typescript
import { getTasks } from "./API"
import { useState, useEffect } from 'react'

type Task = {
  id: number,
  title: string,
  description: string,
  completed: boolean,
  createdAt: string,
  updatedAt: string,
}

const App = () => {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const fetchedTasks = await getTasks()
        setTasks(fetchedTasks)
      } catch (err) {
        setError(err as Error)
      } finally {
        setLoading(false)
      }
    }
    fetchTasks()
  }, [])

  if (loading) return <h1>Loading tasks...</h1>
  if (error) return <h1>Error: {error.message}</h1>

  return (
    <>
    <div style={{marginLeft: '200px', marginTop: '0px'}}>
      {tasks.map((task) => (
        <div key={task.id}>
          <h2>{task.title}</h2>
          <p>{task.description}</p>
        </div>
      ))}
    </div>
    </>
  )
}
export default App;
```

### API/index.ts（APIクライアント）

```typescript
const API_BASE_URL = 'http://localhost:3000';

const getTasks = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/tasks`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching tasks:', error);
    throw error;
  }
};

export { getTasks };
```

## 問題：ローディング状態をテストする難しさ

### 通常のテストでは失敗する

```typescript
// ❌ これではローディング状態をテストできない
it('ローディング状態をテスト', () => {
  render(<App />);
  expect(screen.getByText('Loading tasks...')).toBeInTheDocument();
});
```

**問題点**:
1. `getTasks()`がすぐに完了してしまう
2. `setLoading(false)`が実行される
3. 「Loading tasks...」が消えてしまう
4. テスト実行時にはもうローディング画面がない

## 解決方法：モック化による制御

### 1. APIをモック化

```typescript
// APIをモック化
vi.mock('../../API', () => ({
  getTasks: vi.fn()
}));

import { getTasks } from '../../API';
```

### 2. 永続的にpending状態にする

```typescript
it('ローディング状態が正しく表示される', () => {
  // 永続的にpending状態にしてローディングを確認
  (getTasks as any).mockImplementation(() => new Promise(() => {}));
  
  render(<App />);
  expect(screen.getByText('Loading tasks...')).toBeInTheDocument();
});
```

## なぜこの方法が有効なのか？

### 状態遷移の理解

```typescript
// 初期状態
const [loading, setLoading] = useState(true)  // loading = true

// useEffectで
const fetchTasks = async () => {
  try {
    const fetchedTasks = await getTasks()  // ← ここでAPIを呼ぶ
    setTasks(fetchedTasks)                 // 成功時: タスクを設定
  } catch (err) {
    setError(err)                          // エラー時: エラーを設定
  } finally {
    setLoading(false)                      // 必ず: loading = false
  }
}

// レンダリング
if (loading) return <h1>Loading tasks...</h1>  // loading = true の時
```

### モック化の効果

```typescript
// ✅ 永続的にpending状態にする場合
(getTasks as any).mockImplementation(() => new Promise(() => {}));

// 流れ:
// 1. render(<App />) 実行
// 2. useEffect 実行
// 3. getTasks() 永続的にpending状態
// 4. setLoading(false) 実行されない
// 5. 「Loading tasks...」が表示され続ける
// 6. テストで確認可能！
```

## 他のモックパターン

### 成功時のテスト

```typescript
it('タスクが正常に表示される', async () => {
  const mockTasks = [
    {id: 1, title: 'タスク1', description: '説明1'},
    {id: 2, title: 'タスク2', description: '説明2'}
  ];
  
  (getTasks as any).mockResolvedValue(mockTasks);
  
  render(<App />);
  
  await waitFor(() => {
    expect(screen.getByText('タスク1')).toBeInTheDocument();
    expect(screen.getByText('タスク2')).toBeInTheDocument();
  });
});
```

### エラー時のテスト

```typescript
it('エラー状態が正しく表示される', async () => {
  const errorMessage = 'API Error';
  (getTasks as any).mockRejectedValue(new Error(errorMessage));
  
  render(<App />);
  
  await waitFor(() => {
    expect(screen.getByText(`Error: ${errorMessage}`)).toBeInTheDocument();
  });
});
```

## 完全なテストコード

```typescript
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import App from '../../App';

// APIをモック化
vi.mock('../../API', () => ({
  getTasks: vi.fn()
}));

import { getTasks } from '../../API';

describe('Appコンポーネントのテスト', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('ローディング状態が正しく表示される', () => {
    // 永続的にpending状態にしてローディングを確認
    (getTasks as any).mockImplementation(() => new Promise(() => {}));
    
    render(<App />);
    expect(screen.getByText('Loading tasks...')).toBeInTheDocument();
  });

  it('タスクが正常に表示される', async () => {
    const mockTasks = [
      {id: 1, title: 'タスク1', description: '説明1'},
      {id: 2, title: 'タスク2', description: '説明2'}
    ];
    
    (getTasks as any).mockResolvedValue(mockTasks);
    
    render(<App />);
    
    await waitFor(() => {
      expect(screen.getByText('タスク1')).toBeInTheDocument();
      expect(screen.getByText('タスク2')).toBeInTheDocument();
    });
  });

  it('エラー状態が正しく表示される', async () => {
    const errorMessage = 'API Error';
    (getTasks as any).mockRejectedValue(new Error(errorMessage));
    
    render(<App />);
    
    await waitFor(() => {
      expect(screen.getByText(`Error: ${errorMessage}`)).toBeInTheDocument();
    });
  });
});
```

## まとめ

ローディング状態をテストするには：

1. **APIをモック化**して外部依存を排除
2. **永続的にpending状態**にしてローディング画面を維持
3. **waitFor()**で非同期処理の完了を待つ
4. **各状態（ローディング、成功、エラー）**を個別にテスト

これにより、非同期処理を含むコンポーネントのローディング状態を確実にテストできます。
