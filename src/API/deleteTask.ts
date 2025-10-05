// src/API/deleteTask.ts
// API calls to Express server

const API_BASE_URL = 'http://localhost:3000';

const deleteTask = async (id: number) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/tasks/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return true;
  } catch (error) {
    console.error('Error deleting task:', error);
    throw error;
  }
};

export { deleteTask };