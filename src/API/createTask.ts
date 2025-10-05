// src/API/createTask.ts
// API calls to Express server

const API_BASE_URL = 'http://localhost:3000';

// エラーハンドリング要修正
const createTask = async (title: string, description: string) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/tasks`, {
      method: 'POST',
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
    console.error('Error creating task:', error);
    throw error;
  }
};

export { createTask };