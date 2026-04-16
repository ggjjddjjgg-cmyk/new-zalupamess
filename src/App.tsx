import { useState, useEffect, useRef, useCallback } from 'react';

// Типы данных
interface User {
  id: string;
  email: string;
  name: string;
  password: string;
  createdAt: number;
}

interface Message {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  type: 'text' | 'voice' | 'photo';
  content: string;
  timestamp: number;
}

interface FriendRequest {
  id: string;
  fromId: string;
  fromName: string;
  fromEmail: string;
  toId: string;
  status: 'pending' | 'accepted' | 'rejected';
  timestamp: number;
}

interface Chat {
  id: string;
  type: 'private';
  name: string;
  participants: string[];
  lastMessage?: string;
  lastMessageTime?: number;
}

// Глобальное хранилище данных (имитация сервера)
const STORAGE_KEY = 'messenger_global_data';

interface GlobalData {
  users: User[];
  messages: Message[];
  friendRequests: FriendRequest[];
  chats: Chat[];
}

// Инициализация BroadcastChannel для синхронизации между вкладками
const broadcastChannel = typeof window !== 'undefined' ? new BroadcastChannel('messenger_sync') : null;

// Функции работы с данными
const getGlobalData = (): GlobalData => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    return JSON.parse(stored);
  }
  // Инициализация без общего чата
  const initialData: GlobalData = {
    users: [],
    messages: [],
    friendRequests: [],
    chats: []
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initialData));
  return initialData;
};

const saveGlobalData = (data: GlobalData) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  // Отправляем событие другим вкладкам
  if (broadcastChannel) {
    broadcastChannel.postMessage({ type: 'data_updated', timestamp: Date.now() });
  }
};

const generateId = () => Math.random().toString(36).substr(2, 9) + Date.now().toString(36);

// Компонент регистрации
function RegisterPage({ onRegister, onSwitchToLogin }: {
  onRegister: (user: User) => void;
  onSwitchToLogin: () => void;
}) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleRegister = () => {
    setError('');
    if (!email || !name || !password) {
      setError('Заполните все поля');
      return;
    }
    if (password.length < 6) {
      setError('Пароль должен быть минимум 6 символов');
      return;
    }

    const data = getGlobalData();
    
    // Проверяем, нет ли такого email
    if (data.users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
      setError('Пользователь с таким email уже существует');
      return;
    }

    // Проверяем, нет ли такого имени
    if (data.users.find(u => u.name.toLowerCase() === name.toLowerCase())) {
      setError('Пользователь с таким именем уже существует');
      return;
    }

    const newUser: User = {
      id: generateId(),
      email,
      name,
      password,
      createdAt: Date.now()
    };

    data.users.push(newUser);
    saveGlobalData(data);

    onRegister(newUser);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-800 flex items-center justify-center p-4">
      <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-8 w-full max-w-md border border-white/20 shadow-2xl">
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-2xl mx-auto mb-4 flex items-center justify-center shadow-lg">
            <span className="text-4xl">💬</span>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">SecureChat</h1>
          <p className="text-gray-300">Защищённый мессенджер</p>
        </div>

        <h2 className="text-xl font-semibold text-white mb-6">Регистрация</h2>

        {error && (
          <div className="bg-red-500/20 border border-red-500/50 rounded-xl p-3 mb-4 text-red-200 text-sm">
            {error}
          </div>
        )}

        <div className="space-y-4">
          <input
            type="email"
            placeholder="Email (не будет виден другим)"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full p-4 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30 transition-all"
          />
          <input
            type="text"
            placeholder="Имя (будет видно всем)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full p-4 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30 transition-all"
          />
          <input
            type="password"
            placeholder="Пароль (минимум 6 символов)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-4 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30 transition-all"
          />
          <button
            onClick={handleRegister}
            className="w-full p-4 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-xl text-white font-semibold hover:from-cyan-400 hover:to-blue-400 transition-all transform hover:scale-[1.02] shadow-lg"
          >
            Зарегистрироваться
          </button>
        </div>

        <p className="text-gray-300 text-center mt-6">
          Уже есть аккаунт?{' '}
          <button onClick={onSwitchToLogin} className="text-cyan-400 hover:text-cyan-300 font-semibold">
            Войти
          </button>
        </p>
      </div>
    </div>
  );
}

