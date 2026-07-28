import React, { useState, useEffect, useRef } from 'react';
import { Bot, Send, Sparkles, X, Minimize2, Maximize2, MessageSquare, Lightbulb, RefreshCw } from 'lucide-react';
import { Language } from '../types';
import { sanitizeText } from '../lib/security';

interface Message {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: string;
}

interface Props {
  currentLang: Language;
  experimentId: string;
  experimentTitle: string;
  isOpen: boolean;
  onClose: () => void;
  isSidebarCollapsed?: boolean;
}

// Pre-defined intelligent multilingual AI responses mapped to topics and languages
const KNOWLEDGE_BASE: Record<string, Record<Language, Array<{ qKey: string; question: string; answer: string }>>> = {
  'physics-circuit': {
    en: [
      {
        qKey: 'ohms_law',
        question: "How does Ohm's Law work here?",
        answer: "Ohm's Law states that Voltage (V) = Current (I) × Resistance (R). When you increase Voltage or decrease Resistance, the current flow increases, causing electrons to move faster and light bulbs to glow brighter!",
      },
      {
        qKey: 'power_loss',
        question: 'What is Power Dissipation (P)?',
        answer: 'Power equals Voltage times Current (P = V × I). The energy dissipated by the resistor is converted into heat and light. At high voltages, watch out for thermal overloads!',
      },
      {
        qKey: 'switch',
        question: 'Why does opening the switch stop the circuit?',
        answer: 'Opening the switch creates an infinite resistance air gap. Electrons cannot jump across, halting the current flow completely.',
      },
    ],
    am: [
      {
        qKey: 'ohms_law',
        question: 'የኦህም ህግ እዚህ እንዴት ይሰራሉ?',
        answer: 'የኦህም ህግ (V = I × R) ይላል። ቮልቴጅን ሲጨምሩ ወይም ሬዚስታንስን ሲቀንሱ፣ የኤሌክትሪክ ፍሰት (Current) ይጨምራል፤ አምፑሉም በበለጠ ያበራል!',
      },
      {
        qKey: 'power_loss',
        question: 'የኤሌክትሪክ ፓወር (P) ምንድን ነው?',
        answer: 'ፓወር (P = V × I) ከቮልቴጅ እና ካረንት ብዜት ጋር እኩል ነው። በሬዚስተሩ የሚበተነው ኢነርጂ ወደ ብርሃን እና ሙቀት ይቀየራል።',
      },
    ],
    om: [
      {
        qKey: 'ohms_law',
        question: "Seerri Ohm asitti akkamitti hojjeta?",
        answer: "Seerri Ohm (V = I × R) jedha. Volteejii yoo dabaltan ykn mormii yoo hir'istan dhangala'aan elektriikii (I) ni dabala!",
      },
      {
        qKey: 'power_loss',
        question: 'Humni Elektriikii (P) maali?',
        answer: 'Humni (P = V × I) baay\'ina Volteejii fi Dhangala\'aa walqixa. Anogaan uumamu gara hoo\'aa fi ifaatti jijjiirama.',
      },
    ],
  },
  'physics-pendulum': {
    en: [
      {
        qKey: 'period',
        question: 'What determines the pendulum period (T)?',
        answer: 'The period of a simple pendulum depends ONLY on its Length (L) and Acceleration due to Gravity (g): T = 2π√(L/g). Interestingly, Bob Mass (m) does not affect the oscillation period!',
      },
      {
        qKey: 'gravity',
        question: 'How does gravity on Moon or Mars affect motion?',
        answer: 'Lower gravity (Moon g=1.62 m/s²) weakens the restoring force, making the pendulum swing much slower and extending its period!',
      },
    ],
    am: [
      {
        qKey: 'period',
        question: 'የፔንዱለም የጊዜ ርዝመት (T) በምን ይወሰናል?',
        answer: 'የፔንዱለም ጊዜ በገመዱ ርዝመት (L) እና በስበት ኃይል (g) ላይ ብቻ ይወሰናል T = 2π√(L/g)። የቦቡ ኤለመንት ክብደት ጊዜውን አይቀይረውም።',
      },
    ],
    om: [
      {
        qKey: 'period',
        question: "Yeroon Pendulum (T) maaliin murtaa'a?",
        answer: "Yeroon pendulum Dheerina fo'aa (L) fi Harkisa lafaa (g) irratti qofa hundaa'a: T = 2π√(L/g). Ulfaatinni bob yeroo swinging hin jijjiiru!",
      },
    ],
  },
  'chem-titration': {
    en: [
      {
        qKey: 'equivalence',
        question: 'What is the equivalence point in titration?',
        answer: 'The equivalence point occurs when moles of Base (OH⁻) added exactly equal the moles of Acid (H⁺) in the flask. At this neutral moment (pH ~ 7.0), the indicator changes color instantly!',
      },
      {
        qKey: 'indicator',
        question: 'Why does Phenolphthalein turn pink?',
        answer: 'Phenolphthalein is a weak organic acid that loses protons at pH > 8.2, altering its chemical absorption spectrum to reflect vibrant magenta/pink light.',
      },
    ],
    am: [
      {
        qKey: 'equivalence',
        question: 'በታይትሬሽን ውስጥ የዕኩልነት ነጥብ (Equivalence Point) ምንድን ነው?',
        answer: 'የዕኩልነት ነጥብ የሚከሰተው የተጨመረው ቤዝ (OH⁻) እና አሲዱ (H⁺) ሙሉ በሙሉ ሲመጣጠኑ እና ሲቀላቀሉ ነው (pH ~ 7.0)። በዚህ ጊዜ ጠቋሚው ቀለም ይይዛል።',
      },
    ],
    om: [
      {
        qKey: 'equivalence',
        question: 'Gahiinsi Walqixxummaa (Equivalence Point) maali?',
        answer: 'Qabxiin walqixxummaa kan uumamu mooliin beezii dabalame fi mooliin asiidaa yoo guutummaatti wal-simateeti (pH ~ 7.0).',
      },
    ],
  },
  'bio-cell': {
    en: [
      {
        qKey: 'organelles',
        question: 'What are the key organelles shown?',
        answer: 'You can observe the Nucleus (contains chromatin genetic code), Mitochondria (ATP energy generators), Endoplasmic Reticulum (protein synthesis), and Cell Membrane!',
      },
      {
        qKey: 'plant_vs_animal',
        question: 'Difference between Plant and Animal cells?',
        answer: 'Plant cells feature a rigid Cellulose Cell Wall, large central Vacuole, and Chloroplasts for photosynthesis, whereas animal cells lack cell walls and chloroplasts.',
      },
    ],
    am: [
      {
        qKey: 'organelles',
        question: 'እዚህ የታዩት ዋና ዋና ኦርጋኔሎች የትኞቹ ናቸው?',
        answer: 'ኒውክሊየስ (የዘረመል መመሪያ ይዟል)፣ ማይቶኮንድሪያ (ኢነርጂ ያመነጫል) እና ሴል ሜምብሬን በግልጽ ይታያሉ።',
      },
    ],
    om: [
      {
        qKey: 'organelles',
        question: 'Orgaaneelonni ijoo asitti mul\'atan kamfa\'i?',
        answer: 'Nuukliyaasii (dhaala genetikiiti qaba), Mitokondriyaa (anogaa ATP uuma) fi Meembireenii seelii mul\'atu.',
      },
    ],
  },
};

