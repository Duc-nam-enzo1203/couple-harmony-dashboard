import React from 'react';
import { AppState, Asset } from '../types';
import { db, collection, addDoc, updateDoc, deleteDoc, doc, OperationType, handleFirestoreError } from '../firebase';
import { Plus, Trash2, Wallet, PiggyBank, Briefcase, Home, Edit2, Save, X } from 'lucide-react';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';

interface AssetsProps {
  state: AppState;
}

export default function Assets({ state }: AssetsProps) {
  const { assets } = state;
  const [isAdding, setIsAdding] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);

  const [formData, setFormData] = React.useState({
    name: '',
    value: '',
    type: 'savings' as 'savings' | 'investment' | 'physical',
    description: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateDoc(doc(db, 'assets', editingId), {
          ...formData,
          value: Number(formData.value),
          lastUpdated: new Date().toISOString(),
        });
        setEditingId(null);
      } else {
        await addDoc(collection(db, 'assets'), {
          ...formData,
          value: Number(formData.value),
          lastUpdated: new Date().toISOString(),
        });
        setIsAdding(false);
      }
      setFormData({ name: '', value: '', type: 'savings', description: '' });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'assets');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa tài sản này?')) return;
    try {
      await deleteDoc(doc(db, 'assets', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'assets');
    }
  };

  const startEdit = (asset: Asset) => {
    setEditingId(asset.id);
    setFormData({
      name: asset.name,
      value: asset.value.toString(),
      type: asset.type,
      description: asset.description,
    });
    setIsAdding(true);
  };

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);

  const getIcon = (type: string) => {
    switch (type) {
      case 'savings': return PiggyBank;
      case 'investment': return Briefcase;
      case 'physical': return Home;
      default: return Wallet;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Quản lý tài sản</h2>
          <p className="text-gray-500 mt-1">Tổng hợp các nguồn lực tài chính của gia đình</p>
        </div>
        <button
          onClick={() => {
            setIsAdding(true);
            setEditingId(null);
            setFormData({ name: '', value: '', type: 'savings', description: '' });
          }}
          className="flex items-center justify-center px-6 py-3 bg-indigo-600 text-white font-semibold rounded-2xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
        >
          <Plus className="mr-2 h-5 w-5" />
          Thêm tài sản
        </button>
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white p-8 rounded-3xl shadow-xl border border-indigo-100"
          >
            <h3 className="text-xl font-bold text-gray-900 mb-6">{editingId ? 'Chỉnh sửa tài sản' : 'Thêm tài sản mới'}</h3>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Tên tài sản</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                  placeholder="Ví dụ: Tiết kiệm ngân hàng, Vàng, Cổ phiếu..."
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Giá trị (VND)</label>
                <input
                  type="number"
                  required
                  value={formData.value}
                  onChange={e => setFormData({ ...formData, value: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                  placeholder="Ví dụ: 100000000"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Loại tài sản</label>
                <select
                  value={formData.type}
                  onChange={e => setFormData({ ...formData, type: e.target.value as any })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                >
                  <option value="savings">Tiết kiệm</option>
                  <option value="investment">Đầu tư</option>
                  <option value="physical">Tài sản vật chất</option>
                </select>
              </div>

              <div className="md:col-span-2 space-y-2">
                <label className="text-sm font-semibold text-gray-700">Mô tả</label>
                <textarea
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all h-24 resize-none"
                  placeholder="Chi tiết thêm về tài sản..."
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
                  {editingId ? 'Cập nhật' : 'Lưu tài sản'}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {assets.map((asset) => {
          const Icon = getIcon(asset.type);
          return (
            <motion.div
              layout
              key={asset.id}
              className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 hover:border-indigo-200 hover:shadow-md transition-all duration-300 group"
            >
              <div className="flex items-start justify-between mb-6">
                <div className={cn(
                  "p-3 rounded-2xl",
                  asset.type === 'savings' ? "bg-emerald-50 text-emerald-600" :
                  asset.type === 'investment' ? "bg-indigo-50 text-indigo-600" : "bg-amber-50 text-amber-600"
                )}>
                  <Icon className="h-6 w-6" />
                </div>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all">
                  <button
                    onClick={() => startEdit(asset)}
                    className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(asset.id)}
                    className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <h3 className="text-lg font-bold text-gray-900 mb-1 tracking-tight">{asset.name}</h3>
              <p className="text-2xl font-black text-indigo-600 tracking-tight mb-4">{formatCurrency(asset.value)}</p>

              <div className="space-y-3 pt-4 border-t border-gray-50">
                <p className="text-sm text-gray-500 line-clamp-2">{asset.description || 'Không có mô tả'}</p>
                <div className="flex items-center text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  Cập nhật: {format(new Date(asset.lastUpdated), 'dd/MM/yyyy')}
                </div>
              </div>
            </motion.div>
          );
        })}

        {assets.length === 0 && (
          <div className="col-span-full py-20 text-center bg-white rounded-3xl border-2 border-dashed border-gray-100">
            <div className="flex flex-col items-center text-gray-400">
              <Wallet className="h-16 w-16 mb-4 opacity-10" />
              <p className="text-lg font-medium">Chưa có tài sản nào được ghi lại</p>
              <p className="text-sm">Hãy bắt đầu thống kê tài sản của gia đình bạn!</p>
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
