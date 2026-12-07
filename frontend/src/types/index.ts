export interface User {
  id: number;
  email: string;
  full_name: string;
  role: "admin" | "student";
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Category {
  id: number;
  name: string;
}

export interface DocumentItem {
  id: number;
  filename: string;
  category_id: number;
  category: Category;
  status: "processed" | "processing" | "failed";
  page_count: number | null;
  error_message: string | null;
  created_at: string;
}

export interface Source {
  document_id: number;
  filename: string;
  page_number: number;
  category: string;
  excerpt: string;
}

export interface Message {
  id: number;
  conversation_id: number;
  role: "user" | "assistant";
  content: string;
  sources: Source[];
  created_at: string;
}

export interface Conversation {
  id: number;
  title: string;
  created_at: string;
  updated_at: string;
  messages?: Message[];
}

export interface DashboardStats {
  total_documents: number;
  total_categories: number;
  processed_documents: number;
  failed_documents: number;
  total_questions: number;
  popular_questions: { question: string; count: number }[];
}
