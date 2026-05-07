export interface User {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
}

export interface Collection {
  id: number;
  name: string;
  description: string;
  is_public: boolean;
  share_token: string;
  document_count: number;
  created_at: string;
  documents?: Document[];
}

export interface Document {
  id: number;
  filename: string;
  file_size: number;
  mime_type: string;
  page_count: number | null;
  status: 'pending' | 'processing' | 'ready' | 'failed';
  error_msg: string;
  created_at: string;
}

export interface Message {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  sources: Source[];
  created_at: string;
}

export interface Source {
  document_id: number;
  filename: string;
  page: number;
  chunk_index: number;
  text: string;
  score: number;
}

export interface ChatSession {
  id: number;
  title: string;
  message_count: number;
  last_message: string | null;
  created_at: string;
  updated_at: string;
  messages?: Message[];
}