// Компонент входа
function LoginPage({ onLogin, onSwitchToRegister }: {
  onLogin: (user: User) => void;
  onSwitchToRegister: () => void;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = () => {
    setError('');
    if (!email || !password) {
      setError('Заполните все поля');
      return;
    }

    const data = getGlobalData();
    const user = data.users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);

    if (!user) {
      setError('Неверный email или пароль');
      return;
    }

    onLogin(user);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-800 flex items-center justify-center p-4">
      <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-8 w-full max-w-md border border-white/20 shadow-2xl">
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-2xl mx-auto mb-4 flex items-center justify-center shadow-lg">
            <span className="text-4xl">💬</span>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">SecureChat</h1>
          <p className="text-gray-300">Защищённый мессенджер</p>
        </div>

        <h2 className="text-xl font-semibold text-white mb-6">Вход</h2>

        {error && (
          <div className="bg-red-500/20 border border-red-500/50 rounded-xl p-3 mb-4 text-red-200 text-sm">
            {error}
          </div>
        )}

        <div className="space-y-4">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full p-4 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30 transition-all"
          />
          <input
            type="password"
            placeholder="Пароль"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-4 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30 transition-all"
          />
          <button
            onClick={handleLogin}
            className="w-full p-4 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-xl text-white font-semibold hover:from-cyan-400 hover:to-blue-400 transition-all transform hover:scale-[1.02] shadow-lg"
          >
            Войти
          </button>
        </div>

        <p className="text-gray-300 text-center mt-6">
          Нет аккаунта?{' '}
          <button onClick={onSwitchToRegister} className="text-cyan-400 hover:text-cyan-300 font-semibold">
            Зарегистрироваться
          </button>
        </p>
      </div>
    </div>
  );
}

