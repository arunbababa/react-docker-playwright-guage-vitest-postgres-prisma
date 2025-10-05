// src/API/index.ts
// API calls to Express server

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