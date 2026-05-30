import React from 'react';
import { AppState, Debt } from '../types';
import { db, collection, addDoc, updateDoc, deleteDoc, doc, OperationType, handleFirestoreError } from '../firebase';
import { Plus, CreditCard, Calendar, Trash2, CheckCircle2, AlertCircle, TrendingDown, Loader2, Sparkles, BrainCircuit } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, parseISO } from 'date-fns';
import { GoogleGenAI } from "@google/genai";

interface DebtsProps {
  state: AppState;
}

export default function Debts({ state }: DebtsProps) {
  const { debts, user } = state;
  const [isAdding, setIsAdding] = React.useState(false);
  const [isAnalyzing, setIsAnalyzing] = React.useState(false);
  const [plan, setPlan] = React.useState<string | null>(null);

  const [formData, setFormData] = React.useState({
    title: '',
    creditor: '',
    amount: '',
    paidAmount: '0',
    interestRate: '',
    dueDate: '',
    category: 'Bank',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      await addDoc(collection(db, 'debts'), {
        ...formData,
        amount: Number(formData.amount),
        paidAmount: Number(formData.paidAmount),
        interestRate: Number(formData.interestRate) || 0,
        status: 'active',
        dueDate: formData.dueDate ? new Date(formData.dueDate).toISOString() : null,
      });
      setIsAdding(false);
      setFormData({ title: '', creditor: '', amount: '', paidAmount: '0', interestRate: '', dueDate: '', category: 'Bank' });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'debts');
    }
  };

  const handleUpdatePaid = async (debt: Debt, amount: number) => {
    try {
      const newPaid = debt.paidAmount + amount;
      const newStatus = newPaid >= debt.amount ? 'paid' : 'active';
      await updateDoc(doc(db, 'debts', debt.id), {
        paidAmount: newPaid,
        status: newStatus,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'debts');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa khoản nợ này?')) return;
    try {
      await deleteDoc(doc(db, 'debts', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'debts');
    }
  };

  const getRepaymentPlan = async () => {
    setIsAnalyzing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const debtInfo = debts.filter(d => d.status === 'active').map(d => ({
        title: d.title,
        amount: d.amount - d.paidAmount,
        interest: d.interestRate,
        dueDate: d.dueDate
      }));

      const prompt = `
        Dưới đây là danh sách các khoản nợ hiện tại của một cặp đôi:
        ${JSON.stringify(debtInfo)}

        Hãy đóng vai một chuyên gia tư vấn tài chính. Hãy phân tích và đưa ra một chiến lược trả nợ tối ưu (ví dụ: phương pháp Tuyết lăn - Snowball hoặc Cơn lốc - Avalanche). Hãy đưa ra 3 bước hành động cụ thể để họ thoát nợ nhanh nhất. Trả lời bằng tiếng Việt, định dạng Markdown, ngắn gọn và khích lệ.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });

      setPlan(response.text || "Không thể tạo kế hoạch lúc này.");
    } catch (error) {
      console.error("Debt Analysis Error:", error);
      setPlan("Đã có lỗi xảy ra khi phân tích khoản nợ.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const totalDebt = debts.reduce((acc, d) => d.status === 'active' ? acc + (d.amount - d.paidAmount) : acc, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight flex items-center">
            Quản lý khoản nợ <CreditCard className="ml-2 h-6 w-6 text-rose-500" />
          </h2>
          <p className="text-gray-500 mt-1">Theo dõi và lên kế hoạch thoát nợ thông minh</p>
        </div>
        <button
          onClick={() => setIsAdding(true)}
          className="flex items-center justify-center px-6 py-3 bg-rose-600 text-white font-semibold rounded-2xl hover:bg-rose-700 transition-all shadow-lg shadow-rose-200"
        >
          <Plus className="mr-2 h-5 w-5" />
          Thêm khoản nợ mới
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <AnimatePresence>
            {isAdding && (
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="bg-white p-8 rounded-3xl shadow-xl border border-rose-100"
              >
                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">Tên khoản nợ</label>
                    <input
                      type="text"
                      required
                      value={formData.title}
                      onChange={e => setFormData({ ...formData, title: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rose-500 outline-none"
                      placeholder="Ví dụ: Vay mua xe, Trả góp điện thoại..."
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">Chủ nợ / Ngân hàng</label>
                    <input
                      type="text"
                      required
                      value={formData.creditor}
                      onChange={e => setFormData({ ...formData, creditor: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rose-500 outline-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">Tổng số tiền</label>
                    <input
                      type="number"
                      required
                      value={formData.amount}
                      onChange={e => setFormData({ ...formData, amount: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rose-500 outline-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">Lãi suất (%/năm)</label>
                    <input
                      type="number"
                      value={formData.interestRate}
                      onChange={e => setFormData({ ...formData, interestRate: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rose-500 outline-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">Hạn thanh toán</label>
                    <input
                      type="date"
                      value={formData.dueDate}
                      onChange={e => setFormData({ ...formData, dueDate: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rose-500 outline-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">Phân loại</label>
                    <select
                      value={formData.category}
                      onChange={e => setFormData({ ...formData, category: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rose-500 outline-none"
                    >
                      <option value="Bank">Ngân hàng</option>
                      <option value="Personal">Cá nhân</option>
                      <option value="CreditCard">Thẻ tín dụng</option>
                      <option value="Other">Khác</option>
                    </select>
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
                      className="px-8 py-3 bg-rose-600 text-white font-bold rounded-xl hover:bg-rose-700 transition-all shadow-lg shadow-rose-100"
                    >
                      Lưu khoản nợ
                    </button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="space-y-4">
            {debts.map((debt) => {
              const remaining = debt.amount - debt.paidAmount;
              const progress = (debt.paidAmount / debt.amount) * 100;
              
              return (
                <motion.div
                  layout
                  key={debt.id}
                  className={cn(
                    "bg-white p-6 rounded-3xl shadow-sm border border-gray-100 transition-all",
                    debt.status === 'paid' ? "opacity-60 grayscale" : "hover:shadow-md"
                  )}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-rose-50 rounded-2xl text-rose-600">
                        <CreditCard className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900">{debt.title}</h3>
                        <p className="text-xs text-gray-500">Chủ nợ: {debt.creditor}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-rose-600">{remaining.toLocaleString()}đ</p>
                      <p className="text-xs text-gray-400">Còn lại</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-gray-500">Tiến độ trả nợ</span>
                      <span className="text-gray-900">{Math.round(progress)}%</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${progress}%` }}
                        className="h-full bg-rose-500"
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex gap-4 text-xs text-gray-400 font-medium">
                      {debt.dueDate && (
                        <div className="flex items-center">
                          <Calendar className="mr-1 h-3 w-3" />
                          Hạn: {format(parseISO(debt.dueDate), 'dd/MM/yyyy')}
                        </div>
                      )}
                      {debt.interestRate > 0 && (
                        <div className="flex items-center text-amber-600">
                          <TrendingDown className="mr-1 h-3 w-3" />
                          Lãi: {debt.interestRate}%
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {debt.status === 'active' && (
                        <button
                          onClick={() => {
                            const amount = prompt('Nhập số tiền muốn trả:');
                            if (amount) handleUpdatePaid(debt, Number(amount));
                          }}
                          className="px-4 py-2 bg-rose-50 text-rose-600 text-xs font-bold rounded-xl hover:bg-rose-100 transition-all"
                        >
                          Trả nợ
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(debt.id)}
                        className="p-2 text-gray-400 hover:text-rose-600 transition-all"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Tổng nợ hiện tại</h3>
            <p className="text-4xl font-black text-rose-600 tracking-tight">{totalDebt.toLocaleString()}đ</p>
            <div className="mt-6 p-4 bg-rose-50 rounded-2xl flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
              <p className="text-xs text-rose-700 leading-relaxed">
                Hãy ưu tiên trả các khoản nợ có lãi suất cao nhất trước để tiết kiệm chi phí lãi vay.
              </p>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-gradient-to-br from-rose-600 to-pink-700 p-8 rounded-3xl shadow-xl text-white relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <BrainCircuit className="h-32 w-32" />
            </div>
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-white/20 rounded-xl backdrop-blur-md">
                  <Sparkles className="h-5 w-5 text-amber-300" />
                </div>
                <h3 className="text-xl font-bold">Chiến lược thoát nợ AI</h3>
              </div>
              
              <AnimatePresence mode="wait">
                {plan ? (
                  <motion.div
                    key="plan"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="prose prose-invert prose-sm max-w-none"
                  >
                    <div className="bg-white/10 p-4 rounded-2xl backdrop-blur-sm border border-white/10">
                      {plan}
                    </div>
                    <button
                      onClick={() => setPlan(null)}
                      className="mt-4 text-xs font-bold text-rose-200 hover:text-white transition-all underline"
                    >
                      Tạo lại kế hoạch
                    </button>
                  </motion.div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-rose-100">
                      AI sẽ phân tích các khoản nợ của hai bạn và đưa ra lộ trình trả nợ tối ưu nhất.
                    </p>
                    <button
                      onClick={getRepaymentPlan}
                      disabled={isAnalyzing || debts.length === 0}
                      className="px-6 py-3 bg-white text-rose-600 font-bold rounded-xl hover:bg-rose-50 transition-all shadow-lg flex items-center disabled:opacity-50"
                    >
                      {isAnalyzing ? (
                        <>
                          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                          Đang phân tích...
                        </>
                      ) : (
                        <>
                          <BrainCircuit className="mr-2 h-5 w-5" />
                          Lập kế hoạch trả nợ
                        </>
                      )}
                    </button>
                  </div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
