import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Sparkles, Minimize2 } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  timestamp: Date;
}

export function AIAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: 'Olá! Sou seu assistente inteligente. Como posso ajudá-lo hoje?',
      sender: 'ai',
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const getAIResponse = (userMessage: string): string => {
    const lowerMessage = userMessage.toLowerCase();

    if (lowerMessage.includes('colaborador') || lowerMessage.includes('consultor')) {
      return 'Para gerenciar colaboradores, acesse a página "Colaboradores" no menu lateral. Lá você pode adicionar novos colaboradores, importar via Excel, e ativar/desativar usuários.';
    }
    if (lowerMessage.includes('meta') || lowerMessage.includes('objetivo')) {
      return 'Na seção "Metas" você pode definir e acompanhar objetivos para sua equipe. Configure metas individuais ou coletivas e monitore o progresso em tempo real.';
    }
    if (lowerMessage.includes('feedback')) {
      return 'O sistema de feedbacks permite que você forneça avaliações estruturadas para sua equipe. Acesse "Feedbacks" para criar novos feedbacks ou visualizar histórico.';
    }
    if (lowerMessage.includes('treinamento')) {
      return 'Na área de "Treinamentos" você pode criar programas de capacitação, atribuir cursos e acompanhar o progresso da equipe.';
    }
    if (lowerMessage.includes('mentoria')) {
      return 'O módulo de "Mentorias" facilita o pareamento entre mentores e mentorados, com agendamento de sessões e acompanhamento de evolução.';
    }
    if (lowerMessage.includes('excel') || lowerMessage.includes('importar')) {
      return 'Para importar dados via Excel, vá até "Colaboradores" e clique em "Importar Excel". O arquivo deve conter as colunas: Nome, Função e Produto.';
    }
    if (lowerMessage.includes('dashboard') || lowerMessage.includes('painel')) {
      return 'O Dashboard fornece uma visão geral do sistema com métricas importantes, incluindo total de colaboradores, feedbacks, treinamentos e metas ativas.';
    }
    if (lowerMessage.includes('tema') || lowerMessage.includes('cor') || lowerMessage.includes('escuro') || lowerMessage.includes('claro')) {
      return 'Você pode alternar entre tema escuro e claro usando o botão de tema no canto superior direito da tela.';
    }
    if (lowerMessage.includes('ajuda') || lowerMessage.includes('help')) {
      return 'Estou aqui para ajudar! Posso responder dúvidas sobre:\n- Gerenciamento de colaboradores\n- Metas e objetivos\n- Feedbacks e avaliações\n- Treinamentos\n- Mentorias\n- Importação de dados\n\nO que você gostaria de saber?';
    }

    return 'Entendo sua pergunta. Como assistente do sistema de gestão HAG, posso ajudá-lo com informações sobre colaboradores, metas, feedbacks, treinamentos e mentorias. Pode me fazer uma pergunta mais específica?';
  };

  const handleSend = () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: input,
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    setTimeout(() => {
      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        text: getAIResponse(input),
        sender: 'ai',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, aiResponse]);
      setIsTyping(false);
    }, 1000 + Math.random() * 1000);
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-4 right-4 sm:bottom-6 sm:right-6 p-3 sm:p-4 rounded-full shadow-2xl transition-all duration-300 hover:scale-110 z-50 ${
          theme === 'dark'
            ? 'bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400'
            : 'bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700'
        }`}
      >
        <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
        <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full animate-pulse" />
      </button>
    );
  }

  return (
    <div
      className={`fixed bottom-4 right-4 sm:bottom-6 sm:right-6 w-[calc(100vw-2rem)] sm:w-96 shadow-2xl rounded-2xl overflow-hidden z-50 transition-all duration-300 ${
        isMinimized ? 'h-16' : 'h-[600px]'
      } ${
        theme === 'dark'
          ? 'bg-gray-900 border-2 border-cyan-500/30'
          : 'bg-white border-2 border-blue-200'
      }`}
    >
      <div
        className={`p-4 flex items-center justify-between ${
          theme === 'dark'
            ? 'bg-gradient-to-r from-gray-800 to-gray-900 border-b border-cyan-500/30'
            : 'bg-gradient-to-r from-blue-500 to-indigo-600 border-b border-blue-300'
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="relative">
            <Sparkles className="w-6 h-6 text-cyan-400 animate-pulse" />
            <div className="absolute inset-0 bg-cyan-400 blur-xl opacity-50" />
          </div>
          <div>
            <h3 className="font-bold text-white">Assistente IA</h3>
            <p className="text-xs text-cyan-200">Online e pronto para ajudar</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsMinimized(!isMinimized)}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <Minimize2 className="w-4 h-4 text-white" />
          </button>
          <button
            onClick={() => setIsOpen(false)}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          <div className={`h-[calc(100%-8rem)] overflow-y-auto p-4 space-y-4 ${
            theme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'
          }`}>
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] p-3 rounded-2xl ${
                    message.sender === 'user'
                      ? theme === 'dark'
                        ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white'
                        : 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white'
                      : theme === 'dark'
                      ? 'bg-gray-800 text-gray-100 border border-cyan-500/20'
                      : 'bg-white text-gray-800 border border-gray-200'
                  }`}
                >
                  <p className="text-sm whitespace-pre-line">{message.text}</p>
                  <p className={`text-xs mt-1 ${
                    message.sender === 'user'
                      ? 'text-cyan-100'
                      : theme === 'dark'
                      ? 'text-gray-400'
                      : 'text-gray-500'
                  }`}>
                    {message.timestamp.toLocaleTimeString('pt-BR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex justify-start">
                <div className={`p-3 rounded-2xl ${
                  theme === 'dark'
                    ? 'bg-gray-800 border border-cyan-500/20'
                    : 'bg-white border border-gray-200'
                }`}>
                  <div className="flex gap-1">
                    <div className={`w-2 h-2 rounded-full animate-bounce ${
                      theme === 'dark' ? 'bg-cyan-400' : 'bg-blue-500'
                    }`} style={{ animationDelay: '0ms' }} />
                    <div className={`w-2 h-2 rounded-full animate-bounce ${
                      theme === 'dark' ? 'bg-cyan-400' : 'bg-blue-500'
                    }`} style={{ animationDelay: '150ms' }} />
                    <div className={`w-2 h-2 rounded-full animate-bounce ${
                      theme === 'dark' ? 'bg-cyan-400' : 'bg-blue-500'
                    }`} style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className={`p-4 border-t ${
            theme === 'dark'
              ? 'bg-gray-800 border-cyan-500/30'
              : 'bg-white border-gray-200'
          }`}>
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Digite sua mensagem..."
                className={`flex-1 px-4 py-2 rounded-xl focus:outline-none focus:ring-2 transition-all ${
                  theme === 'dark'
                    ? 'bg-gray-900 text-white border border-cyan-500/30 focus:ring-cyan-500 placeholder-gray-500'
                    : 'bg-gray-50 text-gray-900 border border-gray-300 focus:ring-blue-500 placeholder-gray-400'
                }`}
              />
              <button
                onClick={handleSend}
                disabled={!input.trim()}
                className={`p-2 rounded-xl transition-all disabled:opacity-50 ${
                  theme === 'dark'
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400'
                    : 'bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700'
                }`}
              >
                <Send className="w-5 h-5 text-white" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
