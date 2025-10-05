import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest'; // これないとマッチャー系関数使えないね toBeInTheDocumentとかtoHaveTextContentとか
import App from '../../App';

// API関数をモック化
vi.mock('../../API/getTasks', () => ({
  getTasks: vi.fn()
}));

vi.mock('../../API/createTask', () => ({
  createTask: vi.fn()
}));

vi.mock('../../API/deleteTask', () => ({
  deleteTask: vi.fn()
}));

vi.mock('../../API/editTask', () => ({
  editTask: vi.fn()
}));

import { getTasks } from '../../API/getTasks';
import { createTask } from '../../API/createTask';
import { deleteTask } from '../../API/deleteTask';
import { editTask } from '../../API/editTask';

test.skip('記事下書き用いろんなテスト', () => {

  // APIをモック化
  vi.mock('../../API', () => ({
    getTasks: vi.fn()
  }));

  it('Appコンポーネントがレンダリングされる', () => {
    // 最小限のモックでエラーを防ぐ
    (getTasks as any).mockResolvedValue([]);
    
    render(<App />);
    // レンダリングできればOK（何もテストしない）
  });

  it('ローディング状態がawaitテストタスク正しく表示される', () => {
    // 永続的にpending状態にしてローディングを確認
    (getTasks as any).mockImplementation(() => new Promise(() => {}));
    
    render(<App />);
    expect(screen.getByText('Loading tasks...')).toBeInTheDocument();
  });

  it('DB接続テスト - タスク1が表示されるか確認', async () => {
    // モックを無効化して実際のAPIを呼ぶ
    vi.mocked(getTasks).mockRestore();
    
    render(<App />);
    
    // タスク1が表示されるまで待機（DBからデータが取得できるかテスト）
    await waitFor(() => {
      expect(screen.getByText('タスク1')).toBeInTheDocument();
    }, { timeout: 5000 });
  });

  it('awaitなしでタスクが正常に表示される', () => {
    // モックを無効化して実際のAPIを呼ぶ
    vi.mocked(getTasks).mockRestore();
    
    render(<App />);
    
    // awaitなし - 即座にローディング状態を確認
    expect(screen.getByText('Loading tasks...')).toBeInTheDocument();
  });
});

// タスク作成のテスト
describe('タスク作成機能', () => {
  beforeEach(() => {
    // 各テスト前にモックをクリア
    vi.clearAllMocks();
    
    // 各テスト前にAPIをモック化
    vi.mocked(getTasks).mockResolvedValue([
      { id: 1, title: '既存タスク1', description: '説明1', completed: false, createdAt: '2024-01-01', updatedAt: '2024-01-01' }
    ]);
    vi.mocked(createTask).mockResolvedValue(true);
  });

  afterAll(() => {
    vi.clearAllMocks();
  });

  it('タスク作成ボタンをクリックしてタスクが追加される', async () => {
    render(<App />);
    
    // 初期状態で既存タスクが表示される
    await waitFor(() => {
      expect(screen.getByText('既存タスク1')).toBeInTheDocument();
    });

    // 新しいタスクの入力
    const titleInput = screen.getByPlaceholderText('タスクのタイトル');
    const descriptionInput = screen.getByPlaceholderText('タスクの説明');
    
    fireEvent.change(titleInput, { target: { value: '新しいタスク' } });
    fireEvent.change(descriptionInput, { target: { value: '新しい説明' } });

    // タスク追加ボタンをクリック
    const addButton = screen.getByRole('button', { name: 'タスクを追加する' });
    fireEvent.click(addButton);

    // createTaskが呼ばれることを確認
    expect(createTask).toHaveBeenCalledWith('新しいタスク', '新しい説明');
    
    // 入力フィールドがクリアされることを確認 これないと落ちるawaitね
    await waitFor(() => {
      expect(titleInput).toHaveValue('');
      expect(descriptionInput).toHaveValue('');
    })
  });

  it('タイトルまたは説明が空の場合、タスク追加APIが呼ばれていないことを確認する', async () => {
    render(<App />);
    
    // ローディングが完了するまで待つ
    await waitFor(() => {
      expect(screen.getByText('既存タスク1')).toBeInTheDocument();
    });
    
    // 空のタイトルでタスク追加を試行
    const addButton = screen.getByText('タスクを追加する');
    fireEvent.click(addButton);

    // createTaskが呼ばれないことを確認
    expect(createTask).toHaveBeenCalledTimes(0);
  });
});

