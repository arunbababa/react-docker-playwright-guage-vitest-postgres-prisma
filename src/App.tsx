// これtask関連のフォルダはそこでまとめた方がいいんだろうな
import { getTasks } from "./API/getTasks"
import { deleteTask } from "./API/deleteTask"
import { editTask } from "./API/editTask"
import { createTask } from "./API/createTask"

import { useState, useEffect } from 'react'

type Task = {
  id: number,
  title: string,
  description: string,
  completed: boolean,
  createdAt: string,
  updatedAt: string,
}

type addTask = {
  title: string,
  description: string,
}

type editTask = {
  title: string,
  description: string,
}

const App = () => {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<Error | null>(null)
  const [wouldAddedTask, setWouldAddedTask] = useState<addTask>({
    title: '',
    description: '',
  })
  const [wouldEditedTask, setWouldEditedTask] = useState<editTask>({
    title: "", // ここで初期化できるといいよねぇ
    description: "",
  })
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null)

  const handleDeleteTask = async (id: number) => {
    try {
      await deleteTask(id)
      // 削除後にタスク一覧を再取得
      const updatedTasks = await getTasks()
      setTasks(updatedTasks)
    } catch (err) {
      console.error('Error deleting task:', err)
      setError(err as Error)
    }
  }

  const handleCreateTask = async () => {
    if (wouldAddedTask.title === '' || wouldAddedTask.description === '') {
      alert('タスクのタイトルと説明を入力してください')
      return
    }
    try {
      await createTask(wouldAddedTask.title, wouldAddedTask.description)
      const updatedTasks = await getTasks()
      setTasks(updatedTasks)
    } catch (err) {
      console.error('Error creating task:', err)
      setError(err as Error)
    } finally {
      setWouldAddedTask({
        title: '',
        description: '',
      })
    }
  }

  const handleEditToggle = (id: number) => {
    // 既に編集中の場合はアラートを表示
    if (editingTaskId !== null && editingTaskId !== id) {
      alert('他のタスクを編集中です。先に編集を完了またはキャンセルしてください。')
      return
    }
    
    if (editingTaskId === id) {
      // 同じタスクの編集を終了
      setEditingTaskId(null)
    } else {
      // 新しいタスクの編集を開始
      setEditingTaskId(id)
      setWouldEditedTask({
        title: tasks.find((task) => task.id === id)?.title || '',
        description: tasks.find((task) => task.id === id)?.description || '',
      })
    }
  }

  const handleCancelEdit = () => {
    setEditingTaskId(null)
  }

  const handleEdittask = async (id: number, title: string, description: string) => {
    try {
      await editTask(id, title, description)
      const updatedTasks = await getTasks()
      setTasks(updatedTasks)
    } catch (err) {
      console.error('Error editing task:', err)
      setError(err as Error)
    } finally {
      // 編集完了時に編集モードを終了
      setEditingTaskId(null)
    }
  }
  // TODO　マジで簡単にtailwindでcss追加しよう今後

  // これなくしたい fetchでのデータ取得をなくす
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
    {/* 中央寄せ */}
    <div style={{marginLeft: '200px'}}>
      <div style={{display: 'flex', gap: '10px', marginTop: '10px', marginBottom: '10px'}}>
        <button id="addTaskButton" name="タスクを追加する" onClick={() => handleCreateTask()}>タスクを追加する</button>
        <input type="text" value={wouldAddedTask.title} onChange={(e) => setWouldAddedTask({ ...wouldAddedTask, title: e.target.value })} placeholder="タスクのタイトル"/>
        <input type="text" value={wouldAddedTask.description} onChange={(e) => setWouldAddedTask({ ...wouldAddedTask, description: e.target.value })} placeholder="タスクの説明"/>
      </div>
        {/* 編集用のUI - 編集中のみ表示 */}
        {editingTaskId && (
          <div>
            <span>編集中:</span>
            <input type="text" value={wouldEditedTask.title} onChange={(e) => setWouldEditedTask({ ...wouldEditedTask, title: e.target.value })} placeholder="タイトル"/>
            <input type="text" value={wouldEditedTask.description} onChange={(e) => setWouldEditedTask({ ...wouldEditedTask, description: e.target.value })} placeholder="説明"/>
            <button onClick={() => handleEdittask(editingTaskId, wouldEditedTask.title, wouldEditedTask.description)}>保存</button>
            <button onClick={handleCancelEdit}>キャンセル</button>
          </div>
        )}
      {tasks.map((task) => (
        <div key={task.id} style={{display: 'flex', gap: '10px', marginTop: '10px'}}>
          <h3>{task.title}</h3>
          <p>{task.description}</p>
          {/* すぐに完了コンポーネントも作れ */}
          {/* <button onClick={() => handleDeleteTask(task.id)}>完了</button> */}
          <button onClick={() => handleDeleteTask(task.id)}>削除</button>
          <button 
            onClick={() => handleEditToggle(task.id)}
          >
            {editingTaskId === task.id ? '編集中' : '編集'}
          </button>
        </div>
      ))}
    </div>
    </>
  )
}
export default App;
