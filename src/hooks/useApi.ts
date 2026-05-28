import { useState, useCallback } from 'react';

export interface Message {
  role: 'user' | 'model' | 'system';
  content: string;
  emotion?: string;
}

const API_BASE = 'http://127.0.0.1:8000';

export interface ChatResponse {
  text: string;
  emotion: string;
  automation_triggered?: {
    task: string;
    url: string;
  } | null;
}

export interface Memory {
  user_name: string;
  user_email: string;
  gemini_api_key: string;
  workspace_path: string;
}

export function useApi() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchApi = useCallback(async (path: string, options?: RequestInit) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(options?.headers || {}),
        },
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || `Server error: ${res.status}`);
      }
      return await res.json();
    } catch (err: any) {
      setError(err.message || 'API network error');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const getMemory = useCallback(async (): Promise<Memory> => {
    return fetchApi('/api/memory');
  }, [fetchApi]);

  const updateMemory = useCallback(async (key: string, value: string) => {
    return fetchApi('/api/memory', {
      method: 'POST',
      body: JSON.stringify({ key, value }),
    });
  }, [fetchApi]);

  const chat = useCallback(async (message: string, apiKey?: string): Promise<ChatResponse> => {
    return fetchApi('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ message, gemini_api_key: apiKey }),
    });
  }, [fetchApi]);

  const clearHistory = useCallback(async () => {
    return fetchApi('/api/chat/clear', { method: 'POST' });
  }, [fetchApi]);

  const getHistory = useCallback(async () => {
    return fetchApi('/api/chat/history');
  }, [fetchApi]);

  const runAutomation = useCallback(async (url: string, name: string, email: string) => {
    return fetchApi('/api/automation/fill', {
      method: 'POST',
      body: JSON.stringify({ url, name, email }),
    });
  }, [fetchApi]);

  return {
    loading,
    error,
    getMemory,
    updateMemory,
    chat,
    clearHistory,
    getHistory,
    runAutomation,
  };
}