// タスク削除のテスト
describe('タスク削除機能', () => {
  beforeEach(() => {
    // 各テスト前にモックをクリア
    vi.clearAllMocks();
    
    vi.mocked(getTasks).mockResolvedValue([
      { id: 1, title: 'タスク1', description: '説明1', completed: false, createdAt: '2024-01-01', updatedAt: '2024-01-01' },
      { id: 2, title: 'タスク2', description: '説明2', completed: false, createdAt: '2024-01-02', updatedAt: '2024-01-02' }
    ]);
    vi.mocked(deleteTask).mockResolvedValue(true);
  });

  afterAll(() => {
    vi.clearAllMocks();
  });

  it('削除ボタンをクリックしてAPIが呼ばれる', async () => {
    render(<App />);
    
    await waitFor(() => {
      expect(screen.getAllByText('削除'));
    })

    // 最初のタスクの削除ボタンをクリック
    const deleteButtons = screen.getAllByText('削除');
    fireEvent.click(deleteButtons[0]);

    // deleteTaskが正しいIDで呼ばれることを確認
    expect(deleteTask).toHaveBeenCalledWith(1);
    
    // 削除後にgetTasksが再呼び出されることを確認
    await waitFor(() => {
      expect(getTasks).toHaveBeenCalledTimes(2);
    });
  });
});

// タスク編集のテスト
describe('タスク編集機能', () => {
  beforeEach(() => {
    // 各テスト前にモックをクリア
    vi.clearAllMocks();
    
    vi.mocked(getTasks).mockResolvedValue([
      { id: 1, title: '編集前タイトル', description: '編集前説明', completed: false, createdAt: '2024-01-01', updatedAt: '2024-01-01' }
    ]);
    vi.mocked(editTask).mockResolvedValue(true);
  });

  afterAll(() => {
    vi.clearAllMocks();
  });

  it('編集ボタンをクリックして編集モードになる', async () => {
    render(<App />);
    
    await waitFor(() => {
      expect(screen.getByText('編集')).toBeInTheDocument();
    })

    // 編集ボタンをクリック これgetTaskのresolveValueが1個だから許されているだけだな
    const editButton = screen.getByText('編集');
    fireEvent.click(editButton);

    // 編集UIが表示されることを確認
    expect(screen.getByText('編集中:')).toBeInTheDocument();
    expect(screen.getByDisplayValue('編集前タイトル')).toBeInTheDocument();
    expect(screen.getByDisplayValue('編集前説明')).toBeInTheDocument();
    expect(screen.getByText('保存')).toBeInTheDocument();
    expect(screen.getByText('キャンセル')).toBeInTheDocument();
  });

  
  it('編集内容を変更して保存する', async () => {
    render(<App />);

    // 編集モードに入る
    await waitFor(() => {
      expect(screen.getByText('編集')).toBeInTheDocument();
    })

    const editButton = screen.getByText('編集');
    fireEvent.click(editButton);

    // 編集内容を変更
    const titleEditInput = screen.getByDisplayValue('編集前タイトル');
    const descriptionEditInput = screen.getByDisplayValue('編集前説明');
    
    fireEvent.change(titleEditInput, { target: { value: '編集後タイトル' } });
    fireEvent.change(descriptionEditInput, { target: { value: '編集後説明' } });

    // 保存ボタンをクリック
    const saveButton = screen.getByText('保存');
    fireEvent.click(saveButton);

    // editTaskが正しい引数で呼ばれることを確認
    expect(editTask).toHaveBeenCalledWith(1, '編集後タイトル', '編集後説明');
  });

  it('キャンセルボタンで編集モードが終了する', async () => {
    render(<App />);
    
    await waitFor(() => {
      expect(screen.getByText('編集')).toBeInTheDocument();
    })

    // 編集モードに入る
    const editButton = screen.getByText('編集');
    fireEvent.click(editButton);

    // 編集UIが表示されることを確認
    expect(screen.getByText('編集中:')).toBeInTheDocument();

    // キャンセルボタンをクリック
    const cancelButton = screen.getByText('キャンセル');
    fireEvent.click(cancelButton);

    // 編集UIが消えることを確認
    expect(screen.queryByText('編集中:')).not.toBeInTheDocument();
  });
});

// メモ　何番目のrole選ぶの？のところは現在の要素数の中からランダムに選んでももらうようにしよう　ランダムの方がいいねテスト的に
// 後なんか出てるエラー呼んでください、あなおった　アーたまに出るsetLoadingのところだね　調べろ