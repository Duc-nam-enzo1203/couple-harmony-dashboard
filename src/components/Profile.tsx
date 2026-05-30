import React from 'react';
import { AppState } from '../types';
import { db, doc, updateDoc, OperationType, handleFirestoreError, collection, addDoc, deleteDoc } from '../firebase';
import { User, Mail, DollarSign, Heart, Link, Copy, Check, Sparkles, ShieldCheck, Calendar, Trash2, Plus, X, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';

interface ProfileProps {
  state: AppState;
}

export default function Profile({ state }: ProfileProps) {
  const { user, partner, milestones } = state;
  const [salary, setSalary] = React.useState(user?.salary?.toString() || '');
  const [partnerIdInput, setPartnerIdInput] = React.useState('');
  const [copied, setCopied] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [partnerError, setPartnerError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (partnerError) {
      const timer = setTimeout(() => setPartnerError(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [partnerError]);

  const [milestoneForm, setMilestoneForm] = React.useState({
    title: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    type: 'anniversary' as 'anniversary' | 'financial' | 'personal',
  });

  const handleAddMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await addDoc(collection(db, 'milestones'), {
        ...milestoneForm,
        date: new Date(milestoneForm.date).toISOString(),
      });
      setMilestoneForm({ title: '', date: format(new Date(), 'yyyy-MM-dd'), type: 'anniversary' });
    } catch (error) {
      console.error('Lỗi thêm cột mốc:', handleFirestoreError(error, OperationType.CREATE, 'milestones'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteMilestone = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'milestones', id));
    } catch (error) {
      console.error('Lỗi xóa cột mốc:', handleFirestoreError(error, OperationType.DELETE, 'milestones'));
    }
  };

  const handleUpdateSalary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        salary: Number(salary),
      });
    } catch (error) {
      console.error('Lỗi cập nhật lương:', handleFirestoreError(error, OperationType.UPDATE, 'users'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleConnectPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !partnerIdInput) return;

    const trimmed = partnerIdInput.trim();

    // Validate input
    if (trimmed.length === 0) {
      setPartnerError('Vui lòng nhập mã UID của đối tác.');
      return;
    }
    if (trimmed.includes('/')) {
      setPartnerError('Mã UID không được chứa ký tự "/".');
      return;
    }
    if (trimmed === user.uid) {
      setPartnerError('Bạn không thể kết nối với chính mình.');
      return;
    }

    setPartnerError(null);
    setIsSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        partnerId: trimmed,
      });
      setPartnerIdInput('');
    } catch (error) {
      const err = handleFirestoreError(error, OperationType.UPDATE, 'users');
      setPartnerError(`Kết nối thất bại: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const copyToClipboard = () => {
    if (!user) return;
    navigator.clipboard.writeText(user.uid);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <header className="text-center space-y-4">
        <div className="relative inline-block">
          <div className="absolute -inset-4 bg-indigo-500/20 rounded-full blur-2xl" />
          <img
            src={user?.photoURL || ''}
            className="relative h-32 w-32 rounded-full border-4 border-white shadow-2xl mx-auto"
            referrerPolicy="no-referrer"
          />
          <div className="absolute bottom-0 right-0 bg-indigo-600 p-2 rounded-full border-4 border-white shadow-lg">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
        </div>
        <div>
          <h2 className="text-3xl font-bold text-gray-900 tracking-tight">{user?.displayName}</h2>
          <p className="text-gray-500 flex items-center justify-center mt-1">
            <Mail className="h-4 w-4 mr-2" />
            {user?.email}
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100"
        >
          <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
            <DollarSign className="mr-2 h-5 w-5 text-indigo-600" />
            Thu nhập cá nhân
          </h3>
          <form onSubmit={handleUpdateSalary} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700">Lương hàng tháng (VND)</label>
              <div className="relative">
                <input
                  type="number"
                  value={salary}
                  onChange={e => setSalary(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                  placeholder="Ví dụ: 20000000"
                />
                <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              </div>
            </div>
            <button
              type="submit"
              disabled={isSaving}
              className="w-full py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 disabled:opacity-50"
            >
              {isSaving ? 'Đang lưu...' : 'Cập nhật lương'}
            </button>
          </form>
          <div className="mt-6 p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
            <p className="text-xs font-bold text-indigo-600 uppercase tracking-wider mb-1">Minh bạch tài chính</p>
            <p className="text-sm text-indigo-900">
              Lương của bạn sẽ được hiển thị công khai với đối tác của bạn để cùng nhau lập kế hoạch tài chính tốt hơn.
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100"
        >
          <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
            <Heart className="mr-2 h-5 w-5 text-pink-500" />
            Kết nối đối tác
          </h3>
          
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700">Mã định danh của bạn (UID)</label>
              <div className="flex gap-2">
                <div className="flex-1 px-4 py-3 bg-gray-50 rounded-xl border border-gray-200 text-sm font-mono text-gray-600 overflow-hidden truncate">
                  {user?.uid}
                </div>
                <button
                  onClick={copyToClipboard}
                  className="p-3 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-all shadow-sm"
                >
                  {copied ? <Check className="h-5 w-5 text-emerald-500" /> : <Copy className="h-5 w-5 text-gray-500" />}
                </button>
              </div>
              <p className="text-xs text-gray-400">Gửi mã này cho đối tác của bạn để kết nối.</p>
            </div>

            <div className="pt-4 border-t border-gray-100">
              {partner ? (
                <div className="flex items-center p-4 bg-pink-50 rounded-2xl border border-pink-100">
                  <img src={partner.photoURL || ''} className="h-12 w-12 rounded-full border-2 border-white shadow-sm mr-4" referrerPolicy="no-referrer" />
                  <div>
                    <p className="text-xs font-bold text-pink-600 uppercase tracking-wider">Đã kết nối với</p>
                    <p className="text-lg font-bold text-pink-900">{partner.displayName}</p>
                    <p className="text-sm text-pink-700 font-medium">Lương: {formatCurrency(partner.salary || 0)}</p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleConnectPartner} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">Kết nối với mã của đối tác</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={partnerIdInput}
                        onChange={e => { setPartnerIdInput(e.target.value); setPartnerError(null); }}
                        className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 focus:border-transparent outline-none transition-all"
                        placeholder="Nhập mã UID của đối tác..."
                      />
                      <Link className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                    </div>
                    <AnimatePresence>
                      {partnerError && (
                        <motion.div
                          initial={{ opacity: 0, y: -8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          className="flex items-start gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-700"
                        >
                          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-red-500" />
                          <div className="flex-1">{partnerError}</div>
                          <button onClick={() => setPartnerError(null)} className="text-red-400 hover:text-red-600 shrink-0">
                            <X className="h-4 w-4" />
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                  <button
                    type="submit"
                    disabled={isSaving || !partnerIdInput}
                    className="w-full py-3 bg-pink-500 text-white font-bold rounded-xl hover:bg-pink-600 transition-all shadow-lg shadow-pink-100 disabled:opacity-50"
                  >
                    {isSaving ? 'Đang kết nối...' : 'Kết nối ngay'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </motion.div>
      </div>

      <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-6">
        <div className="p-4 bg-emerald-50 rounded-2xl">
          <ShieldCheck className="h-8 w-8 text-emerald-600" />
        </div>
        <div>
          <h4 className="text-lg font-bold text-gray-900">Dữ liệu của bạn được bảo mật</h4>
          <p className="text-gray-500">Chỉ bạn và người bạn kết nối mới có quyền xem và chỉnh sửa các thông tin trong dashboard này.</p>
        </div>
      </div>

      <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
        <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
          <Calendar className="mr-2 h-5 w-5 text-indigo-600" />
          Quản lý cột mốc kỷ niệm
        </h3>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <form onSubmit={handleAddMilestone} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Tên cột mốc</label>
                <input
                  type="text"
                  required
                  value={milestoneForm.title}
                  onChange={e => setMilestoneForm({ ...milestoneForm, title: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  placeholder="Kỷ niệm 1 năm..."
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Ngày</label>
                <input
                  type="date"
                  required
                  value={milestoneForm.date}
                  onChange={e => setMilestoneForm({ ...milestoneForm, date: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Loại</label>
                <select
                  value={milestoneForm.type}
                  onChange={e => setMilestoneForm({ ...milestoneForm, type: e.target.value as any })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="anniversary">Kỷ niệm</option>
                  <option value="financial">Tài chính</option>
                  <option value="personal">Cá nhân</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={isSaving}
                className="w-full py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-all flex items-center justify-center"
              >
                <Plus className="mr-2 h-5 w-5" /> Thêm cột mốc
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 space-y-3">
            {milestones.map((m) => (
              <div key={m.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100 group">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-white rounded-lg shadow-sm text-indigo-600">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-bold text-gray-900">{m.title}</p>
                    <p className="text-xs text-gray-500">{format(new Date(m.date), 'dd/MM/yyyy')}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteMilestone(m.id)}
                  className="p-2 text-gray-400 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition-all"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            {milestones.length === 0 && (
              <div className="text-center py-12 text-gray-400 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                Chưa có cột mốc nào.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
