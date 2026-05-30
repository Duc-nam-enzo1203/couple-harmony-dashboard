import React from 'react';
import { AppState, Task } from '../types';
import { db, collection, addDoc, updateDoc, deleteDoc, doc, OperationType, handleFirestoreError } from '../firebase';
import { Plus, Trash2, CheckCircle2, Circle, Calendar, User, ListTodo, Clock } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';

interface TasksProps {
  state: AppState;
}

export default function Tasks({ state }: TasksProps) {
  const { tasks, user, partner } = state;
  const [isAdding, setIsAdding] = React.useState(false);
  const [formData, setFormData] = React.useState({
    title: '',
    description: '',
    dueDate: format(new Date(), 'yyyy-MM-dd'),
    assignedTo: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      await addDoc(collection(db, 'tasks'), {
        ...formData,
        status: 'pending',
        createdBy: user.uid,
        dueDate: formData.dueDate ? new Date(formData.dueDate).toISOString() : null,
      });
      setIsAdding(false);
      setFormData({ title: '', description: '', dueDate: format(new Date(), 'yyyy-MM-dd'), assignedTo: '' });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'tasks');
    }
  };

  const toggleStatus = async (task: Task) => {
    try {
      await updateDoc(doc(db, 'tasks', task.id), {
        status: task.status === 'pending' ? 'completed' : 'pending',
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'tasks');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa công việc này?')) return;
    try {
      await deleteDoc(doc(db, 'tasks', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'tasks');
    }
  };

  const sortedTasks = [...tasks].sort((a, b) => {
    if (a.status === b.status) {
      return new Date(a.dueDate || 0).getTime() - new Date(b.dueDate || 0).getTime();
    }
    return a.status === 'pending' ? -1 : 1;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Công việc chung</h2>
          <p className="text-gray-500 mt-1">Phân công và theo dõi các việc cần làm</p>
        </div>
        <button
          onClick={() => setIsAdding(true)}
          className="flex items-center justify-center px-6 py-3 bg-indigo-600 text-white font-semibold rounded-2xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
        >
          <Plus className="mr-2 h-5 w-5" />
          Thêm công việc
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
                <label className="text-sm font-semibold text-gray-700">Tiêu đề công việc</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                  placeholder="Ví dụ: Đi siêu thị, Thanh toán tiền điện..."
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Ngày hết hạn</label>
                <input
                  type="date"
                  value={formData.dueDate}
                  onChange={e => setFormData({ ...formData, dueDate: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Giao cho</label>
                <select
                  value={formData.assignedTo}
                  onChange={e => setFormData({ ...formData, assignedTo: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                >
                  <option value="">Chọn người thực hiện</option>
                  <option value={user?.uid}>{user?.displayName} (Tôi)</option>
                  {partner && <option value={partner.uid}>{partner.displayName}</option>}
                </select>
              </div>

              <div className="md:col-span-2 space-y-2">
                <label className="text-sm font-semibold text-gray-700">Mô tả chi tiết</label>
                <textarea
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all h-24 resize-none"
                  placeholder="Thêm ghi chú cụ thể..."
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
                  Lưu công việc
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {sortedTasks.map((task) => (
          <motion.div
            layout
            key={task.id}
            className={cn(
              "bg-white p-6 rounded-3xl shadow-sm border transition-all duration-300 group",
              task.status === 'completed' ? "border-emerald-100 bg-emerald-50/20" : "border-gray-100 hover:border-indigo-200 hover:shadow-md"
            )}
          >
            <div className="flex items-start justify-between mb-4">
              <button
                onClick={() => toggleStatus(task)}
                className={cn(
                  "p-1 rounded-full transition-colors",
                  task.status === 'completed' ? "text-emerald-500" : "text-gray-300 hover:text-indigo-500"
                )}
              >
                {task.status === 'completed' ? <CheckCircle2 className="h-7 w-7" /> : <Circle className="h-7 w-7" />}
              </button>
              <button
                onClick={() => handleDelete(task.id)}
                className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <h3 className={cn(
              "text-lg font-bold mb-2 tracking-tight",
              task.status === 'completed' ? "text-gray-400 line-through" : "text-gray-900"
            )}>
              {task.title}
            </h3>

            <p className={cn(
              "text-sm mb-4 line-clamp-2",
              task.status === 'completed' ? "text-gray-400" : "text-gray-600"
            )}>
              {task.description || 'Không có mô tả'}
            </p>

            <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-100">
              {task.dueDate && (
                <div className="flex items-center text-xs font-semibold text-gray-500">
                  <Calendar className="h-3 w-3 mr-1" />
                  {format(parseISO(task.dueDate), 'dd/MM/yyyy')}
                </div>
              )}
              {task.assignedTo && (
                <div className="flex items-center text-xs font-semibold text-indigo-600">
                  <User className="h-3 w-3 mr-1" />
                  {task.assignedTo === user?.uid ? 'Tôi' : partner?.displayName || 'Người ấy'}
                </div>
              )}
              <div className="flex items-center text-xs font-semibold text-amber-600">
                <Clock className="h-3 w-3 mr-1" />
                {task.status === 'pending' ? 'Đang chờ' : 'Đã xong'}
              </div>
            </div>
          </motion.div>
        ))}

        {tasks.length === 0 && (
          <div className="col-span-full py-20 text-center bg-white rounded-3xl border-2 border-dashed border-gray-100">
            <div className="flex flex-col items-center text-gray-400">
              <ListTodo className="h-16 w-16 mb-4 opacity-10" />
              <p className="text-lg font-medium">Chưa có công việc nào cần làm</p>
              <p className="text-sm">Hãy thêm công việc đầu tiên để cùng nhau thực hiện nhé!</p>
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
