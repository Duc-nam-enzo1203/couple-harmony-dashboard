export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  partnerId?: string;
  salary?: number;
}

export interface Transaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  description: string;
  date: string;
  createdBy: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'completed';
  dueDate?: string;
  assignedTo?: string;
  createdBy: string;
}

export interface Asset {
  id: string;
  name: string;
  value: number;
  type: 'savings' | 'investment' | 'physical';
  description: string;
  lastUpdated: string;
}

export interface Goal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string;
  category: string;
  createdBy: string;
}

export interface Milestone {
  id: string;
  title: string;
  date: string;
  description: string;
  type: 'anniversary' | 'financial' | 'personal';
}

export interface WishlistItem {
  id: string;
  title: string;
  price?: number;
  link?: string;
  imageUrl?: string;
  priority: 'low' | 'medium' | 'high';
  status: 'want' | 'bought';
  createdBy: string;
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  type: 'savings' | 'no-spend' | 'task' | 'fitness';
  target: number;
  current: number;
  startDate: string;
  endDate: string;
  status: 'active' | 'completed' | 'failed';
}

export interface Mood {
  id: string;
  userId: string;
  date: string;
  mood: 'happy' | 'neutral' | 'sad' | 'stressed' | 'excited';
  note?: string;
}

export interface Debt {
  id: string;
  title: string;
  creditor: string;
  amount: number;
  paidAmount: number;
  interestRate?: number;
  dueDate?: string;
  status: 'active' | 'paid';
  category?: string;
}

export interface LoveNote {
  id: string;
  fromId: string;
  toId?: string;
  content: string;
  date: string;
  type: 'love' | 'gratitude' | 'apology';
}

export interface DateIdea {
  id: string;
  title: string;
  description?: string;
  cost: 'free' | 'low' | 'medium' | 'high';
  category?: string;
  isCompleted: boolean;
}

export interface AppState {
  user: UserProfile | null;
  partner: UserProfile | null;
  transactions: Transaction[];
  tasks: Task[];
  assets: Asset[];
  goals: Goal[];
  milestones: Milestone[];
  wishlist: WishlistItem[];
  challenges: Challenge[];
  moods: Mood[];
  debts: Debt[];
  notes: LoveNote[];
  dateIdeas: DateIdea[];
  loading: boolean;
}
