import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, 
  Map as MapIcon, 
  BookOpen, 
  MessageSquare, 
  User, 
  Settings, 
  ChevronRight, 
  Star, 
  Zap, 
  Calendar, 
  CheckCircle2, 
  AlertCircle,
  Send,
  ArrowLeft,
  Search,
  BookMarked,
  LayoutDashboard,
  History,
  Award
} from 'lucide-react';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from '@/components/ui/dialog';

import { 
  UserProfile, 
  Agent, 
  Mission, 
  Reading, 
  ChatMessage, 
  DiaryEntry, 
  LanguageLevel 
} from './types';
import { geminiService } from './lib/gemini';

// --- CONSTANTS ---

const AGENTS: Agent[] = [
  {
    id: 'post-office',
    name: 'Marc',
    role: 'Empleado de Correos',
    personality: 'Eficiente, un poco impaciente pero profesional.',
    context: 'En una oficina de correos en París. El estudiante quiere enviar un paquete frágil a España.',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Marc'
  },
  {
    id: 'neighbor',
    name: 'Doña Elena',
    role: 'Vecina Nativa Mayor',
    personality: 'Habladora, amable, usa algunos modismos locales.',
    context: 'En el pasillo del edificio. Te pregunta sobre tu día y te ofrece un consejo no solicitado.',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Elena'
  },
  {
    id: 'doctor',
    name: 'Dr. Aris',
    role: 'Médico',
    personality: 'Calmado, empático, usa términos médicos sencillos.',
    context: 'En la sala de espera. Te llama para tu consulta anual.',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Aris'
  },
  {
    id: 'waiter',
    name: 'Luca',
    role: 'Mesero',
    personality: 'Alegre, rápido, sugiere platos del día.',
    context: 'En un restaurante italiano concurrido. Tienes que pedir algo que no esté en el menú.',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Luca'
  },
  {
    id: 'seller',
    name: 'Sra. Carmen',
    role: 'Vendedora de Mercado',
    personality: 'Persuasiva, ruidosa, le gusta regatear.',
    context: 'En un mercado de frutas. Quieres comprar medio kilo de algo pero ella intenta venderte más.',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Carmen'
  }
];

const INITIAL_MISSIONS: Mission[] = [
  {
    id: 'm1',
    title: 'El Paquete Frágil',
    description: 'Convence a Marc de que tu paquete necesita cuidado especial.',
    level: 'A1',
    type: 'simulation',
    status: 'available',
    points: 50
  },
  {
    id: 'm2',
    title: 'Pregunta el Precio',
    description: 'Entra a una tienda real y pregunta el precio de tres artículos diferentes.',
    level: 'A1',
    type: 'real-world',
    status: 'available',
    points: 100
  },
  {
    id: 'm3',
    title: 'Reserva una Mesa',
    description: 'Llama a un restaurante y reserva una mesa para dos personas el viernes a las 20:00.',
    level: 'B1',
    type: 'real-world',
    status: 'locked',
    points: 200
  }
];

const BADGES = [
  { id: 'first-chat', name: 'Primer Paso', description: 'Completaste tu primera simulación.', icon: MessageSquare },
  { id: 'risk-taker', name: 'Audaz', description: 'Realizaste una misión con alta ansiedad.', icon: Zap },
  { id: 'polyglot', name: 'Políglota', description: 'Alcanzaste el nivel B2.', icon: Trophy },
  { id: 'reader', name: 'Lector Voraz', description: 'Completaste 5 lecturas adaptativas.', icon: BookOpen },
  { id: 'survivor', name: 'Superviviente', description: 'Superaste un malentendido real.', icon: Award }
];

