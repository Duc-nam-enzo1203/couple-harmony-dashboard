import React from 'react';
import { AppState, WishlistItem } from '../types';
import { db, collection, addDoc, updateDoc, deleteDoc, doc, OperationType, handleFirestoreError } from '../firebase';
import { Plus, Trash2, Heart, ShoppingCart, ExternalLink, Tag, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface WishlistProps {
  state: AppState;
}

export default function Wishlist({ state }: WishlistProps) {
  const { wishlist, user } = state;
  const [isAdding, setIsAdding] = React.useState(false);

  const [formData, setFormData] = React.useState({
    title: '',
    price: '',
    link: '',
    imageUrl: '',
    priority: 'medium' as 'low' | 'medium' | 'high',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      await addDoc(collection(db, 'wishlist'), {
        ...formData,
        price: formData.price ? Number(formData.price) : null,
        status: 'want',
        createdBy: user.uid,
      });
      setIsAdding(false);
      setFormData({ title: '', price: '', link: '', imageUrl: '', priority: 'medium' });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'wishlist');
    }
  };

  const toggleStatus = async (item: WishlistItem) => {
    try {
      await updateDoc(doc(db, 'wishlist', item.id), {
        status: item.status === 'want' ? 'bought' : 'want',
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'wishlist');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa mục này?')) return;
    try {
      await deleteDoc(doc(db, 'wishlist', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'wishlist');
    }
  };

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Danh sách mong muốn</h2>
          <p className="text-gray-500 mt-1">Những thứ hai bạn dự định mua trong tương lai</p>
        </div>
        <button
          onClick={() => setIsAdding(true)}
          className="flex items-center justify-center px-6 py-3 bg-pink-600 text-white font-semibold rounded-2xl hover:bg-pink-700 transition-all shadow-lg shadow-pink-200"
        >
          <Plus className="mr-2 h-5 w-5" />
          Thêm món đồ
        </button>
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white p-8 rounded-3xl shadow-xl border border-pink-100"
          >
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2 space-y-2">
                <label className="text-sm font-semibold text-gray-700">Tên món đồ</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none"
                  placeholder="Ví dụ: Máy pha cà phê, Robot hút bụi..."
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Giá dự kiến (VND)</label>
                <input
                  type="number"
                  value={formData.price}
                  onChange={e => setFormData({ ...formData, price: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none"
                  placeholder="Ví dụ: 2000000"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Độ ưu tiên</label>
                <select
                  value={formData.priority}
                  onChange={e => setFormData({ ...formData, priority: e.target.value as any })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none"
                >
                  <option value="low">Thấp</option>
                  <option value="medium">Trung bình</option>
                  <option value="high">Cao</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Link sản phẩm (nếu có)</label>
                <input
                  type="url"
                  value={formData.link}
                  onChange={e => setFormData({ ...formData, link: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none"
                  placeholder="https://shopee.vn/..."
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Link ảnh (nếu có)</label>
                <input
                  type="url"
                  value={formData.imageUrl}
                  onChange={e => setFormData({ ...formData, imageUrl: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none"
                  placeholder="https://..."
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
                  className="px-8 py-3 bg-pink-600 text-white font-bold rounded-xl hover:bg-pink-700 transition-all shadow-lg shadow-pink-100"
                >
                  Thêm vào Wishlist
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {wishlist.map((item) => (
          <motion.div
            layout
            key={item.id}
            className={cn(
              "bg-white rounded-3xl shadow-sm border overflow-hidden flex flex-col group transition-all duration-300",
              item.status === 'bought' ? "border-emerald-100 opacity-75" : "border-gray-100 hover:border-pink-200 hover:shadow-md"
            )}
          >
            <div className="relative h-48 bg-gray-100">
              {item.imageUrl ? (
                <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-300">
                  <Heart className="h-12 w-12" />
                </div>
              )}
              <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-all">
                <button
                  onClick={() => handleDelete(item.id)}
                  className="p-2 bg-white/90 backdrop-blur-md text-gray-400 hover:text-rose-600 rounded-xl shadow-sm transition-all"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="absolute top-4 left-4">
                <span className={cn(
                  "px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider shadow-sm",
                  item.priority === 'high' ? "bg-rose-500 text-white" :
                  item.priority === 'medium' ? "bg-amber-500 text-white" : "bg-gray-500 text-white"
                )}>
                  {item.priority === 'high' ? 'Ưu tiên cao' : item.priority === 'medium' ? 'Trung bình' : 'Ưu tiên thấp'}
                </span>
              </div>
            </div>

            <div className="p-6 flex-1 flex flex-col">
              <h3 className={cn(
                "text-lg font-bold mb-2 tracking-tight",
                item.status === 'bought' ? "text-gray-400 line-through" : "text-gray-900"
              )}>
                {item.title}
              </h3>
              
              {item.price && (
                <p className="text-xl font-black text-pink-600 tracking-tight mb-4">
                  {formatCurrency(item.price)}
                </p>
              )}

              <div className="mt-auto pt-4 border-t border-gray-50 flex items-center justify-between">
                <div className="flex gap-2">
                  {item.link && (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                    >
                      <ExternalLink className="h-5 w-5" />
                    </a>
                  )}
                </div>
                <button
                  onClick={() => toggleStatus(item)}
                  className={cn(
                    "flex items-center px-4 py-2 rounded-xl text-sm font-bold transition-all",
                    item.status === 'bought'
                      ? "bg-emerald-50 text-emerald-600"
                      : "bg-pink-50 text-pink-600 hover:bg-pink-100"
                  )}
                >
                  {item.status === 'bought' ? (
                    <>
                      <Star className="mr-2 h-4 w-4 fill-emerald-600" />
                      Đã mua
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="mr-2 h-4 w-4" />
                      Đánh dấu đã mua
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        ))}

        {wishlist.length === 0 && (
          <div className="col-span-full py-20 text-center bg-white rounded-3xl border-2 border-dashed border-gray-100">
            <div className="flex flex-col items-center text-gray-400">
              <Heart className="h-16 w-16 mb-4 opacity-10" />
              <p className="text-lg font-medium">Wishlist đang trống</p>
              <p className="text-sm">Hãy thêm những món đồ hai bạn đang mơ ước nhé!</p>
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
