import React from 'react';
import { AppState, Goal } from '../types';
import { db, collection, addDoc, updateDoc, deleteDoc, doc, OperationType, handleFirestoreError } from '../firebase';
import { Plus, Trash2, Target, TrendingUp, Calendar, Tag, Edit2, ChevronRight, PartyPopper } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';

interface GoalsProps {
  state: AppState;
}

export default function Goals({ state }: GoalsProps) {
  const { goals, user } = state;
  const [isAdding, setIsAdding] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);

  const [formData, setFormData] = React.useState({
    title: '',
    targetAmount: '',
    currentAmount: '',
    category: '',
    deadline: format(new Date(), 'yyyy-MM-dd'),
  });

  const triggerConfetti = () => {
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#6366f1', '#ec4899', '#f59e0b', '#10b981']
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const targetAmount = Number(formData.targetAmount);
      const currentAmount = Number(formData.currentAmount);

      const data = {
        ...formData,
        targetAmount,
        currentAmount,
        createdBy: user.uid,
        deadline: formData.deadline ? new Date(formData.deadline).toISOString() : null,
      };

      if (editingId) {
        await updateDoc(doc(db, 'goals', editingId), data);
        if (currentAmount >= targetAmount) triggerConfetti();
        setEditingId(null);
      } else {
        await addDoc(collection(db, 'goals'), data);
        if (currentAmount >= targetAmount) triggerConfetti();
        setIsAdding(false);
      }
      setFormData({ title: '', targetAmount: '', currentAmount: '', category: '', deadline: format(new Date(), 'yyyy-MM-dd') });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'goals');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa mục tiêu này?')) return;
    try {
      await deleteDoc(doc(db, 'goals', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'goals');
    }
  };

  const startEdit = (goal: Goal) => {
    setEditingId(goal.id);
    setFormData({
      title: goal.title,
      targetAmount: goal.targetAmount.toString(),
      currentAmount: goal.currentAmount.toString(),
      category: goal.category,
      deadline: goal.deadline ? format(parseISO(goal.deadline), 'yyyy-MM-dd') : '',
    });
    setIsAdding(true);
  };

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Mục tiêu chung</h2>
          <p className="text-gray-500 mt-1">Cùng nhau thực hiện những ước mơ lớn</p>
        </div>
        <button
          onClick={() => {
            setIsAdding(true);
            setEditingId(null);
            setFormData({ title: '', targetAmount: '', currentAmount: '', category: '', deadline: format(new Date(), 'yyyy-MM-dd') });
          }}
          className="flex items-center justify-center px-6 py-3 bg-indigo-600 text-white font-semibold rounded-2xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
        >
          <Plus className="mr-2 h-5 w-5" />
          Thêm mục tiêu
        </button>
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-white p-8 rounded-3xl shadow-xl border border-indigo-100"
          >
            <h3 className="text-xl font-bold text-gray-900 mb-6">{editingId ? 'Chỉnh sửa mục tiêu' : 'Thêm mục tiêu mới'}</h3>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2 space-y-2">
                <label className="text-sm font-semibold text-gray-700">Tên mục tiêu</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                  placeholder="Ví dụ: Mua nhà, Mua xe, Đi du lịch Nhật Bản..."
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Số tiền mục tiêu (VND)</label>
                <input
                  type="number"
                  required
                  value={formData.targetAmount}
                  onChange={e => setFormData({ ...formData, targetAmount: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                  placeholder="Ví dụ: 500000000"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Số tiền hiện có (VND)</label>
                <input
                  type="number"
                  required
                  value={formData.currentAmount}
                  onChange={e => setFormData({ ...formData, currentAmount: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                  placeholder="Ví dụ: 50000000"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Danh mục</label>
                <input
                  type="text"
                  required
                  value={formData.category}
                  onChange={e => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                  placeholder="Nhà cửa, Xe cộ, Du lịch..."
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Hạn chót (Dự kiến)</label>
                <input
                  type="date"
                  value={formData.deadline}
                  onChange={e => setFormData({ ...formData, deadline: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                />
              </div>

              <div className="md:col-span-2 flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="px-6 py-3 text-gray-600 font-medium hover:bg-gray-50 rounded-xl transition-all"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-8 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
                >
                  {editingId ? 'Cập nhật' : 'Lưu mục tiêu'}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {goals.map((goal) => {
          const progress = Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
          return (
            <motion.div
              layout
              key={goal.id}
              className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 hover:border-indigo-200 hover:shadow-md transition-all duration-300 group relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-all">
                <div className="flex gap-2">
                  <button
                    onClick={() => startEdit(goal)}
                    className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(goal.id)}
                    className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-start gap-4 mb-6">
                <div className="p-4 bg-indigo-50 rounded-2xl text-indigo-600">
                  <Target className="h-8 w-8" />
                </div>
                <div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-700 mb-2 uppercase tracking-wider">
                    {goal.category}
                  </span>
                  <h3 className="text-xl font-bold text-gray-900 tracking-tight">{goal.title}</h3>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Đã tích lũy</p>
                    <p className="text-2xl font-black text-indigo-600 tracking-tight">{formatCurrency(goal.currentAmount)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-500 font-medium">Mục tiêu</p>
                    <p className="text-lg font-bold text-gray-900 tracking-tight">{formatCurrency(goal.targetAmount)}</p>
                  </div>
                </div>

                <div className="relative h-4 bg-gray-100 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 1, ease: 'easeOut' }}
                    className={cn(
                      "absolute inset-y-0 left-0 rounded-full",
                      progress === 100 ? "bg-emerald-500" : "bg-indigo-600"
                    )}
                  />
                </div>

                <div className="flex justify-between items-center text-sm">
                  <span className={cn("font-bold", progress === 100 ? "text-emerald-600" : "text-indigo-600")}>
                    {progress.toFixed(1)}% Hoàn thành
                  </span>
                  {goal.deadline && (
                    <span className="text-gray-500 flex items-center">
                      <Calendar className="h-4 w-4 mr-1" />
                      Hạn: {format(parseISO(goal.deadline), 'dd/MM/yyyy')}
                    </span>
                  )}
                </div>
              </div>

              {progress === 100 && (
                <div className="mt-6 p-4 bg-emerald-50 rounded-2xl border border-emerald-100 flex items-center justify-center text-emerald-700 font-bold">
                  <PartyPopper className="mr-2 h-5 w-5" />
                  🎉 Chúc mừng! Hai bạn đã đạt được mục tiêu này!
                </div>
              )}
            </motion.div>
          );
        })}

        {goals.length === 0 && (
          <div className="col-span-full py-20 text-center bg-white rounded-3xl border-2 border-dashed border-gray-100">
            <div className="flex flex-col items-center text-gray-400">
              <Target className="h-16 w-16 mb-4 opacity-10" />
              <p className="text-lg font-medium">Chưa có mục tiêu chung nào</p>
              <p className="text-sm">Hãy cùng nhau đặt ra những mục tiêu lớn lao cho tương lai!</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