// --- COMPONENTS ---

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [view, setView] = useState<'onboarding' | 'dashboard' | 'chat' | 'reading' | 'diary' | 'teacher'>('onboarding');
  const [activeAgent, setActiveAgent] = useState<Agent | null>(null);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [missions, setMissions] = useState<Mission[]>(INITIAL_MISSIONS);
  const [readings, setReadings] = useState<Reading[]>([]);
  const [diary, setDiary] = useState<DiaryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Persistence
  useEffect(() => {
    const savedUser = localStorage.getItem('linguarisk_user');
    if (savedUser) {
      const parsedUser = JSON.parse(savedUser);
      setUser(parsedUser);
      setView('dashboard');
    }
    
    const savedMissions = localStorage.getItem('linguarisk_missions');
    if (savedMissions) setMissions(JSON.parse(savedMissions));
    
    const savedDiary = localStorage.getItem('linguarisk_diary');
    if (savedDiary) setDiary(JSON.parse(savedDiary));
  }, []);

  useEffect(() => {
    if (user) localStorage.setItem('linguarisk_user', JSON.stringify(user));
  }, [user]);

  useEffect(() => {
    localStorage.setItem('linguarisk_missions', JSON.stringify(missions));
  }, [missions]);

  useEffect(() => {
    localStorage.setItem('linguarisk_diary', JSON.stringify(diary));
  }, [diary]);

  // --- ACTIONS ---

  const handleOnboarding = async (name: string, target: string, native: string) => {
    setIsLoading(true);
    // Simulate initial evaluation chat
    const initialUser: UserProfile = {
      name,
      targetLanguage: target,
      nativeLanguage: native,
      level: 'A1',
      audacityPoints: 0,
      streak: 1,
      lastActive: new Date().toISOString(),
      badges: [],
      onboarded: true
    };
    setUser(initialUser);
    setView('dashboard');
    setIsLoading(false);
    toast.success('¡Bienvenido a LinguaRisk!');
  };

  const startChat = (agent: Agent) => {
    setActiveAgent(agent);
    setChatHistory([{
      role: 'model',
      content: `¡Hola! Soy ${agent.name}. ${agent.context.split('.')[0]}.`,
      timestamp: Date.now()
    }]);
    setView('chat');
  };

  const sendMessage = async (content: string) => {
    if (!activeAgent || !user) return;
    
    const newUserMsg: ChatMessage = { role: 'user', content, timestamp: Date.now() };
    const updatedHistory = [...chatHistory, newUserMsg];
    setChatHistory(updatedHistory);
    
    setIsLoading(true);
    try {
      const response = await geminiService.getAgentResponse(activeAgent, updatedHistory, user);
      setChatHistory(prev => [...prev, { role: 'model', content: response, timestamp: Date.now() }]);
    } catch (error) {
      toast.error('Error al obtener respuesta del agente.');
    } finally {
      setIsLoading(false);
    }
  };

  const finishSimulation = async () => {
    if (!activeAgent || !user) return;
    setIsLoading(true);
    try {
      const feedback = await geminiService.getSimulationFeedback(activeAgent, chatHistory, user);
      // Award points
      const points = 25;
      setUser(prev => prev ? { ...prev, audacityPoints: prev.audacityPoints + points } : null);
      
      // Show feedback in a dialog or toast
      toast.info('Simulación completada', {
        description: feedback,
        duration: 10000
      });
      
      setView('dashboard');
      setActiveAgent(null);
      setChatHistory([]);
    } catch (error) {
      toast.error('Error al procesar feedback.');
    } finally {
      setIsLoading(false);
    }
  };

  const completeMission = (missionId: string) => {
    setMissions(prev => prev.map(m => {
      if (m.id === missionId) {
        if (user) {
          setUser({ ...user, audacityPoints: user.audacityPoints + m.points });
          toast.success(`Misión completada: +${m.points} puntos de audacia`);
        }
        return { ...m, status: 'completed' };
      }
      return m;
    }));
  };

  const addDiaryEntry = async (content: string, anxiety: number) => {
    if (!user) return;
    setIsLoading(true);
    try {
      const response = await geminiService.getDiaryFeedback(content, user);
      const newEntry: DiaryEntry = {
        id: Date.now().toString(),
        date: new Date().toISOString(),
        content,
        anxietyLevel: anxiety,
        reflection: '',
        agentResponse: response
      };
      setDiary(prev => [newEntry, ...prev]);
      setUser(prev => prev ? { ...prev, audacityPoints: prev.audacityPoints + (anxiety * 5) } : null);
      toast.success('Entrada guardada. ¡Tu mentor ha respondido!');
    } catch (error) {
      toast.error('Error al guardar en el diario.');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchNewReading = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const reading = await geminiService.generateReading(user);
      setReadings(prev => [reading, ...prev]);
      setView('reading');
    } catch (error) {
      toast.error('Error al generar lectura.');
    } finally {
      setIsLoading(false);
    }
  };

  // --- RENDERERS ---

  if (view === 'onboarding') {
    return <Onboarding onComplete={handleOnboarding} isLoading={isLoading} />;
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      <header className="border-bottom bg-card/50 backdrop-blur-md sticky top-0 z-50 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('dashboard')}>
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-white shadow-lg">
            <Zap className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-heading font-bold tracking-tight">LinguaRisk</h1>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="hidden md:flex flex-col items-end">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Audacia</span>
            <span className="text-lg font-bold text-accent">{user?.audacityPoints} pts</span>
          </div>
          <Avatar className="border-2 border-primary/20">
            <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.name}`} />
            <AvatarFallback>{user?.name?.[0]}</AvatarFallback>
          </Avatar>
        </div>
      </header>

      <main className="flex-1 container max-w-5xl mx-auto p-4 md:p-6">
        <AnimatePresence mode="wait">
          {view === 'dashboard' && (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              {/* Welcome Section */}
              <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="md:col-span-2 overflow-hidden border-none shadow-xl bg-gradient-to-br from-primary/10 to-transparent">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-3xl">Hola, {user?.name}</CardTitle>
                    <CardDescription className="text-lg">
                      Tu nivel actual es <Badge variant="outline" className="text-primary border-primary ml-1">{user?.level}</Badge>. 
                      ¿Listo para arriesgarte hoy?
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex gap-4 mt-4">
                      <div className="flex flex-col items-center p-3 bg-white/50 rounded-2xl shadow-sm min-w-[80px]">
                        <span className="text-2xl font-bold">{user?.streak}</span>
                        <span className="text-[10px] uppercase tracking-widest font-semibold text-muted-foreground">Racha</span>
                      </div>
                      <div className="flex flex-col items-center p-3 bg-white/50 rounded-2xl shadow-sm min-w-[80px]">
                        <span className="text-2xl font-bold">{user?.badges.length}</span>
                        <span className="text-[10px] uppercase tracking-widest font-semibold text-muted-foreground">Logros</span>
                      </div>
                      <div className="flex flex-col items-center p-3 bg-white/50 rounded-2xl shadow-sm min-w-[80px]">
                        <span className="text-2xl font-bold">{missions.filter(m => m.status === 'completed').length}</span>
                        <span className="text-[10px] uppercase tracking-widest font-semibold text-muted-foreground">Misiones</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-none shadow-xl bg-accent text-white flex flex-col justify-between">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BookOpen className="w-5 h-5" /> Lectura del Día
                    </CardTitle>
                    <CardDescription className="text-white/80">Contenido real adaptado a tu nivel.</CardDescription>
                  </CardHeader>
                  <CardFooter>
                    <Button variant="secondary" className="w-full font-bold" onClick={fetchNewReading}>
                      Explorar <ChevronRight className="ml-2 w-4 h-4" />
                    </Button>
                  </CardFooter>
                </Card>
              </section>

              {/* Main Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left: Agents & Missions */}
                <div className="lg:col-span-2 space-y-8">
                  <section>
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-2xl font-heading font-bold">Simulaciones de Riesgo</h2>
                      <Badge variant="secondary">5 Agentes Disponibles</Badge>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {AGENTS.map(agent => (
                        <Card key={agent.id} className="group hover:shadow-lg transition-all cursor-pointer border-none shadow-md overflow-hidden" onClick={() => startChat(agent)}>
                          <div className="flex p-4 gap-4">
                            <Avatar className="w-16 h-16 rounded-2xl">
                              <AvatarImage src={agent.avatar} />
                              <AvatarFallback>{agent.name[0]}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                              <h3 className="font-bold text-lg">{agent.name}</h3>
                              <p className="text-sm text-muted-foreground line-clamp-1">{agent.role}</p>
                              <div className="mt-2 flex items-center text-xs font-semibold text-primary">
                                Hablar ahora <ChevronRight className="w-3 h-3 ml-1 group-hover:translate-x-1 transition-transform" />
                              </div>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </section>

                  <section>
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-2xl font-heading font-bold">Misiones en el Mundo Real</h2>
                    </div>
                    <div className="space-y-4">
                      {missions.filter(m => m.type === 'real-world').map(mission => (
                        <Card key={mission.id} className={`border-none shadow-md ${mission.status === 'locked' ? 'opacity-50 grayscale' : ''}`}>
                          <CardHeader className="flex flex-row items-center justify-between py-4">
                            <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${mission.status === 'completed' ? 'bg-green-100 text-green-600' : 'bg-primary/10 text-primary'}`}>
                                {mission.status === 'completed' ? <CheckCircle2 className="w-6 h-6" /> : <MapIcon className="w-6 h-6" />}
                              </div>
                              <div>
                                <CardTitle className="text-lg">{mission.title}</CardTitle>
                                <CardDescription>{mission.description}</CardDescription>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-2">
                              <Badge variant={mission.status === 'completed' ? 'default' : 'outline'}>
                                {mission.status === 'completed' ? 'Completada' : mission.level}
                              </Badge>
                              {mission.status === 'available' && (
                                <Dialog>
                                  <DialogTrigger asChild>
                                    <Button size="sm" variant="ghost">Reportar éxito</Button>
                                  </DialogTrigger>
                                  <DialogContent>
                                    <DialogHeader>
                                      <DialogTitle>¿Cómo te fue en la misión?</DialogTitle>
                                      <DialogDescription>
                                        Cuéntanos tu experiencia. ¿Qué tan difícil fue? ¿Cómo te sentiste?
                                      </DialogDescription>
                                    </DialogHeader>
                                    <div className="space-y-4 py-4">
                                      <Textarea placeholder="Escribe aquí tu reporte..." />
                                      <div className="flex items-center justify-between">
                                        <span className="text-sm font-medium">Nivel de ansiedad (1-10)</span>
                                        <Input type="number" min="1" max="10" className="w-20" defaultValue="5" />
                                      </div>
                                    </div>
                                    <DialogFooter>
                                      <Button onClick={() => completeMission(mission.id)}>Enviar Reporte</Button>
                                    </DialogFooter>
                                  </DialogContent>
                                </Dialog>
                              )}
                            </div>
                          </CardHeader>
                        </Card>
                      ))}
                    </div>
                  </section>
                </div>

                {/* Right: Sidebar Stats */}
                <div className="space-y-8">
                  <Card className="border-none shadow-xl bg-white/80 backdrop-blur-sm">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Trophy className="w-5 h-5 text-yellow-500" /> Tus Logros
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {BADGES.map(badge => {
                        const earned = user?.badges.includes(badge.id);
                        return (
                          <div key={badge.id} className={`flex items-center gap-3 ${earned ? '' : 'opacity-30'}`}>
                            <div className="w-10 h-10 bg-secondary rounded-xl flex items-center justify-center">
                              <badge.icon className="w-5 h-5" />
                            </div>
                            <div>
                              <p className="text-sm font-bold">{badge.name}</p>
                              <p className="text-[10px] text-muted-foreground">{badge.description}</p>
                            </div>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>

                  <Card className="border-none shadow-xl bg-primary text-white">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <BookMarked className="w-5 h-5" /> Diario de Aventuras
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-white/80 mb-4">Reflexiona sobre tus riesgos para ganar más puntos.</p>
                      <Button variant="secondary" className="w-full" onClick={() => setView('diary')}>
                        Escribir entrada
                      </Button>
                    </CardContent>
                  </Card>
                  
                  <Button variant="outline" className="w-full border-dashed" onClick={() => setView('teacher')}>
                    <LayoutDashboard className="w-4 h-4 mr-2" /> Panel del Docente (Demo)
                  </Button>
                </div>
              </div>
            </motion.div>
          )}

          {view === 'chat' && activeAgent && (
            <motion.div 
              key="chat"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="h-[calc(100vh-120px)] flex flex-col gap-4"
            >
              <div className="flex items-center justify-between">
                <Button variant="ghost" onClick={() => setView('dashboard')}>
                  <ArrowLeft className="w-4 h-4 mr-2" /> Volver
                </Button>
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarImage src={activeAgent.avatar} />
                    <AvatarFallback>{activeAgent.name[0]}</AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="font-bold">{activeAgent.name}</h3>
                    <p className="text-xs text-muted-foreground">{activeAgent.role}</p>
                  </div>
                </div>
                <Button variant="destructive" size="sm" onClick={finishSimulation}>Finalizar</Button>
              </div>

              <Card className="flex-1 flex flex-col overflow-hidden border-none shadow-2xl">
                <ScrollArea className="flex-1 p-4">
                  <div className="space-y-4">
                    {chatHistory.map((msg, i) => (
                      <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] p-4 rounded-2xl ${
                          msg.role === 'user' 
                            ? 'bg-primary text-white rounded-tr-none' 
                            : 'bg-secondary text-foreground rounded-tl-none'
                        }`}>
                          {msg.content}
                        </div>
                      </div>
                    ))}
                    {isLoading && (
                      <div className="flex justify-start">
                        <div className="bg-secondary p-4 rounded-2xl rounded-tl-none animate-pulse">
                          Escribiendo...
                        </div>
                      </div>
                    )}
                  </div>
                </ScrollArea>
                <div className="p-4 border-t bg-card">
                  <form className="flex gap-2" onSubmit={(e) => {
                    e.preventDefault();
                    const input = e.currentTarget.elements.namedItem('message') as HTMLInputElement;
                    if (input.value.trim()) {
                      sendMessage(input.value);
                      input.value = '';
                    }
                  }}>
                    <Input name="message" placeholder="Escribe tu respuesta..." className="rounded-full" disabled={isLoading} />
                    <Button type="submit" size="icon" className="rounded-full" disabled={isLoading}>
                      <Send className="w-4 h-4" />
                    </Button>
                  </form>
                </div>
              </Card>
            </motion.div>
          )}

          {view === 'reading' && readings.length > 0 && (
            <motion.div 
              key="reading"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <Button variant="ghost" onClick={() => setView('dashboard')}>
                <ArrowLeft className="w-4 h-4 mr-2" /> Volver
              </Button>
              
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                  <Card className="border-none shadow-xl overflow-hidden">
                    <div className="h-48 bg-primary/20 relative">
                      <div className="absolute inset-0 flex items-center justify-center">
                        <BookOpen className="w-20 h-20 text-primary/40" />
                      </div>
                      <div className="absolute bottom-4 left-4">
                        <Badge className="bg-accent text-white mb-2">{readings[0].topic}</Badge>
                        <h2 className="text-3xl font-heading font-bold text-foreground">{readings[0].title}</h2>
                      </div>
                    </div>
                    <CardContent className="p-8">
                      <div className="flex items-center gap-4 text-sm text-muted-foreground mb-6">
                        <span className="flex items-center gap-1"><User className="w-4 h-4" /> {readings[0].source}</span>
                        <span className="flex items-center gap-1"><Calendar className="w-4 h-4" /> {readings[0].date}</span>
                        <Badge variant="outline">{readings[0].level}</Badge>
                      </div>
                      <div className="prose prose-stone max-w-none text-lg leading-relaxed">
                        {readings[0].content.split('\n').map((p, i) => <p key={i} className="mb-4">{p}</p>)}
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-none shadow-xl">
                    <CardHeader>
                      <CardTitle>Preguntas de Comprensión</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {readings[0].questions.map((q, i) => (
                        <div key={i} className="space-y-3">
                          <p className="font-bold">{i + 1}. {q.question}</p>
                          <div className="grid grid-cols-1 gap-2">
                            {q.options.map((opt, oi) => (
                              <Button key={oi} variant="outline" className="justify-start h-auto py-3 px-4 text-left" onClick={() => {
                                if (oi === q.answer) toast.success('¡Correcto!');
                                else toast.error('Inténtalo de nuevo.');
                              }}>
                                {opt}
                              </Button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </div>

                <div className="space-y-6">
                  <Card className="border-none shadow-xl bg-primary text-white">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Star className="w-5 h-5" /> Vocabulario Activo
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {readings[0].vocabulary.map((v, i) => (
                        <div key={i} className="bg-white/10 p-4 rounded-xl">
                          <p className="font-bold text-lg">{v.word}</p>
                          <p className="text-sm text-white/70 italic mb-2">{v.meaning}</p>
                          <p className="text-xs bg-black/20 p-2 rounded-lg">"{v.example}"</p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </div>
              </div>
            </motion.div>
          )}

          {view === 'diary' && (
            <motion.div 
              key="diary"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-2xl mx-auto space-y-8"
            >
              <div className="flex items-center justify-between">
                <Button variant="ghost" onClick={() => setView('dashboard')}>
                  <ArrowLeft className="w-4 h-4 mr-2" /> Volver
                </Button>
                <h2 className="text-3xl font-heading font-bold">Diario de Aventuras</h2>
              </div>

              <Card className="border-none shadow-2xl">
                <CardHeader>
                  <CardTitle>Nueva Entrada</CardTitle>
                  <CardDescription>Reflexiona sobre tu última interacción real fuera de la app.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">¿Qué pasó hoy?</label>
                    <Textarea 
                      placeholder="Ej: Fui a la panadería y pedí un croissant en francés. Me puse nervioso pero me entendieron..." 
                      className="min-h-[150px] text-lg"
                      id="diary-content"
                    />
                  </div>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <label className="text-sm font-medium">Nivel de Ansiedad</label>
                      <span className="text-accent font-bold">7/10</span>
                    </div>
                    <Progress value={70} className="h-2" />
                    <p className="text-xs text-muted-foreground italic">
                      *El riesgo lingüístico se premia más cuando superas niveles altos de ansiedad.
                    </p>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button className="w-full h-12 text-lg font-bold" onClick={() => {
                    const content = (document.getElementById('diary-content') as HTMLTextAreaElement).value;
                    if (content) addDiaryEntry(content, 7);
                  }} disabled={isLoading}>
                    {isLoading ? 'Procesando...' : 'Guardar Reflexión'}
                  </Button>
                </CardFooter>
              </Card>

              <div className="space-y-4">
                <h3 className="text-xl font-bold">Entradas Anteriores</h3>
                {diary.map(entry => (
                  <Card key={entry.id} className="border-none shadow-md overflow-hidden">
                    <div className="flex">
                      <div className="w-2 bg-primary"></div>
                      <div className="p-6 flex-1">
                        <div className="flex justify-between items-start mb-4">
                          <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                            {new Date(entry.date).toLocaleDateString()}
                          </span>
                          <Badge variant="secondary">Ansiedad: {entry.anxietyLevel}/10</Badge>
                        </div>
                        <p className="text-lg mb-4 italic">"{entry.content}"</p>
                        {entry.agentResponse && (
                          <div className="bg-secondary/50 p-4 rounded-2xl flex gap-3">
                            <Avatar className="w-8 h-8">
                              <AvatarImage src="https://api.dicebear.com/7.x/avataaars/svg?seed=Mentor" />
                            </Avatar>
                            <div>
                              <p className="text-xs font-bold text-primary mb-1">Tu Mentor IA</p>
                              <p className="text-sm">{entry.agentResponse}</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </motion.div>
          )}

          {view === 'teacher' && (
            <motion.div 
              key="teacher"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between">
                <Button variant="ghost" onClick={() => setView('dashboard')}>
                  <ArrowLeft className="w-4 h-4 mr-2" /> Volver
                </Button>
                <h2 className="text-3xl font-heading font-bold">Panel del Docente</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="p-4 flex flex-col items-center justify-center text-center">
                  <span className="text-4xl font-bold text-primary">12</span>
                  <span className="text-xs uppercase font-bold text-muted-foreground">Estudiantes Activos</span>
                </Card>
                <Card className="p-4 flex flex-col items-center justify-center text-center">
                  <span className="text-4xl font-bold text-accent">85%</span>
                  <span className="text-xs uppercase font-bold text-muted-foreground">Tasa de Riesgo</span>
                </Card>
                <Card className="p-4 flex flex-col items-center justify-center text-center">
                  <span className="text-4xl font-bold text-green-600">42</span>
                  <span className="text-xs uppercase font-bold text-muted-foreground">Misiones Reales</span>
                </Card>
                <Card className="p-4 flex flex-col items-center justify-center text-center">
                  <span className="text-4xl font-bold text-yellow-600">B1</span>
                  <span className="text-xs uppercase font-bold text-muted-foreground">Nivel Promedio</span>
                </Card>
              </div>

              <Card className="border-none shadow-xl">
                <CardHeader>
                  <CardTitle>Progreso de Estudiantes</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {[
                      { name: 'Juan Pérez', level: 'B1', risk: 92, missions: 5, alert: false },
                      { name: 'María García', level: 'A2', risk: 45, missions: 1, alert: true },
                      { name: 'Alex Smith', level: 'C1', risk: 88, missions: 12, alert: false },
                    ].map((student, i) => (
                      <div key={i} className="flex items-center justify-between p-4 bg-secondary/30 rounded-2xl">
                        <div className="flex items-center gap-4">
                          <Avatar>
                            <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${student.name}`} />
                          </Avatar>
                          <div>
                            <p className="font-bold">{student.name}</p>
                            <p className="text-xs text-muted-foreground">Nivel: {student.level}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-8">
                          <div className="text-right">
                            <p className="text-xs font-bold uppercase text-muted-foreground">Índice Audacia</p>
                            <p className={`text-lg font-bold ${student.risk > 80 ? 'text-green-600' : 'text-orange-600'}`}>{student.risk}%</p>
                          </div>
                          {student.alert && (
                            <Badge variant="destructive" className="animate-pulse">
                              <AlertCircle className="w-3 h-3 mr-1" /> Inactivo
                            </Badge>
                          )}
                          <Button variant="ghost" size="sm">Ver detalles</Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      
      <Toaster position="bottom-center" />
    </div>
  );
}

// --- SUB-COMPONENTS ---

function Onboarding({ onComplete, isLoading }: { onComplete: (n: string, t: string, na: string) => void, isLoading: boolean }) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [target, setTarget] = useState('Francés');
  const [native, setNative] = useState('Español');

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full"
      >
        <Card className="border-none shadow-2xl overflow-hidden">
          <div className="h-2 bg-primary overflow-hidden">
            <motion.div 
              className="h-full bg-accent" 
              initial={{ width: '33%' }}
              animate={{ width: `${step * 33}%` }}
            />
          </div>
          <CardHeader className="text-center pt-10">
            <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center text-white shadow-lg mx-auto mb-4">
              <Zap className="w-10 h-10" />
            </div>
            <CardTitle className="text-3xl font-heading">LinguaRisk</CardTitle>
            <CardDescription>Aprender es arriesgarse. ¿Estás listo?</CardDescription>
          </CardHeader>
          <CardContent className="p-8">
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div 
                  key="step1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <label className="text-sm font-medium">¿Cómo te llamas?</label>
                    <Input 
                      placeholder="Tu nombre" 
                      value={name} 
                      onChange={(e) => setName(e.target.value)} 
                      className="h-12 text-lg"
                    />
                  </div>
                  <Button className="w-full h-12 text-lg" onClick={() => name && setStep(2)}>
                    Siguiente <ChevronRight className="ml-2 w-4 h-4" />
                  </Button>
                </motion.div>
              )}
              {step === 2 && (
                <motion.div 
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <label className="text-sm font-medium">¿Qué idioma quieres aprender?</label>
                    <select 
                      className="w-full h-12 rounded-lg border border-input bg-background px-3 py-2 text-lg"
                      value={target}
                      onChange={(e) => setTarget(e.target.value)}
                    >
                      <option>Francés</option>
                      <option>Inglés</option>
                      <option>Alemán</option>
                      <option>Italiano</option>
                      <option>Japonés</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Tu idioma nativo</label>
                    <select 
                      className="w-full h-12 rounded-lg border border-input bg-background px-3 py-2 text-lg"
                      value={native}
                      onChange={(e) => setNative(e.target.value)}
                    >
                      <option>Español</option>
                      <option>Inglés</option>
                      <option>Portugués</option>
                    </select>
                  </div>
                  <Button className="w-full h-12 text-lg" onClick={() => setStep(3)}>
                    Siguiente <ChevronRight className="ml-2 w-4 h-4" />
                  </Button>
                </motion.div>
              )}
              {step === 3 && (
                <motion.div 
                  key="step3"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6 text-center"
                >
                  <div className="p-4 bg-primary/10 rounded-2xl">
                    <p className="text-sm italic">
                      "El riesgo lingüístico es el motor del aprendizaje auténtico. No buscamos la perfección, buscamos la conexión."
                    </p>
                  </div>
                  <Button className="w-full h-12 text-lg font-bold" onClick={() => onComplete(name, target, native)} disabled={isLoading}>
                    {isLoading ? 'Evaluando...' : '¡Comenzar mi Aventura!'}
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
