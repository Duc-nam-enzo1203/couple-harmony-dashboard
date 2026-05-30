import React from 'react';
import { auth, googleProvider, signInWithPopup } from '../firebase';
import { motion } from 'motion/react';
import { LogIn, Heart } from 'lucide-react';

export default function Auth() {
  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Login error:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-pink-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="max-w-md w-full bg-white/80 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20 text-center"
      >
        <div className="mb-8 flex justify-center">
          <div className="relative">
            <div className="absolute -inset-4 bg-indigo-500/20 rounded-full blur-2xl animate-pulse" />
            <div className="relative bg-indigo-600 p-4 rounded-2xl shadow-lg">
              <Heart className="h-10 w-10 text-white fill-white/20" />
            </div>
          </div>
        </div>

        <h1 className="text-3xl font-bold text-gray-900 mb-2 tracking-tight">Couple Harmony</h1>
        <p className="text-gray-600 mb-8 leading-relaxed">
          Quản lý tài chính, công việc và tài sản cùng nhau một cách minh bạch và hạnh phúc.
        </p>

        <button
          onClick={handleLogin}
          className="w-full flex items-center justify-center px-6 py-4 bg-gray-900 text-white font-semibold rounded-2xl hover:bg-gray-800 transition-all duration-300 shadow-xl hover:shadow-indigo-200/50 group"
        >
          <LogIn className="mr-3 h-5 w-5 group-hover:translate-x-1 transition-transform" />
          Đăng nhập với Google
        </button>

        <div className="mt-8 pt-8 border-t border-gray-100">
          <p className="text-xs text-gray-400 uppercase tracking-widest font-medium">
            An toàn • Riêng tư • Minh bạch
          </p>
        </div>
      </motion.div>
    </div>
  );
}
