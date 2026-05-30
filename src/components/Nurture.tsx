import React from 'react';
import { AppState, LoveNote, DateIdea } from '../types';
import { db, collection, addDoc, updateDoc, deleteDoc, doc, OperationType, handleFirestoreError } from '../firebase';
import { Heart, Sparkles, MessageSquare, Plus, Trash2, Calendar, Coffee, Utensils, Music, Camera, Loader2, BrainCircuit, CheckCircle2, Gift } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, parseISO } from 'date-fns';
import { GoogleGenAI } from "@google/genai";

interface NurtureProps {
  state: AppState;
}

export default function Nurture({ state }: NurtureProps) {
  const { notes, dateIdeas, user, partner } = state;
  const [isAddingNote, setIsAddingNote] = React.useState(false);
  const [isAddingIdea, setIsAddingIdea] = React.useState(false);
  const [isGeneratingIdea, setIsGeneratingIdea] = React.useState(false);

  const [noteForm, setNoteForm] = React.useState({
    content: '',
    type: 'love' as 'love' | 'gratitude' | 'apology',
  });

  const [ideaForm, setIdeaForm] = React.useState({
    title: '',
    description: '',
    cost: 'low' as 'free' | 'low' | 'medium' | 'high',
    category: 'Ăn uống',
  });

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      await addDoc(collection(db, 'notes'), {
        ...noteForm,
        fromId: user.uid,
        toId: partner?.uid || null,
        date: new Date().toISOString(),
      });
      setIsAddingNote(false);
      setNoteForm({ content: '', type: 'love' });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'notes');
    }
  };

  const handleAddIdea = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'dateIdeas'), {
        ...ideaForm,
        isCompleted: false,
      });
      setIsAddingIdea(false);
      setIdeaForm({ title: '', description: '', cost: 'low', category: 'Ăn uống' });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'dateIdeas');
    }
  };

  const toggleIdea = async (idea: DateIdea) => {
    try {
      await updateDoc(doc(db, 'dateIdeas', idea.id), {
        isCompleted: !idea.isCompleted,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'dateIdeas');
    }
  };

  const deleteNote = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'notes', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'notes');
    }
  };

  const generateAIDateIdea = async () => {
    setIsGeneratingIdea(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const prompt = `
        Hãy gợi ý 1 ý tưởng hẹn hò lãng mạn và sáng tạo cho một cặp đôi. 
        Ý tưởng nên bao gồm: Tiêu đề, Mô tả ngắn gọn, Phân loại (Ăn uống, Vận động, Nghệ thuật, Tại gia...), và Mức chi phí (free, low, medium, high).
        Trả lời bằng định dạng JSON: { "title": "...", "description": "...", "category": "...", "cost": "..." }
        Trả lời bằng tiếng Việt.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: { responseMimeType: "application/json" }
      });

      const idea = JSON.parse(response.text || '{}');
      if (idea.title) {
        await addDoc(collection(db, 'dateIdeas'), {
          ...idea,
          isCompleted: false,
        });
      }
    } catch (error) {
      console.error("AI Date Idea Error:", error);
    } finally {
      setIsGeneratingIdea(false);
    }
  };

  return (
    <div className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight flex items-center">
            Vun đắp tình cảm <Heart className="ml-2 h-6 w-6 text-rose-500 fill-rose-500" />
          </h2>
          <p className="text-gray-500 mt-1">Ghi lại những điều ngọt ngào và lên kế hoạch cho những buổi hẹn hò</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* Love Notes Section */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-gray-900 flex items-center">
              <MessageSquare className="mr-2 h-5 w-5 text-indigo-500" />
              Lời nhắn yêu thương
            </h3>
            <button
              onClick={() => setIsAddingNote(true)}
              className="p-2 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-100 transition-all"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>

          <AnimatePresence>
            {isAddingNote && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white p-6 rounded-3xl shadow-xl border border-indigo-100"
              >
                <form onSubmit={handleAddNote} className="space-y-4">
                  <div className="flex gap-2">
                    {['love', 'gratitude', 'apology'].map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setNoteForm({ ...noteForm, type: type as any })}
                        className={cn(
                          "px-3 py-1 rounded-full text-xs font-bold capitalize transition-all",
                          noteForm.type === type ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                        )}
                      >
                        {type === 'love' ? 'Yêu thương' : type === 'gratitude' ? 'Biết ơn' : 'Xin lỗi'}
                      </button>
                    ))}
                  </div>
                  <textarea
                    required
                    value={noteForm.content}
                    onChange={(e) => setNoteForm({ ...noteForm, content: e.target.value })}
                    placeholder="Viết điều gì đó ngọt ngào..."
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none min-h-[100px] resize-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setIsAddingNote(false)} className="px-4 py-2 text-gray-500 text-sm font-medium">Hủy</button>
                    <button type="submit" className="px-6 py-2 bg-indigo-600 text-white font-bold rounded-xl shadow-lg shadow-indigo-100">Gửi lời nhắn</button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
            {notes.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((note) => (
              <motion.div
                layout
                key={note.id}
                className={cn(
                  "p-6 rounded-3xl shadow-sm border relative group",
                  note.type === 'love' ? "bg-rose-50 border-rose-100" :
                  note.type === 'gratitude' ? "bg-emerald-50 border-emerald-100" : "bg-blue-50 border-blue-100"
                )}
              >
                <div className="flex items-center gap-2 mb-3">
                  <span className={cn(
                    "px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider",
                    note.type === 'love' ? "bg-rose-200 text-rose-700" :
                    note.type === 'gratitude' ? "bg-emerald-200 text-emerald-700" : "bg-blue-200 text-blue-700"
                  )}>
                    {note.type === 'love' ? 'Yêu thương' : note.type === 'gratitude' ? 'Biết ơn' : 'Xin lỗi'}
                  </span>
                  <span className="text-[10px] text-gray-400 font-medium">
                    {format(parseISO(note.date), 'dd/MM/yyyy HH:mm')}
                  </span>
                </div>
                <p className="text-gray-800 leading-relaxed italic">"{note.content}"</p>
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-6 w-6 rounded-full bg-white flex items-center justify-center text-[10px] font-bold text-gray-500 border border-gray-100">
                      {note.fromId === user?.uid ? 'Me' : 'You'}
                    </div>
                    <Heart className={cn("h-4 w-4", note.type === 'love' ? "text-rose-500 fill-rose-500" : "text-gray-300")} />
                  </div>
                  {note.fromId === user?.uid && (
                    <button onClick={() => deleteNote(note.id)} className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-rose-500 transition-all">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
            {notes.length === 0 && (
              <div className="py-10 text-center text-gray-400 italic">Chưa có lời nhắn nào. Hãy là người đầu tiên gửi đi yêu thương!</div>
            )}
          </div>
        </div>

        {/* Date Ideas Section */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-gray-900 flex items-center">
              <Calendar className="mr-2 h-5 w-5 text-rose-500" />
              Ý tưởng hẹn hò
            </h3>
            <div className="flex gap-2">
              <button
                onClick={generateAIDateIdea}
                disabled={isGeneratingIdea}
                className="p-2 bg-amber-50 text-amber-600 rounded-xl hover:bg-amber-100 transition-all flex items-center gap-2 text-xs font-bold disabled:opacity-50"
              >
                {isGeneratingIdea ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                AI Gợi ý
              </button>
              <button
                onClick={() => setIsAddingIdea(true)}
                className="p-2 bg-rose-50 text-rose-600 rounded-xl hover:bg-rose-100 transition-all"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>
          </div>

          <AnimatePresence>
            {isAddingIdea && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="bg-white p-6 rounded-3xl shadow-xl border border-rose-100"
              >
                <form onSubmit={handleAddIdea} className="space-y-4">
                  <input
                    required
                    value={ideaForm.title}
                    onChange={(e) => setIdeaForm({ ...ideaForm, title: e.target.value })}
                    placeholder="Tên ý tưởng (ví dụ: Đi xem phim, Ăn tối lãng mạn...)"
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rose-500 outline-none"
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <select
                      value={ideaForm.cost}
                      onChange={(e) => setIdeaForm({ ...ideaForm, cost: e.target.value as any })}
                      className="px-4 py-3 rounded-xl border border-gray-200 outline-none"
                    >
                      <option value="free">Miễn phí</option>
                      <option value="low">Rẻ</option>
                      <option value="medium">Trung bình</option>
                      <option value="high">Sang chảnh</option>
                    </select>
                    <input
                      value={ideaForm.category}
                      onChange={(e) => setIdeaForm({ ...ideaForm, category: e.target.value })}
                      placeholder="Phân loại"
                      className="px-4 py-3 rounded-xl border border-gray-200 outline-none"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setIsAddingIdea(false)} className="px-4 py-2 text-gray-500 text-sm font-medium">Hủy</button>
                    <button type="submit" className="px-6 py-2 bg-rose-600 text-white font-bold rounded-xl shadow-lg shadow-rose-100">Lưu ý tưởng</button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="grid grid-cols-1 gap-4">
            {dateIdeas.map((idea) => (
              <motion.div
                layout
                key={idea.id}
                className={cn(
                  "p-5 rounded-3xl border transition-all flex items-center justify-between group",
                  idea.isCompleted ? "bg-gray-50 border-gray-100 opacity-60" : "bg-white border-gray-100 hover:shadow-md"
                )}
              >
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "p-3 rounded-2xl",
                    idea.isCompleted ? "bg-gray-200 text-gray-400" : "bg-rose-50 text-rose-500"
                  )}>
                    {idea.category?.includes('Ăn') ? <Utensils className="h-5 w-5" /> :
                     idea.category?.includes('Phim') ? <Camera className="h-5 w-5" /> :
                     idea.category?.includes('Nhạc') ? <Music className="h-5 w-5" /> : <Coffee className="h-5 w-5" />}
                  </div>
                  <div>
                    <h4 className={cn("font-bold text-gray-900", idea.isCompleted && "line-through")}>{idea.title}</h4>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] font-bold text-gray-400 uppercase">{idea.category}</span>
                      <span className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">
                        {idea.cost === 'free' ? 'FREE' : idea.cost === 'low' ? '$' : idea.cost === 'medium' ? '$$' : '$$$'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleIdea(idea)}
                    className={cn(
                      "p-2 rounded-xl transition-all",
                      idea.isCompleted ? "text-emerald-500 bg-emerald-50" : "text-gray-300 hover:text-rose-500 hover:bg-rose-50"
                    )}
                  >
                    <CheckCircle2 className="h-6 w-6" />
                  </button>
                  <button
                    onClick={() => deleteDoc(doc(db, 'dateIdeas', idea.id))}
                    className="p-2 text-gray-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
