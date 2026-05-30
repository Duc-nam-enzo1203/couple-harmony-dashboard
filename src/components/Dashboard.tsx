import React from 'react';
import { AppState } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import { TrendingUp, TrendingDown, Wallet, CheckSquare, Heart, Sparkles, Receipt, BrainCircuit, Loader2, Calendar, Target, Send, LineChart } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, startOfMonth, endOfMonth, isWithinInterval, parseISO, addMonths } from 'date-fns';
import { GoogleGenAI, Type } from "@google/genai";
import { db, collection, addDoc, OperationType, handleFirestoreError } from '../firebase';

interface DashboardProps {
  state: AppState;
}

export default function Dashboard({ state }: DashboardProps) {
  const { transactions, tasks, assets, user, partner, goals, milestones } = state;
  const [insights, setInsights] = React.useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = React.useState(false);
  const [quickEntry, setQuickEntry] = React.useState('');
  const [isProcessingEntry, setIsProcessingEntry] = React.useState(false);

  const handleQuickEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickEntry.trim() || !user) return;

    setIsProcessingEntry(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Parse this financial transaction from a couple's dashboard: "${quickEntry}". 
        Return a JSON object with: 
        - type: "income" or "expense"
        - amount: number
        - category: string (one of: Ăn uống, Di chuyển, Nhà cửa, Giải trí, Sức khỏe, Lương, Khác)
        - description: string
        Today is ${format(new Date(), 'yyyy-MM-dd')}.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              type: { type: Type.STRING },
              amount: { type: Type.NUMBER },
              category: { type: Type.STRING },
              description: { type: Type.STRING }
            },
            required: ["type", "amount", "category", "description"]
          }
        }
      });

      const result = JSON.parse(response.text);
      await addDoc(collection(db, 'transactions'), {
        ...result,
        date: new Date().toISOString(),
        createdBy: user.uid
      });
      setQuickEntry('');
    } catch (error) {
      console.error("AI Quick Entry Error:", error);
    } finally {
      setIsProcessingEntry(false);
    }
  };

  const currentMonth = new Date();
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);

  const monthTransactions = transactions.filter(t =>
    isWithinInterval(parseISO(t.date), { start: monthStart, end: monthEnd })
  );

  const income = monthTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const expenses = monthTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalAssets = assets.reduce((sum, a) => sum + a.value, 0);
  const pendingTasks = tasks.filter(t => t.status === 'pending').length;

  // Forecast data
  const monthlySavings = income - expenses;
  const forecastData = Array.from({ length: 6 }).map((_, i) => {
    const date = addMonths(new Date(), i);
    return {
      name: format(date, 'MM/yy'),
      balance: totalAssets + (monthlySavings * i)
    };
  });

  const getGeminiInsights = async () => {
    setIsAnalyzing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const prompt = `
        Dưới đây là dữ liệu tài chính và công việc của một cặp đôi trong tháng này:
        - Thu nhập: ${income} VND
        - Chi tiêu: ${expenses} VND
        - Tổng tài sản: ${totalAssets} VND
        - Công việc tồn đọng: ${pendingTasks}
        - Các mục tiêu chung: ${goals.map(g => `${g.title} (${(g.currentAmount/g.targetAmount*100).toFixed(1)}%)`).join(', ')}
        - Giao dịch gần đây: ${monthTransactions.slice(0, 5).map(t => `${t.type === 'income' ? '+' : '-'}${t.amount} (${t.category}: ${t.description})`).join('; ')}

        Hãy đóng vai một chuyên gia tư vấn tài chính gia đình thân thiện. Hãy phân tích dữ liệu này và đưa ra 3 lời khuyên ngắn gọn, thực tế và mang tính khích lệ để giúp cặp đôi quản lý tài chính và cuộc sống tốt hơn. Trả lời bằng tiếng Việt, định dạng Markdown.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });

      setInsights(response.text || "Không thể lấy được phân tích lúc này.");
    } catch (error) {
      console.error('Gemini error:', error);
      setInsights("Có lỗi xảy ra khi phân tích dữ liệu.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const chartData = [
    { name: 'Thu nhập', amount: income, color: '#10b981' },
    { name: 'Chi tiêu', amount: expenses, color: '#ef4444' },
  ];

  const assetData = assets.map(a => ({
    name: a.name,
    value: a.value,
  }));

  const COLORS = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#ef4444'];

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);

  const StatCard = ({ title, value, icon: Icon, color, trend }: any) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-start justify-between"
    >
      <div>
        <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
        <h3 className="text-2xl font-bold text-gray-900 tracking-tight">{value}</h3>
        {trend && (
          <p className={cn("text-xs mt-2 font-medium flex items-center", trend > 0 ? "text-emerald-600" : "text-rose-600")}>
            {trend > 0 ? <TrendingUp className="h-3 w-3 mr-1" /> : <TrendingDown className="h-3 w-3 mr-1" />}
            {Math.abs(trend)}% so với tháng trước
          </p>
        )}
      </div>
      <div className={cn("p-3 rounded-2xl", color)}>
        <Icon className="h-6 w-6 text-white" />
      </div>
    </motion.div>
  );

  return (
    <div className="space-y-8">
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 tracking-tight flex items-center">
            Chào {user?.displayName?.split(' ')[0]} <Sparkles className="ml-2 h-6 w-6 text-amber-400" />
          </h2>
          <p className="text-gray-500 mt-1">Hôm nay là {format(new Date(), 'eeee, d MMMM')}</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
          <form onSubmit={handleQuickEntry} className="relative group flex-1 sm:w-80">
            <input
              type="text"
              value={quickEntry}
              onChange={(e) => setQuickEntry(e.target.value)}
              placeholder="Nhập nhanh: Ăn sáng 50k..."
              className="w-full pl-4 pr-12 py-3 bg-white border border-gray-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm group-hover:border-indigo-200"
            />
            <button
              type="submit"
              disabled={isProcessingEntry || !quickEntry.trim()}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:bg-gray-300 transition-all"
            >
              {isProcessingEntry ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </form>
          <div className="flex items-center gap-3 bg-white p-2 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex -space-x-2">
              <img src={user?.photoURL || ''} className="h-10 w-10 rounded-full border-2 border-white shadow-sm" referrerPolicy="no-referrer" />
              {partner && <img src={partner.photoURL || ''} className="h-10 w-10 rounded-full border-2 border-white shadow-sm" referrerPolicy="no-referrer" />}
            </div>
            <div className="pr-2">
              <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">Harmony Couple</p>
              <p className="text-sm font-medium text-gray-900">{partner ? 'Đang kết nối' : 'Chưa kết nối'}</p>
            </div>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Thu nhập tháng này" value={formatCurrency(income)} icon={TrendingUp} color="bg-emerald-500" />
        <StatCard title="Chi tiêu tháng này" value={formatCurrency(expenses)} icon={TrendingDown} color="bg-rose-500" />
        <StatCard title="Tổng tài sản" value={formatCurrency(totalAssets)} icon={Wallet} color="bg-indigo-500" />
        <StatCard title="Công việc tồn đọng" value={pendingTasks} icon={CheckSquare} color="bg-amber-500" />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-gradient-to-br from-indigo-600 to-violet-700 p-8 rounded-3xl shadow-xl text-white relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 p-8 opacity-10">
          <BrainCircuit className="h-32 w-32" />
        </div>
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-white/20 rounded-xl backdrop-blur-md">
              <BrainCircuit className="h-6 w-6 text-white" />
            </div>
            <h3 className="text-xl font-bold tracking-tight">Trợ lý tài chính AI</h3>
          </div>
          
          <AnimatePresence mode="wait">
            {insights ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="prose prose-invert max-w-none"
              >
                <div className="text-indigo-50 leading-relaxed whitespace-pre-wrap">
                  {insights}
                </div>
                <button
                  onClick={() => setInsights(null)}
                  className="mt-6 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-sm font-semibold transition-all"
                >
                  Làm mới phân tích
                </button>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-4"
              >
                <p className="text-indigo-100 max-w-2xl">
                  Hãy để AI phân tích tình hình tài chính và công việc của hai bạn để đưa ra những lời khuyên hữu ích nhất.
                </p>
                <button
                  onClick={getGeminiInsights}
                  disabled={isAnalyzing}
                  className="px-6 py-3 bg-white text-indigo-600 font-bold rounded-xl hover:bg-indigo-50 transition-all shadow-lg flex items-center disabled:opacity-50"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Đang phân tích dữ liệu...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-5 w-5" />
                      Nhận lời khuyên từ AI
                    </>
                  )}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-xl font-bold text-gray-900 flex items-center">
                <LineChart className="mr-2 h-5 w-5 text-indigo-600" />
                Dự báo tài chính (6 tháng)
              </h3>
              <p className="text-sm text-gray-500 mt-1">Dựa trên mức tiết kiệm trung bình tháng này</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Số dư dự kiến</p>
              <p className="text-lg font-black text-indigo-600">{formatCurrency(forecastData[5].balance)}</p>
            </div>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={forecastData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} tickFormatter={(val) => `${val / 1000000}M`} />
                <Tooltip
                  cursor={{ fill: '#f9fafb' }}
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                  formatter={(val: number) => [formatCurrency(val), 'Số dư dự kiến']}
                />
                <Bar dataKey="balance" radius={[8, 8, 0, 0]} barSize={60}>
                  {forecastData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 5 ? '#4f46e5' : '#e0e7ff'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
          <h3 className="text-xl font-bold text-gray-900 mb-8 flex items-center">
            <TrendingUp className="mr-2 h-5 w-5 text-emerald-500" />
            Phân bổ chi tiêu
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={Object.entries(
                    monthTransactions
                      .filter(t => t.type === 'expense')
                      .reduce((acc, t) => ({ ...acc, [t.category]: (acc[t.category] || 0) + t.amount }), {} as any)
                  ).map(([name, value]) => ({ name, value }))}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {COLORS.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                  formatter={(val: number) => formatCurrency(val)}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 space-y-3">
            {Object.entries(
              monthTransactions
                .filter(t => t.type === 'expense')
                .reduce((acc, t) => ({ ...acc, [t.category]: (acc[t.category] || 0) + t.amount }), {} as any)
            ).map(([name, value], index) => (
              <div key={name} className="flex items-center justify-between text-sm">
                <div className="flex items-center">
                  <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  <span className="text-gray-600">{name}</span>
                </div>
                <span className="font-semibold text-gray-900">{formatCurrency(value as number)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
          <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
            <Heart className="mr-2 h-5 w-5 text-pink-500" />
            Cột mốc kỷ niệm
          </h3>
          <div className="space-y-4">
            {milestones.length > 0 ? (
              milestones.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()).map((m) => (
                <div key={m.id} className="flex items-center gap-4 p-4 bg-pink-50/50 rounded-2xl border border-pink-100">
                  <div className="p-3 bg-white rounded-xl shadow-sm text-pink-600">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-gray-900">{m.title}</p>
                    <p className="text-xs text-gray-500">{format(parseISO(m.date), 'dd/MM/yyyy')}</p>
                  </div>
                  <div className="text-xs font-bold text-pink-600 uppercase tracking-wider">
                    {m.type === 'anniversary' ? 'Kỷ niệm' : m.type === 'financial' ? 'Tài chính' : 'Cá nhân'}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-400">
                <p className="text-sm">Chưa có cột mốc nào được ghi lại.</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
          <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
            <Target className="mr-2 h-5 w-5 text-indigo-600" />
            Mục tiêu ưu tiên
          </h3>
          <div className="space-y-6">
            {goals.slice(0, 2).map((goal) => {
              const progress = Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
              return (
                <div key={goal.id} className="space-y-2">
                  <div className="flex justify-between text-sm font-bold">
                    <span className="text-gray-900">{goal.title}</span>
                    <span className="text-indigo-600">{progress.toFixed(0)}%</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      className="h-full bg-indigo-600 rounded-full"
                    />
                  </div>
                </div>
              );
            })}
            {goals.length === 0 && (
              <div className="text-center py-8 text-gray-400">
                <p className="text-sm">Chưa có mục tiêu nào.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
