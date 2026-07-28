import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { CheckCircle2, HelpCircle, Trophy, X } from 'lucide-react';
import { EXPERIMENT_QUIZZES } from '../data/experimentsData';
import { Language } from '../types';
import { translations } from '../i18n/translations';
import { auth, saveQuizResult } from '../lib/firebase';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentLang: Language;
  experimentId: string;
}

export const QuizModal: React.FC<Props> = ({ isOpen, onClose, currentLang, experimentId }) => {
  const t = translations[currentLang];
  const quizzes = EXPERIMENT_QUIZZES[experimentId] || EXPERIMENT_QUIZZES['physics-circuit'];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  if (!isOpen) return null;

  const currentQ = quizzes[currentIndex];

  const handleSelect = (idx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(idx);
    if (idx === currentQ.correctAnswerIndex) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < quizzes.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
    } else {
      setIsFinished(true);
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
      if (auth.currentUser) {
        saveQuizResult(auth.currentUser.uid, experimentId, score, quizzes.length);
      }
    }
  };

  const handleResetQuiz = () => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setScore(0);
    setIsFinished(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg p-6 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-full hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {!isFinished ? (
          <div>
            <div className="flex items-center gap-2 text-violet-400 font-semibold text-xs mb-3">
              <HelpCircle className="w-4 h-4" />
              <span>
                {t.quizTitle} ({currentIndex + 1} / {quizzes.length})
              </span>
            </div>

            <h3 className="text-base font-bold text-white mb-4 leading-snug">
              {currentQ.question[currentLang]}
            </h3>

            <div className="space-y-2.5 mb-6">
              {currentQ.options[currentLang].map((opt, idx) => {
                let btnStyle = 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800';
                if (selectedOption !== null) {
                  if (idx === currentQ.correctAnswerIndex) {
                    btnStyle = 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-semibold';
                  } else if (idx === selectedOption) {
                    btnStyle = 'bg-red-500/20 border-red-500 text-red-300';
                  }
                }

                return (
                  <button
                    key={idx}
                    onClick={() => handleSelect(idx)}
                    className={`w-full text-left text-xs p-3.5 rounded-xl border transition-all ${btnStyle}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {selectedOption !== null && (
              <div className="mb-4 bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs text-slate-300">
                <span className="font-semibold text-cyan-400 block mb-0.5">Explanation:</span>
                {currentQ.explanation[currentLang]}
              </div>
            )}

            <button
              disabled={selectedOption === null}
              onClick={handleNext}
              className="w-full bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-bold text-xs py-3 rounded-xl transition-all shadow-lg shadow-violet-600/20"
            >
              {currentIndex + 1 < quizzes.length ? t.nextQuestion : t.submitQuiz}
            </button>
          </div>
        ) : (
          <div className="text-center py-6">
            <Trophy className="w-16 h-16 text-amber-400 mx-auto mb-3 animate-bounce" />
            <h3 className="text-xl font-bold text-white mb-1">{t.congrats}</h3>
            <p className="text-xs text-slate-400 mb-6">{t.score}</p>
            <div className="text-4xl font-extrabold font-mono text-cyan-400 mb-6">
              {score} / {quizzes.length}
            </div>
            <button
              onClick={handleResetQuiz}
              className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs px-6 py-3 rounded-xl transition-all"
            >
              Try Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