export const AIChatbotWidget: React.FC<Props> = ({
  currentLang,
  experimentId,
  experimentTitle,
  isOpen,
  onClose,
  isSidebarCollapsed,
}) => {
  const [isMinimized, setIsMinimized] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Initialize greeting upon language or experiment change
  useEffect(() => {
    const greetings: Record<Language, string> = {
      en: `Hello! I am your AI Lab Tutor for ${experimentTitle}. I am an all-in-one Science and Academic Tutor. Ask me any questions on Physics, Chemistry, Biology, Mathematics, scientific formulas, or step-by-step calculations!`,
      am: `ሰላም! እኔ ለ ${experimentTitle} የሳይንስ ረዳትዎ ነኝ። እኔ የሁሉም ሳይንሶች እና አካዳሚክ ትምህርቶች ረዳት ነኝ። ፊዚክስ፣ ኬሚስትሪ፣ ባዮሎጂ፣ ሂሳብ (ማትስ)፣ ቀመሮች ወይም ደረጃ በደረጃ ስሌቶች ጥያቄዎችን ይጠይቁኝ!`,
      om: `Akkam! Ani gargaaraa saayinsii keessan kan ${experimentTitle} ti. Ani gargaaraa saayinsii fi barnootaa hundaati. Physics, Chemistry, Biology, Mathematics, foormulaa ykn herrega gadi fageenyaan na gaafadhaa!`,
    };

    setMessages([
      {
        id: 'init_1',
        sender: 'ai',
        text: greetings[currentLang] || greetings.en,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  }, [currentLang, experimentId, experimentTitle]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen, isLoading]);

  const currentKnowledge = KNOWLEDGE_BASE[experimentId]?.[currentLang] || KNOWLEDGE_BASE['physics-circuit']?.[currentLang] || [];

  const handleSendMessage = async (textToSend?: string) => {
    const rawQuery = textToSend || input;
    if (!rawQuery.trim() || isLoading) return;

    const query = sanitizeText(rawQuery.trim());

    const userMsg: Message = {
      id: 'usr_' + Date.now(),
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: query,
          history: messages.map((m) => ({ sender: m.sender, text: m.text })),
          language: currentLang,
          experimentTitle,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch AI response');
      }

      const data = await response.json();
      
      const aiMsg: Message = {
        id: 'ai_' + Date.now(),
        sender: 'ai',
        text: data.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      console.warn('Backend chat error, falling back to local simulation facts:', err);
      
      // Dynamic offline fallback
      let matchedAns = '';
      const isAmharicInput = /[\u1200-\u137F]/.test(query);
      const isOromoInput = /\b(akkam|maal|maali|seera|hojjeta|dabala|isa|dhangalaa|gaaffii|oromoo|galatoomi|sirriidha|fayyaa|mormii|volteejii|anogaa|seelii|asiida|beezii)\b/i.test(query) || currentLang === 'om';

      const matchedItem = currentKnowledge.find((k) =>
        query.toLowerCase().includes(k.qKey.toLowerCase()) ||
        query.toLowerCase().includes(k.question.toLowerCase().slice(0, 10))
      );

      if (matchedItem) {
        matchedAns = matchedItem.answer;
      } else {
        if (isAmharicInput || currentLang === 'am') {
          matchedAns = `ስለ ${experimentTitle} ላቀረቡት ጥያቄ፦ በ3D ሞዴሉ ላይ ተለዋዋጮችን (variables) በመቀየር የቀጥታ ለውጡንና የሳይንስ ህጉን በ3D ላብራቶሪው መመልከት ይችላሉ። ሌላ ምን ማወቅ ይፈልጋሉ?`;
        } else if (isOromoInput) {
          matchedAns = `Gaaffii keessan kan ${experimentTitle} ilaalchisee: Jijjiiramoota keessoo 3D irratti faayidaa sammuun hordofuun seera saayinsii ilaaluu dandeessu. Gaaffii dabalataa qabduu?`;
        } else {
          matchedAns = `Regarding your question on ${experimentTitle}: You can dynamically adjust parameter sliders in the 3D control panel to observe real-time state changes and test scientific hypotheses! What else would you like to explore?`;
        }
      }

      const aiMsg: Message = {
        id: 'ai_fallback_' + Date.now(),
        sender: 'ai',
        text: matchedAns,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className={`fixed ${
        isSidebarCollapsed ? 'left-4 sm:left-20' : 'left-4 md:left-[332px]'
      } bottom-4 z-50 bg-slate-900/95 border border-cyan-500/40 rounded-3xl shadow-2xl shadow-black/90 backdrop-blur-2xl transition-all duration-300 flex flex-col ${
        isMinimized ? 'w-72 h-16' : 'w-80 sm:w-96 h-[480px]'
      }`}
    >
      {/* Header */}
      <div className="p-4 border-b border-white/10 flex items-center justify-between bg-white/5 rounded-t-3xl shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/20">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
              <span>AI Lab Tutor</span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            </h4>
            <p className="text-[10px] text-cyan-300 font-mono truncate max-w-[150px]">{experimentTitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsMinimized(!isMinimized)}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
          >
            {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
          </button>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          {/* Quick Question Pills */}
          {currentKnowledge.length > 0 && (
            <div className="px-3 pt-2.5 pb-1 border-b border-white/5 flex gap-1.5 overflow-x-auto scrollbar-none shrink-0 bg-slate-950/40">
              {currentKnowledge.map((k) => (
                <button
                  key={k.qKey}
                  onClick={() => handleSendMessage(k.question)}
                  className="flex-shrink-0 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 text-[10px] px-2.5 py-1 rounded-full font-medium transition-all flex items-center gap-1 truncate max-w-[180px]"
                >
                  <Lightbulb className="w-3 h-3 text-amber-300 flex-shrink-0" />
                  <span className="truncate">{k.question}</span>
                </button>
              ))}
            </div>
          )}

          {/* Messages Container */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 font-sans text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`p-3 rounded-2xl max-w-[85%] leading-relaxed ${
                    m.sender === 'user'
                      ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-br-xs shadow-md'
                      : 'bg-white/10 text-slate-100 rounded-bl-xs border border-white/10 backdrop-blur-md'
                  }`}
                >
                  {m.text}
                </div>
                <span className="text-[9px] text-slate-500 font-mono mt-1 px-1">{m.timestamp}</span>
              </div>
            ))}
            {isLoading && (
              <div className="flex flex-col items-start">
                <div className="p-3 rounded-2xl bg-white/10 text-slate-300 rounded-bl-xs border border-white/10 backdrop-blur-md flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-3 border-t border-white/10 bg-slate-950/60 rounded-b-3xl flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              placeholder={
                currentLang === 'am'
                  ? 'ጥያቄዎን እዚህ ይጻፉ...'
                  : currentLang === 'om'
                  ? 'Gaaffii keessan barreessaa...'
                  : 'Ask AI Lab Tutor...'
              }
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 backdrop-blur-md"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 p-2 rounded-xl transition-all shadow-md shadow-cyan-500/20"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </>
      )}
    </div>
  );
};
