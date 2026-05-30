import React from 'react';
import { AppState, Mood } from '../types';
import { db, collection, addDoc, updateDoc, deleteDoc, doc, OperationType, handleFirestoreError } from '../firebase';
import { Smile, Frown, Meh, Angry, Zap, Heart, BrainCircuit, Loader2, Sparkles, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, parseISO, startOfDay, endOfDay, isSameDay } from 'date-fns';
import { GoogleGenAI } from "@google/genai";

interface MoodTrackerProps {
  state: AppState;
}

const moods = [
  { id: 'happy', icon: Smile, label: 'Hạnh phúc', color: 'text-emerald-500', bg: 'bg-emerald-50' },
  { id: 'neutral', icon: Meh, label: 'Bình thường', color: 'text-blue-500', bg: 'bg-blue-50' },
  { id: 'sad', icon: Frown, label: 'Buồn bã', color: 'text-indigo-500', bg: 'bg-indigo-50' },
  { id: 'stressed', icon: Zap, label: 'Căng thẳng', color: 'text-amber-500', bg: 'bg-amber-50' },
  { id: 'excited', icon: Heart, label: 'Hào hứng', color: 'text-rose-500', bg: 'bg-rose-50' },
];

export default function MoodTracker({ state }: MoodTrackerProps) {
  const { moods: allMoods, user, partner } = state;
  const [note, setNote] = React.useState('');
  const [isAnalyzing, setIsAnalyzing] = React.useState(false);
  const [analysis, setAnalysis] = React.useState<string | null>(null);

  const today = format(new Date(), 'yyyy-MM-dd');
  const userTodayMood = allMoods.find(m => m.userId === user?.uid && m.date === today);
  const partnerTodayMood = allMoods.find(m => m.userId === partner?.uid && m.date === today);

  const handleMoodCheckIn = async (moodId: string) => {
    if (!user) return;

    try {
      if (userTodayMood) {
        await updateDoc(doc(db, 'moods', userTodayMood.id), {
          mood: moodId,
          note: note || userTodayMood.note,
        });
      } else {
        await addDoc(collection(db, 'moods'), {
          userId: user.uid,
          date: today,
          mood: moodId,
          note: note,
        });
      }
      setNote('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'moods');
    }
  };

  const getAIAnalysis = async () => {
    setIsAnalyzing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const recentMoods = allMoods.slice(-10).map(m => ({
        user: m.userId === user?.uid ? 'User' : 'Partner',
        mood: m.mood,
        date: m.date,
        note: m.note
      }));

      const prompt = `
        Dưới đây là nhật ký tâm trạng gần đây của một cặp đôi:
        ${JSON.stringify(recentMoods)}

        Hãy đóng vai một chuyên gia tâm lý và tư vấn mối quan hệ. Hãy phân tích xu hướng tâm trạng của hai bạn và đưa ra 2-3 lời khuyên hoặc gợi ý hoạt động gắn kết (ví dụ: đi dạo, xem phim, nói chuyện sâu). Trả lời bằng tiếng Việt, định dạng Markdown, ngắn gọn và ấm áp.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });

      setAnalysis(response.text || "Không thể phân tích lúc này.");
    } catch (error) {
      console.error("Mood Analysis Error:", error);
      setAnalysis("Đã có lỗi xảy ra khi phân tích tâm trạng.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight flex items-center">
            Nhật ký tâm trạng <Smile className="ml-2 h-6 w-6 text-amber-500" />
          </h2>
          <p className="text-gray-500 mt-1">Lắng nghe và thấu hiểu cảm xúc của nhau mỗi ngày</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
          <h3 className="text-xl font-bold text-gray-900 mb-6">Hôm nay bạn cảm thấy thế nào?</h3>
          <div className="grid grid-cols-5 gap-4 mb-8">
            {moods.map((m) => {
              const Icon = m.icon;
              const isActive = userTodayMood?.mood === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => handleMoodCheckIn(m.id)}
                  className={cn(
                    "flex flex-col items-center p-4 rounded-2xl transition-all duration-300 group",
                    isActive ? cn(m.bg, m.color, "ring-2 ring-indigo-500 scale-105 shadow-md") : "hover:bg-gray-50 text-gray-400"
                  )}
                >
                  <Icon className={cn("h-8 w-8 mb-2 transition-all", isActive ? "scale-110" : "group-hover:scale-110")} />
                  <span className="text-xs font-bold">{m.label}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-4">
            <label className="text-sm font-semibold text-gray-700 flex items-center">
              <MessageSquare className="mr-2 h-4 w-4" />
              Ghi chú thêm (tùy chọn)
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Hôm nay có điều gì đặc biệt không?..."
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none min-h-[100px] resize-none"
            />
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                <img src={partner?.photoURL || ''} className="h-16 w-16 rounded-full border-4 border-white shadow-md" referrerPolicy="no-referrer" />
                <div className="absolute -bottom-1 -right-1 p-1 bg-white rounded-full shadow-sm">
                  {partnerTodayMood ? (
                    (() => {
                      const m = moods.find(mood => mood.id === partnerTodayMood.mood);
                      const Icon = m?.icon || Meh;
                      return <Icon className={cn("h-5 w-5", m?.color || "text-gray-400")} />;
                    })()
                  ) : <Meh className="h-5 w-5 text-gray-300" />}
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Tâm trạng của {partner?.displayName?.split(' ')[0]}</p>
                <h4 className="text-lg font-bold text-gray-900">
                  {partnerTodayMood ? moods.find(m => m.id === partnerTodayMood.mood)?.label : 'Chưa cập nhật'}
                </h4>
              </div>
            </div>
            {partnerTodayMood?.note && (
              <div className="max-w-[200px] p-3 bg-indigo-50 rounded-2xl text-xs text-indigo-700 italic">
                "{partnerTodayMood.note}"
              </div>
            )}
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
                  <Sparkles className="h-5 w-5 text-amber-300" />
                </div>
                <h3 className="text-xl font-bold">Thấu hiểu cùng AI</h3>
              </div>
              
              <AnimatePresence mode="wait">
                {analysis ? (
                  <motion.div
                    key="analysis"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="prose prose-invert prose-sm max-w-none"
                  >
                    <div className="bg-white/10 p-4 rounded-2xl backdrop-blur-sm border border-white/10">
                      {analysis}
                    </div>
                    <button
                      onClick={() => setAnalysis(null)}
                      className="mt-4 text-xs font-bold text-indigo-200 hover:text-white transition-all underline"
                    >
                      Phân tích lại
                    </button>
                  </motion.div>
                ) : (
                  <motion.div
                    key="cta"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="space-y-4"
                  >
                    <p className="text-indigo-100">
                      AI sẽ phân tích xu hướng tâm trạng gần đây của hai bạn để đưa ra những lời khuyên gắn kết.
                    </p>
                    <button
                      onClick={getAIAnalysis}
                      disabled={isAnalyzing}
                      className="px-6 py-3 bg-white text-indigo-600 font-bold rounded-xl hover:bg-indigo-50 transition-all shadow-lg flex items-center disabled:opacity-50"
                    >
                      {isAnalyzing ? (
                        <>
                          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                          Đang phân tích...
                        </>
                      ) : (
                        <>
                          <BrainCircuit className="mr-2 h-5 w-5" />
                          Phân tích tâm trạng
                        </>
                      )}
                    </button>
                  </motion.div>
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
