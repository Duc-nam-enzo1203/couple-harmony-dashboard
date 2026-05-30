import React from 'react';
import { AppState, Transaction } from '../types';
import { db, collection, addDoc, deleteDoc, doc, OperationType, handleFirestoreError } from '../firebase';
import { Plus, Trash2, TrendingUp, TrendingDown, Filter, Calendar, Tag, FileText, Receipt } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';

interface TransactionsProps {
  state: AppState;
}

export default function Transactions({ state }: TransactionsProps) {
  const { transactions, user, partner } = state;
  const [isAdding, setIsAdding] = React.useState(false);
  const [filter, setFilter] = React.useState<'all' | 'income' | 'expense'>('all');
  const [ownerFilter, setOwnerFilter] = React.useState<'all' | 'mine' | 'partner'>('all');

  const [formData, setFormData] = React.useState({
    type: 'expense' as 'income' | 'expense',
    amount: '',
    category: '',
    description: '',
    date: format(new Date(), 'yyyy-MM-dd'),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const path = 'transactions';
      await addDoc(collection(db, path), {
        ...formData,
        amount: Number(formData.amount),
        createdBy: user.uid,
        date: new Date(formData.date).toISOString(),
      });
      setIsAdding(false);
      setFormData({
        type: 'expense',
        amount: '',
        category: '',
        description: '',
        date: format(new Date(), 'yyyy-MM-dd'),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'transactions');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa giao dịch này?')) return;
    try {
      await deleteDoc(doc(db, 'transactions', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'transactions');
    }
  };

  const filteredTransactions = transactions
    .filter(t => filter === 'all' || t.type === filter)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);

  const getOwnerInfo = (createdBy: string) => {
    if (createdBy === user?.uid) {
      return { name: user.displayName || 'Bạn', photo: user.photoURL, isMe: true };
    }
    if (createdBy === partner?.uid) {
      return { name: partner.displayName || 'Đối tác', photo: partner.photoURL, isMe: false };
    }
    return { name: 'Không xác định', photo: null, isMe: false };
  };

  const myTransactions = filteredTransactions.filter(t => t.createdBy === user?.uid);
  const partnerTransactions = filteredTransactions.filter(t => t.createdBy === partner?.uid);

  // Show side-by-side tables when: partner exists + owner filter is 'all'
  const showSplitView = partner && ownerFilter === 'all';

  const renderTransactionRow = (t: Transaction) => {
    const owner = getOwnerInfo(t.createdBy);
    return (
      <tr key={t.id} className="hover:bg-gray-50/50 transition-colors group">
        <td className="px-6 py-4 whitespace-nowrap">
          <div className="flex items-center text-sm text-gray-600">
            <Calendar className="h-4 w-4 mr-2 text-gray-400" />
            {format(parseISO(t.date), 'dd/MM/yyyy')}
          </div>
        </td>
        <td className="px-6 py-4 whitespace-nowrap">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700">
            <Tag className="h-3 w-3 mr-1" />
            {t.category}
          </span>
        </td>
        <td className="px-6 py-4">
          <div className="flex items-center text-sm text-gray-900">
            <FileText className="h-4 w-4 mr-2 text-gray-400" />
            {t.description || 'Không có mô tả'}
          </div>
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-right">
          <span className={cn(
            "text-sm font-bold",
            t.type === 'income' ? "text-emerald-600" : "text-rose-600"
          )}>
            {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount)}
          </span>
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-center">
          <button
            onClick={() => handleDelete(t.id)}
            className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </td>
      </tr>
    );
  };

  const renderTableHeader = (label: string, photo?: string | null, name?: string) => (
    <thead>
      <tr className="bg-gray-50/50 border-b border-gray-100">
        <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Ngày</th>
        <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Danh mục</th>
        <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Mô tả</th>
        <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider text-right">Số tiền</th>
        <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider text-center">Thao tác</th>
      </tr>
    </thead>
  );

  const renderEmptyState = (message: string) => (
    <tr>
      <td colSpan={5} className="px-6 py-12 text-center">
        <div className="flex flex-col items-center text-gray-400">
          <Receipt className="h-10 w-10 mb-3 opacity-20" />
          <p className="text-sm font-medium">{message}</p>
        </div>
      </td>
    </tr>
  );

  const renderOwnerLabel = (photo?: string | null, name?: string, isMe?: boolean) => (
    <div className="flex items-center gap-2 mb-4">
      {photo ? (
        <img src={photo} className="h-6 w-6 rounded-full" referrerPolicy="no-referrer" />
      ) : (
        <div className="h-6 w-6 rounded-full bg-indigo-100 flex items-center justify-center text-xs font-bold text-indigo-600">
          {(name || '?').charAt(0).toUpperCase()}
        </div>
      )}
      <span className="font-semibold text-sm text-gray-700">{name}</span>
    </div>
  );

  const renderTable = (data: Transaction[], photo?: string | null, name?: string) => (
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/30">
        {renderOwnerLabel(photo, name)}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          {renderTableHeader(name || '')}
          <tbody className="divide-y divide-gray-50">
            {data.length > 0 ? data.map(renderTransactionRow) : renderEmptyState('Chưa có giao dịch')}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Lịch sử thu chi</h2>
          <p className="text-gray-500 mt-1">Theo dõi dòng tiền của gia đình bạn</p>
        </div>
        <button
          onClick={() => setIsAdding(true)}
          className="flex items-center justify-center px-6 py-3 bg-indigo-600 text-white font-semibold rounded-2xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
        >
          <Plus className="mr-2 h-5 w-5" />
          Thêm giao dịch
        </button>
      </div>

      <div className="flex items-center gap-2 p-1 bg-gray-100 rounded-2xl w-fit">
        {(['all', 'income', 'expense'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "px-4 py-2 text-sm font-medium rounded-xl transition-all",
              filter === f ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
            )}
          >
            {f === 'all' ? 'Tất cả' : f === 'income' ? 'Thu nhập' : 'Chi tiêu'}
          </button>
        ))}
      </div>

      {partner && (
        <div className="flex items-center gap-2 p-1 bg-gray-100 rounded-2xl w-fit">
          {(['all', 'mine', 'partner'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setOwnerFilter(f)}
              className={cn(
                "px-4 py-2 text-sm font-medium rounded-xl transition-all flex items-center gap-2",
                ownerFilter === f ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
              )}
            >
              {f === 'all' ? 'Tất cả' : f === 'mine' ? user?.displayName?.split(' ').pop() || 'Tôi' : partner?.displayName?.split(' ').pop() || 'Đối tác'}
            </button>
          ))}
        </div>
      )}

      <AnimatePresence>
        {isAdding && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white p-8 rounded-3xl shadow-xl border border-indigo-100"
          >
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Loại giao dịch</label>
                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, type: 'income' })}
                    className={cn(
                      "flex-1 py-3 rounded-xl border-2 transition-all flex items-center justify-center font-medium",
                      formData.type === 'income' ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-gray-100 text-gray-500"
                    )}
                  >
                    <TrendingUp className="mr-2 h-4 w-4" /> Thu nhập
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, type: 'expense' })}
                    className={cn(
                      "flex-1 py-3 rounded-xl border-2 transition-all flex items-center justify-center font-medium",
                      formData.type === 'expense' ? "border-rose-500 bg-rose-50 text-rose-700" : "border-gray-100 text-gray-500"
                    )}
                  >
                    <TrendingDown className="mr-2 h-4 w-4" /> Chi tiêu
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Số tiền (VND)</label>
                <input
                  type="number"
                  required
                  value={formData.amount}
                  onChange={e => setFormData({ ...formData, amount: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                  placeholder="Ví dụ: 500000"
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
                  placeholder="Ăn uống, Di chuyển, Lương..."
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Ngày</label>
                <input
                  type="date"
                  required
                  value={formData.date}
                  onChange={e => setFormData({ ...formData, date: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                />
              </div>

              <div className="md:col-span-2 space-y-2">
                <label className="text-sm font-semibold text-gray-700">Ghi chú</label>
                <textarea
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all h-24 resize-none"
                  placeholder="Chi tiết thêm về giao dịch..."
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
                  Lưu giao dịch
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {showSplitView ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {renderTable(myTransactions, user?.photoURL, user?.displayName || 'Bạn')}
          {renderTable(partnerTransactions, partner?.photoURL, partner?.displayName || 'Đối tác')}
        </div>
      ) : (
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50/50 border-b border-gray-100">
                  <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Người tạo</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Ngày</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Danh mục</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Mô tả</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider text-right">Số tiền</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {(ownerFilter === 'mine' ? myTransactions : ownerFilter === 'partner' ? partnerTransactions : filteredTransactions).map((t) => {
                  const owner = getOwnerInfo(t.createdBy);
                  return (
                    <tr key={t.id} className="hover:bg-gray-50/50 transition-colors group">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {owner.photo ? (
                            <img src={owner.photo} className="h-7 w-7 rounded-full" referrerPolicy="no-referrer" />
                          ) : (
                            <div className="h-7 w-7 rounded-full bg-indigo-100 flex items-center justify-center text-xs font-bold text-indigo-600">
                              {(owner.name || '?').charAt(0).toUpperCase()}
                            </div>
                          )}
                          <span className="text-sm text-gray-700">{owner.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center text-sm text-gray-600">
                          <Calendar className="h-4 w-4 mr-2 text-gray-400" />
                          {format(parseISO(t.date), 'dd/MM/yyyy')}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700">
                          <Tag className="h-3 w-3 mr-1" />
                          {t.category}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center text-sm text-gray-900">
                          <FileText className="h-4 w-4 mr-2 text-gray-400" />
                          {t.description || 'Không có mô tả'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <span className={cn(
                          "text-sm font-bold",
                          t.type === 'income' ? "text-emerald-600" : "text-rose-600"
                        )}>
                          {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <button
                          onClick={() => handleDelete(t.id)}
                          className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredTransactions.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center text-gray-400">
                        <Receipt className="h-12 w-12 mb-4 opacity-20" />
                        <p className="text-sm font-medium">Chưa có giao dịch nào</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