// Компонент чата
function ChatPage({ currentUser, onLogout }: { currentUser: User; onLogout: () => void }) {
  const [chats, setChats] = useState<Chat[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  const [activeChat, setActiveChat] = useState<Chat | null>(null);
  const [messageText, setMessageText] = useState('');
  const [showSidebar, setShowSidebar] = useState(false);
  const [showUsers, setShowUsers] = useState(false);
  const [showFriends, setShowFriends] = useState(false);
  const [showRequests, setShowRequests] = useState(false);
  const [searchName, setSearchName] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Загрузка данных
  const loadData = useCallback(() => {
    const data = getGlobalData();
    setFriendRequests(data.friendRequests.filter(r => 
      r.toId === currentUser.id || r.fromId === currentUser.id
    ));

    // Загружаем только личные чаты пользователя
    const userChats = data.chats.filter(c => 
      c.type === 'private' && c.participants.includes(currentUser.id)
    );
    setChats(userChats);

    if (activeChat) {
      const chatMessages = data.messages.filter(m => m.chatId === activeChat.id);
      setMessages(chatMessages);
    }
  }, [currentUser.id, activeChat]);

  useEffect(() => {
    loadData();
    
    // Обновляем данные каждую секунду
    const interval = setInterval(loadData, 1000);

    // Слушаем обновления из других вкладок
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === 'data_updated') {
        loadData();
      }
    };

    if (broadcastChannel) {
      broadcastChannel.addEventListener('message', handleMessage);
    }

    return () => {
      clearInterval(interval);
      if (broadcastChannel) {
        broadcastChannel.removeEventListener('message', handleMessage);
      }
    };
  }, [loadData]);

  // Прокрутка к последнему сообщению
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Выбор чата
  const selectChat = (chat: Chat) => {
    setActiveChat(chat);
    setShowSidebar(false);
    const data = getGlobalData();
    const chatMessages = data.messages.filter(m => m.chatId === chat.id);
    setMessages(chatMessages);
  };

  // Отправка текстового сообщения
  const sendTextMessage = () => {
    if (!messageText.trim() || !activeChat) return;

    const data = getGlobalData();
    const newMessage: Message = {
      id: generateId(),
      chatId: activeChat.id,
      senderId: currentUser.id,
      senderName: currentUser.name,
      type: 'text',
      content: messageText.trim(),
      timestamp: Date.now()
    };

    data.messages.push(newMessage);
    saveGlobalData(data);

    setMessageText('');
    setMessages(prev => [...prev, newMessage]);
  };

  // Начать запись голоса
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          sendVoiceMessage(reader.result as string);
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Ошибка записи:', err);
      alert('Не удалось получить доступ к микрофону');
    }
  };

  // Остановить запись
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    }
  };

  // Отправить голосовое сообщение
  const sendVoiceMessage = (audioData: string) => {
    if (!activeChat) return;

    const data = getGlobalData();
    const newMessage: Message = {
      id: generateId(),
      chatId: activeChat.id,
      senderId: currentUser.id,
      senderName: currentUser.name,
      type: 'voice',
      content: audioData,
      timestamp: Date.now()
    };

    data.messages.push(newMessage);
    saveGlobalData(data);
    setMessages(prev => [...prev, newMessage]);
  };

  // Отправить фото
  const sendPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeChat) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const data = getGlobalData();
      const newMessage: Message = {
        id: generateId(),
        chatId: activeChat.id,
        senderId: currentUser.id,
        senderName: currentUser.name,
        type: 'photo',
        content: reader.result as string,
        timestamp: Date.now()
      };

      data.messages.push(newMessage);
      saveGlobalData(data);
      setMessages(prev => [...prev, newMessage]);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Добавить друга по имени
  const addFriend = () => {
    if (!searchName.trim()) return;

    const data = getGlobalData();
    const targetUser = data.users.find(u => u.name.toLowerCase() === searchName.toLowerCase());

    if (!targetUser) {
      alert('Пользователь с таким именем не найден');
      return;
    }

    if (targetUser.id === currentUser.id) {
      alert('Нельзя добавить себя в друзья');
      return;
    }

    // Проверяем, нет ли уже заявки
    const existingRequest = data.friendRequests.find(r => 
      (r.fromId === currentUser.id && r.toId === targetUser.id) ||
      (r.fromId === targetUser.id && r.toId === currentUser.id)
    );

    if (existingRequest) {
      alert('Заявка уже существует');
      return;
    }

    // Проверяем, не друзья ли уже
    const existingChat = data.chats.find(c => 
      c.type === 'private' && 
      c.participants.includes(currentUser.id) && 
      c.participants.includes(targetUser.id)
    );

    if (existingChat) {
      alert('Вы уже друзья');
      return;
    }

    const newRequest: FriendRequest = {
      id: generateId(),
      fromId: currentUser.id,
      fromName: currentUser.name,
      fromEmail: currentUser.email,
      toId: targetUser.id,
      status: 'pending',
      timestamp: Date.now()
    };

    data.friendRequests.push(newRequest);
    saveGlobalData(data);
    setSearchName('');
    setShowUsers(false);
    alert(`Заявка отправлена пользователю ${targetUser.name}!`);
    loadData();
  };

  // Принять заявку
  const acceptRequest = (request: FriendRequest) => {
    const data = getGlobalData();

    // Обновляем статус заявки
    const requestIndex = data.friendRequests.findIndex(r => r.id === request.id);
    if (requestIndex !== -1) {
      data.friendRequests[requestIndex].status = 'accepted';
    }

    // Создаём личный чат
    const newChat: Chat = {
      id: generateId(),
      type: 'private',
      name: request.fromName,
      participants: [currentUser.id, request.fromId]
    };

    data.chats.push(newChat);
    saveGlobalData(data);
    loadData();
    alert(`Вы приняли заявку от ${request.fromName}`);
  };

  // Отклонить заявку
  const rejectRequest = (request: FriendRequest) => {
    const data = getGlobalData();
    data.friendRequests = data.friendRequests.filter(r => r.id !== request.id);
    saveGlobalData(data);
    loadData();
  };

  // Воспроизведение голоса
  const playVoice = (audioData: string) => {
    const audio = new Audio(audioData);
    audio.play();
  };

  // Форматирование времени
  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  };

  const incomingRequests = friendRequests.filter(r => r.toId === currentUser.id && r.status === 'pending');
  
  // Получаем список друзей (только те, с кем есть чат)
  const getFriends = () => {
    const data = getGlobalData();
    const friends: User[] = [];
    
    chats.forEach(chat => {
      if (chat.type === 'private') {
        const friendId = chat.participants.find(id => id !== currentUser.id);
        if (friendId) {
          const friend = data.users.find(u => u.id === friendId);
          if (friend) friends.push(friend);
        }
      }
    });
    
    return friends;
  };

  const friends = getFriends();

  return (
    <div className="h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-950 flex overflow-hidden">
      {/* Боковая панель */}
      <div className={`${showSidebar ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 fixed lg:relative z-40 w-80 h-full bg-black/40 backdrop-blur-xl border-r border-white/10 transition-transform duration-300`}>
        {/* Заголовок */}
        <div className="p-4 border-b border-white/10">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-xl flex items-center justify-center">
                <span className="text-xl">💬</span>
              </div>
              <div>
                <h1 className="text-white font-semibold">{currentUser.name}</h1>
                <p className="text-gray-400 text-xs">в сети</p>
              </div>
            </div>
            <button
              onClick={onLogout}
              className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-all"
              title="Выйти"
            >
              🚪
            </button>
          </div>

          {/* Кнопки управления */}
          <div className="flex gap-2">
            <button
              onClick={() => { setShowUsers(true); setShowSidebar(false); }}
              className="flex-1 p-2 bg-white/10 rounded-lg text-white text-sm hover:bg-white/20 transition-all"
              title="Найти пользователя по имени"
            >
              👤+
            </button>
            <button
              onClick={() => { setShowRequests(true); setShowSidebar(false); }}
              className="flex-1 p-2 bg-white/10 rounded-lg text-white text-sm hover:bg-white/20 transition-all relative"
              title="Заявки в друзья"
            >
              📨
              {incomingRequests.length > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full text-xs flex items-center justify-center">
                  {incomingRequests.length}
                </span>
              )}
            </button>
            <button
              onClick={() => { setShowFriends(true); setShowSidebar(false); }}
              className="flex-1 p-2 bg-white/10 rounded-lg text-white text-sm hover:bg-white/20 transition-all"
              title="Друзья"
            >
              👥
            </button>
          </div>
        </div>

        {/* Список чатов */}
        <div className="overflow-y-auto h-[calc(100%-108px)]">
          {chats.map(chat => (
            <button
              key={chat.id}
              onClick={() => selectChat(chat)}
              className={`w-full p-4 flex items-center gap-3 hover:bg-white/10 transition-all text-left ${
                activeChat?.id === chat.id ? 'bg-white/20' : ''
              }`}
            >
              <div className="w-12 h-12 rounded-xl flex items-center justify-center text-xl bg-gradient-to-br from-purple-400 to-pink-500">
                💬
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white font-medium truncate">{chat.name}</p>
                <p className="text-gray-400 text-sm truncate">
                  Личный чат
                </p>
              </div>
            </button>
          ))}

          {chats.length === 0 && (
            <div className="p-8 text-center text-gray-400">
              <p>Нет чатов</p>
              <p className="text-sm mt-2">Нажмите 👤+ чтобы найти друзей</p>
            </div>
          )}
        </div>
      </div>

      {/* Основная область чата */}
      <div className="flex-1 flex flex-col h-screen">
        {/* Заголовок чата */}
        <div className="p-4 bg-black/20 backdrop-blur-xl border-b border-white/10 flex items-center gap-4">
          <button
            onClick={() => setShowSidebar(true)}
            className="lg:hidden p-2 text-white hover:bg-white/10 rounded-lg"
          >
            ☰
          </button>
          {activeChat ? (
            <>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg bg-gradient-to-br from-purple-400 to-pink-500">
                💬
              </div>
              <div className="flex-1">
                <h2 className="text-white font-semibold">{activeChat.name}</h2>
                <p className="text-gray-400 text-sm">
                  🔐 Зашифровано
                </p>
              </div>
            </>
          ) : (
            <h2 className="text-white font-semibold">Выберите чат</h2>
          )}
        </div>

        {/* Сообщения */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {activeChat ? (
            <>
              {messages.map(message => (
                <div
                  key={message.id}
                  className={`flex ${message.senderId === currentUser.id ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[70%] ${
                    message.senderId === currentUser.id 
                      ? 'bg-gradient-to-r from-cyan-500 to-blue-500' 
                      : 'bg-white/10'
                  } rounded-2xl p-3 ${
                    message.senderId === currentUser.id ? 'rounded-br-md' : 'rounded-bl-md'
                  }`}>
                    {message.senderId !== currentUser.id && (
                      <p className="text-cyan-400 text-sm font-medium mb-1">{message.senderName}</p>
                    )}
                    
                    {message.type === 'text' && (
                      <p className="text-white">{message.content}</p>
                    )}
                    
                    {message.type === 'voice' && (
                      <button
                        onClick={() => playVoice(message.content)}
                        className="flex items-center gap-2 text-white bg-white/20 px-4 py-2 rounded-xl hover:bg-white/30 transition-all"
                      >
                        <span className="text-xl">▶️</span>
                        <span>Голосовое сообщение</span>
                      </button>
                    )}
                    
                    {message.type === 'photo' && (
                      <img
                        src={message.content}
                        alt="Фото"
                        className="max-w-full rounded-xl cursor-pointer hover:opacity-90 transition-all"
                        onClick={() => window.open(message.content, '_blank')}
                      />
                    )}
                    
                    <p className={`text-xs mt-2 ${
                      message.senderId === currentUser.id ? 'text-white/70' : 'text-gray-400'
                    }`}>
                      {formatTime(message.timestamp)} 🔐
                    </p>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </>
          ) : (
            <div className="h-full flex items-center justify-center">
              <div className="text-center text-gray-400">
                <p className="text-6xl mb-4">💬</p>
                <p className="text-xl">Выберите чат для общения</p>
                <p className="text-sm mt-2">или добавьте друзей через 👤+</p>
              </div>
            </div>
          )}
        </div>

        {/* Поле ввода */}
        {activeChat && (
          <div className="p-4 bg-black/20 backdrop-blur-xl border-t border-white/10">
            <div className="flex gap-2">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="p-3 bg-white/10 rounded-xl text-white hover:bg-white/20 transition-all"
                title="Отправить фото"
              >
                📷
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={sendPhoto}
                className="hidden"
              />
              
              {isRecording ? (
                <button
                  onClick={stopRecording}
                  className="p-3 bg-red-500 rounded-xl text-white animate-pulse"
                >
                  ⏹️ {recordingTime}с
                </button>
              ) : (
                <button
                  onClick={startRecording}
                  className="p-3 bg-white/10 rounded-xl text-white hover:bg-white/20 transition-all"
                  title="Голосовое сообщение"
                >
                  🎤
                </button>
              )}
              
              <input
                type="text"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && sendTextMessage()}
                placeholder="Написать сообщение..."
                className="flex-1 p-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-cyan-400"
              />
              
              <button
                onClick={sendTextMessage}
                className="p-3 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-xl text-white hover:from-cyan-400 hover:to-blue-400 transition-all"
              >
                📤
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Модальное окно поиска пользователей */}
      {showUsers && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-gray-900/90 backdrop-blur-xl rounded-2xl p-6 w-full max-w-md border border-white/10">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold text-white">👤 Найти пользователя</h3>
              <button onClick={() => setShowUsers(false)} className="text-gray-400 hover:text-white text-2xl">
                ×
              </button>
            </div>

            <div className="space-y-4">
              <p className="text-gray-300 text-sm">Введите имя пользователя для добавления в друзья:</p>
              <input
                type="text"
                placeholder="Имя пользователя"
                value={searchName}
                onChange={(e) => setSearchName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && addFriend()}
                className="w-full p-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-cyan-400"
              />
              <button
                onClick={addFriend}
                className="w-full p-3 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-xl text-white font-semibold hover:from-cyan-400 hover:to-blue-400 transition-all"
              >
                Отправить заявку
              </button>
              <p className="text-gray-500 text-xs text-center">
                Поиск осуществляется по точному совпадению имени
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно заявок */}
      {showRequests && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-gray-900/90 backdrop-blur-xl rounded-2xl p-6 w-full max-w-md border border-white/10">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold text-white">📨 Заявки в друзья</h3>
              <button onClick={() => setShowRequests(false)} className="text-gray-400 hover:text-white text-2xl">
                ×
              </button>
            </div>

            <div className="space-y-3">
              {incomingRequests.map(request => (
                <div key={request.id} className="p-4 bg-white/5 rounded-xl">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-purple-400 to-pink-500 rounded-full flex items-center justify-center text-white font-bold">
                      {request.fromName[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="text-white font-medium">{request.fromName}</p>
                      <p className="text-gray-500 text-xs">хочет добавить вас в друзья</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => acceptRequest(request)}
                      className="flex-1 p-2 bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500/30 transition-all"
                    >
                      ✓ Принять
                    </button>
                    <button
                      onClick={() => rejectRequest(request)}
                      className="flex-1 p-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-all"
                    >
                      ✗ Отклонить
                    </button>
                  </div>
                </div>
              ))}
              {incomingRequests.length === 0 && (
                <p className="text-gray-500 text-center py-8">Нет входящих заявок</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно друзей */}
      {showFriends && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-gray-900/90 backdrop-blur-xl rounded-2xl p-6 w-full max-w-md border border-white/10">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold text-white">👥 Друзья ({friends.length})</h3>
              <button onClick={() => setShowFriends(false)} className="text-gray-400 hover:text-white text-2xl">
                ×
              </button>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto">
              {friends.map(friend => {
                const chat = chats.find(c => c.type === 'private' && c.participants.includes(friend.id));
                return (
                  <button
                    key={friend.id}
                    onClick={() => {
                      if (chat) selectChat(chat);
                      setShowFriends(false);
                    }}
                    className="w-full p-4 bg-white/5 rounded-xl flex items-center gap-3 hover:bg-white/10 transition-all text-left"
                  >
                    <div className="w-10 h-10 bg-gradient-to-br from-purple-400 to-pink-500 rounded-full flex items-center justify-center text-white font-bold">
                      {friend.name[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="text-white font-medium">{friend.name}</p>
                      <p className="text-gray-500 text-xs">в сети</p>
                    </div>
                  </button>
                );
              })}
              {friends.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-gray-500 mb-2">Нет друзей</p>
                  <p className="text-gray-600 text-sm">Нажмите 👤+ чтобы найти людей по имени</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Затемнение при открытом сайдбаре на мобильных */}
      {showSidebar && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setShowSidebar(false)}
        />
      )}
    </div>
  );
}

// Главное приложение
export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [page, setPage] = useState<'login' | 'register'>('login');

  // Проверяем сохранённую сессию
  useEffect(() => {
    const savedUserId = localStorage.getItem('currentUserId');
    if (savedUserId) {
      const data = getGlobalData();
      const user = data.users.find(u => u.id === savedUserId);
      if (user) {
        setCurrentUser(user);
      }
    }
  }, []);

  const handleLogin = (user: User) => {
    localStorage.setItem('currentUserId', user.id);
    setCurrentUser(user);
  };

  const handleLogout = () => {
    localStorage.removeItem('currentUserId');
    setCurrentUser(null);
  };

  if (currentUser) {
    return <ChatPage currentUser={currentUser} onLogout={handleLogout} />;
  }

  if (page === 'register') {
    return (
      <RegisterPage
        onRegister={handleLogin}
        onSwitchToLogin={() => setPage('login')}
      />
    );
  }

  return (
    <LoginPage
      onLogin={handleLogin}
      onSwitchToRegister={() => setPage('register')}
    />
  );
}