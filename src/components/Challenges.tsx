import React from 'react';
import { AppState, Challenge } from '../types';
import { db, collection, addDoc, updateDoc, deleteDoc, doc, OperationType, handleFirestoreError } from '../firebase';
import { Plus, Trophy, Target, Calendar, CheckCircle2, XCircle, Loader2, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, parseISO, isAfter, isBefore } from 'date-fns';

interface ChallengesProps {
  state: AppState;
}

export default function Challenges({ state }: ChallengesProps) {
  const { challenges, user } = state;
  const [isAdding, setIsAdding] = React.useState(false);

  const [formData, setFormData] = React.useState({
    title: '',
    description: '',
    type: 'savings' as 'savings' | 'no-spend' | 'task' | 'fitness',
    target: '',
    startDate: format(new Date(), 'yyyy-MM-dd'),
    endDate: format(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      await addDoc(collection(db, 'challenges'), {
        ...formData,
        target: Number(formData.target),
        current: 0,
        status: 'active',
        startDate: new Date(formData.startDate).toISOString(),
        endDate: new Date(formData.endDate).toISOString(),
      });
      setIsAdding(false);
      setFormData({
        title: '',
        description: '',
        type: 'savings',
        target: '',
        startDate: format(new Date(), 'yyyy-MM-dd'),
        endDate: format(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'challenges');
    }
  };

  const updateProgress = async (challenge: Challenge, amount: number) => {
    try {
      const newCurrent = challenge.current + amount;
      const newStatus = newCurrent >= challenge.target ? 'completed' : challenge.status;
      await updateDoc(doc(db, 'challenges', challenge.id), {
        current: newCurrent,
        status: newStatus,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'challenges');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa thử thách này?')) return;
    try {
      await deleteDoc(doc(db, 'challenges', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'challenges');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-blue-500';
      case 'completed': return 'bg-emerald-500';
      case 'failed': return 'bg-rose-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight flex items-center">
            Thử thách chung <Trophy className="ml-2 h-6 w-6 text-amber-500" />
          </h2>
          <p className="text-gray-500 mt-1">Cùng nhau vượt qua những mục tiêu ngắn hạn</p>
        </div>
        <button
          onClick={() => setIsAdding(true)}
          className="flex items-center justify-center px-6 py-3 bg-indigo-600 text-white font-semibold rounded-2xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
        >
          <Plus className="mr-2 h-5 w-5" />
          Tạo thử thách mới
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
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2 space-y-2">
                <label className="text-sm font-semibold text-gray-700">Tên thử thách</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  placeholder="Ví dụ: 7 ngày không trà sữa, Tiết kiệm 1 triệu tuần này..."
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Loại thử thách</label>
                <select
                  value={formData.type}
                  onChange={e => setFormData({ ...formData, type: e.target.value as any })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="savings">Tiết kiệm</option>
                  <option value="no-spend">Không chi tiêu</option>
                  <option value="task">Công việc</option>
                  <option value="fitness">Sức khỏe</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Mục tiêu (Số lượng/Số tiền)</label>
                <input
                  type="number"
                  required
                  value={formData.target}
                  onChange={e => setFormData({ ...formData, target: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Ngày bắt đầu</label>
                <input
                  type="date"
                  required
                  value={formData.startDate}
                  onChange={e => setFormData({ ...formData, startDate: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Ngày kết thúc</label>
                <input
                  type="date"
                  required
                  value={formData.endDate}
                  onChange={e => setFormData({ ...formData, endDate: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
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
                  Bắt đầu ngay!
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {challenges.map((challenge) => {
          const progress = Math.min((challenge.current / challenge.target) * 100, 100);
          const isExpired = isAfter(new Date(), parseISO(challenge.endDate));

          return (
            <motion.div
              layout
              key={challenge.id}
              className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden flex flex-col hover:shadow-md transition-all"
            >
              <div className="p-6 flex-1">
                <div className="flex items-start justify-between mb-4">
                  <div className={cn("p-3 rounded-2xl text-white shadow-sm", getStatusColor(challenge.status))}>
                    <Trophy className="h-6 w-6" />
                  </div>
                  <div className="text-right">
                    <span className={cn(
                      "px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider",
                      challenge.status === 'active' ? "bg-blue-50 text-blue-600" :
                      challenge.status === 'completed' ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
                    )}>
                      {challenge.status === 'active' ? 'Đang diễn ra' : 
                       challenge.status === 'completed' ? 'Hoàn thành' : 'Thất bại'}
                    </span>
                  </div>
                </div>

                <h3 className="text-xl font-bold text-gray-900 mb-2">{challenge.title}</h3>
                <p className="text-gray-500 text-sm mb-6">{challenge.description || 'Không có mô tả'}</p>

                <div className="space-y-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500 font-medium">Tiến độ</span>
                    <span className="text-gray-900 font-bold">{challenge.current} / {challenge.target}</span>
                  </div>
                  <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      className={cn("h-full transition-all", getStatusColor(challenge.status))}
                    />
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-4 text-xs text-gray-400 font-medium">
                  <div className="flex items-center">
                    <Calendar className="mr-1 h-3 w-3" />
                    {format(parseISO(challenge.startDate), 'dd/MM')} - {format(parseISO(challenge.endDate), 'dd/MM')}
                  </div>
                  {challenge.status === 'active' && isExpired && (
                    <div className="text-rose-500 font-bold flex items-center">
                      <XCircle className="mr-1 h-3 w-3" />
                      Đã hết hạn
                    </div>
                  )}
                </div>
              </div>

              {challenge.status === 'active' && (
                <div className="p-4 bg-gray-50 border-t border-gray-100 flex gap-2">
                  <button
                    onClick={() => updateProgress(challenge, 1)}
                    className="flex-1 py-2 bg-white text-indigo-600 font-bold rounded-xl border border-indigo-100 hover:bg-indigo-50 transition-all shadow-sm"
                  >
                    +1 Tiến độ
                  </button>
                  <button
                    onClick={() => updateProgress(challenge, challenge.target - challenge.current)}
                    className="px-4 py-2 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-all shadow-sm"
                  >
                    Hoàn thành
                  </button>
                </div>
              )}
            </motion.div>
          );
        })}

        {challenges.length === 0 && (
          <div className="col-span-full py-20 text-center bg-white rounded-3xl border-2 border-dashed border-gray-100">
            <div className="flex flex-col items-center text-gray-400">
              <Trophy className="h-16 w-16 mb-4 opacity-10" />
              <p className="text-lg font-medium">Chưa có thử thách nào</p>
              <p className="text-sm">Hãy tạo thử thách đầu tiên để cùng nhau tiến bộ nhé!</p>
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
