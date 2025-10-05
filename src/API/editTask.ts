// src/API/deleteTask.ts
// API calls to Express server

const API_BASE_URL = 'http://localhost:3000';

// エラーハンドリング要修正
const editTask = async (id: number, title: string, description: string) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/tasks/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ title, description }),
    });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return true;
  } catch (error) {
    console.error('Error editing task:', error);
    throw error;
  }
};

export { editTask };