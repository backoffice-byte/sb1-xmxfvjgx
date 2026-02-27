import { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, Plus, ChevronLeft, ChevronRight, Clock, MapPin, X, Filter, Edit, Trash2, Link as LinkIcon, Bell } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, isAfter, isBefore, addDays } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';
import { ExportButton } from '../components/ExportButton';

interface Event {
  id: string;
  title: string;
  description: string | null;
  type: string;
  start_date: string;
  end_date: string | null;
  location: string | null;
  online_link: string | null;
  responsible: string;
  color: string;
  created_by: string;
}

interface Training {
  id: string;
  title: string;
  description: string | null;
  category: string;
  product: string | null;
  training_date: string;
  training_time?: string | null;
  duration_hours: number | string | null;
  instructor_name: string | null;
  is_mandatory: boolean;
  status?: string;
}

interface CalendarItem {
  id: string;
  title: string;
  description: string | null;
  type: string;
  start_date: string;
  end_date: string | null;
  location: string | null;
  responsible: string;
  color: string;
  isTraining?: boolean;
}

const colorClasses: Record<string, { bg: string; text: string; dot: string }> = {
  azul: { bg: 'bg-blue-500/10', text: 'text-blue-600', dot: 'bg-blue-500' },
  verde: { bg: 'bg-green-500/10', text: 'text-green-600', dot: 'bg-green-500' },
  laranja: { bg: 'bg-orange-500/10', text: 'text-orange-600', dot: 'bg-orange-500' },
  vermelho: { bg: 'bg-red-500/10', text: 'text-red-600', dot: 'bg-red-500' },
  roxo: { bg: 'bg-purple-500/10', text: 'text-purple-600', dot: 'bg-purple-500' },
  rosa: { bg: 'bg-pink-500/10', text: 'text-pink-600', dot: 'bg-pink-500' },
};

// Função helper para converter data ISO para data local sem problemas de timezone
const parseLocalDate = (dateString: string): Date => {
  const date = new Date(dateString);
  return new Date(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
    date.getUTCHours(),
    date.getUTCMinutes(),
    date.getUTCSeconds()
  );
};

export function Calendario() {
  const { theme } = useTheme();
  const { profile } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [events, setEvents] = useState<Event[]>([]);
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [allItems, setAllItems] = useState<CalendarItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [selectedEventDetail, setSelectedEventDetail] = useState<CalendarItem | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [upcomingEvents, setUpcomingEvents] = useState<CalendarItem[]>([]);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: 'Reunião',
    start_date: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
    end_date: '',
    location: '',
    online_link: '',
    responsible: '',
    color: 'azul',
  });

  useEffect(() => {
    loadEvents();
    loadTrainings();

    const eventsChannel = supabase
      .channel('events-changes')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'events' }, () => {
        loadEvents();
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'events' }, () => {
        loadEvents();
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'events' }, () => {
        loadEvents();
      })
      .subscribe();

    const trainingsChannel = supabase
      .channel('trainings-changes')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'trainings' }, () => {
        loadTrainings();
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'trainings' }, () => {
        loadTrainings();
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'trainings' }, () => {
        loadTrainings();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(eventsChannel);
      supabase.removeChannel(trainingsChannel);
    };
  }, [profile]);

  useEffect(() => {
    combineItems();
  }, [events, trainings]);

  useEffect(() => {
    // Calcular eventos próximos (próximos 7 dias)
    const now = new Date();
    const weekFromNow = addDays(now, 7);
    const upcoming = allItems.filter(item => {
      const itemDate = parseLocalDate(item.start_date);
      return isAfter(itemDate, now) && isBefore(itemDate, weekFromNow);
    });
    setUpcomingEvents(upcoming.slice(0, 5));
  }, [allItems]);

  const loadEvents = async () => {
    try {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .order('start_date', { ascending: true });

      if (error) throw error;
      setEvents(data || []);
    } catch (error) {
      console.error('Error loading events:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadTrainings = async () => {
    try {
      const { data, error } = await supabase
        .from('trainings')
        .select('*')
        .order('training_date', { ascending: true });

      if (error) throw error;
      console.log('Loaded trainings from DB:', data?.length || 0);
      setTrainings(data || []);
    } catch (error) {
      console.error('Error loading trainings:', error);
    }
  };

  const getCategoryLabel = (category: string) => {
    const labels: Record<string, string> = {
      produto: 'Produto',
      tecnica_vendas: 'Técnica de Vendas',
      atendimento: 'Atendimento',
      sistema: 'Sistema',
      compliance: 'Compliance',
      desenvolvimento_pessoal: 'Desenvolvimento Pessoal',
    };
    return labels[category] || category;
  };

  const combineItems = () => {
    const eventItems: CalendarItem[] = events.map(event => ({
      id: event.id,
      title: event.title,
      description: event.description,
      type: event.type,
      start_date: event.start_date,
      end_date: event.end_date,
      location: event.location,
      responsible: event.responsible,
      color: event.color,
      isTraining: false
    }));

    const trainingItems: CalendarItem[] = trainings.map(training => {
      // Parse a data no formato local para evitar problema de timezone
      const [year, month, day] = training.training_date.split('-').map(Number);
      const [hours, minutes] = training.training_time
        ? training.training_time.split(':').map(Number)
        : [9, 0];

      const localDate = new Date(year, month - 1, day, hours, minutes);
      const startDate = localDate.toISOString();

      // Converte duration_hours para número se for string
      const durationHours = typeof training.duration_hours === 'string'
        ? parseFloat(training.duration_hours)
        : training.duration_hours;

      const endDate = training.training_time && durationHours
        ? new Date(localDate.getTime() + durationHours * 60 * 60 * 1000).toISOString()
        : null;

      return {
        id: training.id,
        title: training.title,
        description: training.description,
        type: 'Treinamento',
        start_date: startDate,
        end_date: endDate,
        location: null,
        responsible: training.instructor_name || 'Não definido',
        color: 'verde',
        isTraining: true
      };
    });

    console.log('Trainings loaded:', trainings.length);
    console.log('Training items:', trainingItems.length);
    console.log('Events:', eventItems.length);

    const combined = [...eventItems, ...trainingItems].sort((a, b) =>
      parseLocalDate(a.start_date).getTime() - parseLocalDate(b.start_date).getTime()
    );

    setAllItems(combined);
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!profile) return;

    try {
      const eventData = {
        title: formData.title,
        description: formData.description || null,
        type: formData.type,
        start_date: formData.start_date,
        end_date: formData.end_date || null,
        location: formData.location || null,
        online_link: formData.online_link || null,
        responsible: formData.responsible,
        color: formData.color,
        created_by: profile.id,
      };

      if (isEditMode && editingEventId) {
        const { error } = await supabase
          .from('events')
          .update(eventData)
          .eq('id', editingEventId);

        if (error) throw error;
        alert('Evento atualizado com sucesso!');
      } else {
        const { error } = await supabase.from('events').insert(eventData);
        if (error) throw error;
        alert('Evento criado com sucesso!');
      }

      closeDialog();
    } catch (error: any) {
      console.error('Error saving event:', error);
      alert(`Erro ao salvar evento: ${error.message || 'Tente novamente'}`);
    }
  };

  const handleEditEvent = (event: CalendarItem) => {
    if (event.isTraining) return;

    setIsEditMode(true);
    setEditingEventId(event.id);
    setFormData({
      title: event.title,
      description: event.description || '',
      type: event.type,
      start_date: format(parseLocalDate(event.start_date), "yyyy-MM-dd'T'HH:mm"),
      end_date: event.end_date ? format(parseLocalDate(event.end_date), "yyyy-MM-dd'T'HH:mm") : '',
      location: event.location || '',
      online_link: '',
      responsible: event.responsible,
      color: event.color,
    });
    setIsDialogOpen(true);
    setSelectedEventDetail(null);
  };

  const handleDeleteEvent = async (eventId: string, isTraining: boolean) => {
    if (isTraining) {
      alert('Treinamentos devem ser excluídos pela página de Treinamentos');
      return;
    }

    if (!confirm('Tem certeza que deseja excluir este evento?')) return;

    try {
      const { error } = await supabase
        .from('events')
        .delete()
        .eq('id', eventId);

      if (error) throw error;

      alert('Evento excluído com sucesso!');
      setSelectedEventDetail(null);
      // Recarregar eventos após excluir
      await loadEvents();
    } catch (error: any) {
      console.error('Error deleting event:', error);
      alert(`Erro ao excluir evento: ${error.message}`);
    }
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setIsEditMode(false);
    setEditingEventId(null);
    setFormData({
      title: '',
      description: '',
      type: 'Reunião',
      start_date: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
      end_date: '',
      location: '',
      online_link: '',
      responsible: '',
      color: 'azul',
    });
  };

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const filteredItems = typeFilter === 'all'
    ? allItems
    : allItems.filter(item => item.type === typeFilter);

  const itemsOfMonth = filteredItems.filter(e => {
    const eventDate = parseLocalDate(e.start_date);
    return isSameMonth(eventDate, currentDate);
  });

  const itemsOfDay = filteredItems.filter(e => {
    const eventDate = parseLocalDate(e.start_date);
    return isSameDay(eventDate, selectedDate);
  });

  const getItemsOnDay = (day: Date) => {
    return allItems.filter(e => {
      const eventDate = parseLocalDate(e.start_date);
      return isSameDay(eventDate, day);
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className={`animate-spin rounded-full h-12 w-12 border-b-2 ${
          theme === 'dark' ? 'border-cyan-400' : 'border-blue-600'
        }`}></div>
      </div>
    );
  }

  const exportData = allItems.map(item => ({
    'Título': item.title,
    'Descrição': item.description || '-',
    'Tipo': item.type,
    'Data Início': parseLocalDate(item.start_date).toLocaleString('pt-BR'),
    'Data Fim': item.end_date ? parseLocalDate(item.end_date).toLocaleString('pt-BR') : '-',
    'Local': item.location || '-',
    'Responsável': item.responsible,
    'Cor': item.color,
    'É Treinamento': item.isTraining ? 'Sim' : 'Não'
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className={`text-2xl font-bold mb-2 ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>Calendário</h1>
          <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
            Agende eventos, treinamentos e reuniões
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg transition-colors ${
              theme === 'dark'
                ? 'bg-gray-700 hover:bg-gray-600 text-white'
                : 'bg-gray-100 hover:bg-gray-200 text-gray-900'
            }`}
          >
            <Filter className="w-4 h-4" />
            Filtros
          </button>
          <ExportButton
            data={exportData}
            filename="calendario"
            sheetName="Eventos"
          />
          {(profile?.role === 'administrador' || profile?.role === 'qualidade') && (
            <button
              onClick={() => {
                setIsEditMode(false);
                setIsDialogOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Novo Evento
            </button>
          )}
        </div>
      </div>

      {showFilters && (
        <div className={`rounded-xl shadow-sm p-4 ${
          theme === 'dark'
            ? 'bg-gray-800 border border-cyan-500/20'
            : 'bg-white border border-gray-200'
        }`}>
          <div className="flex items-center gap-4">
            <span className={`text-sm font-medium ${
              theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
            }`}>
              Filtrar por tipo:
            </span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className={`px-3 py-1.5 text-sm rounded-lg border ${
                theme === 'dark'
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
              }`}
            >
              <option value="all">Todos</option>
              <option value="Treinamento">Treinamento</option>
              <option value="Mentoria">Mentoria</option>
              <option value="Reunião">Reunião</option>
              <option value="Avaliação">Avaliação</option>
              <option value="Apresentação">Apresentação</option>
              <option value="Outro">Outro</option>
            </select>
          </div>
        </div>
      )}

      {upcomingEvents.length > 0 && (
        <div className={`rounded-xl shadow-sm p-4 ${
          theme === 'dark'
            ? 'bg-gradient-to-r from-cyan-900/30 to-blue-900/30 border border-cyan-500/30'
            : 'bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200'
        }`}>
          <div className="flex items-center gap-2 mb-3">
            <Bell className={`w-5 h-5 ${
              theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
            }`} />
            <h3 className={`font-semibold ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              Eventos Próximos (Próximos 7 dias)
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {upcomingEvents.map(item => {
              const colors = colorClasses[item.color] || colorClasses.azul;
              return (
                <div
                  key={item.id}
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${
                    theme === 'dark'
                      ? 'border-gray-700 bg-gray-800/50 hover:bg-gray-800'
                      : 'border-gray-200 bg-white hover:shadow-md'
                  }`}
                  onClick={() => setSelectedEventDetail(item)}
                >
                  <div className="flex items-start gap-2">
                    <div className={`w-2 h-2 rounded-full ${colors.dot} mt-2 flex-shrink-0`} />
                    <div className="flex-1 min-w-0">
                      <p className={`font-semibold text-sm truncate ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>
                        {item.title}
                      </p>
                      <p className={`text-xs mt-1 ${
                        theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                      }`}>
                        {format(parseLocalDate(item.start_date), "dd/MM 'às' HH:mm")}
                      </p>
                      <span className={`inline-block mt-2 px-2 py-0.5 text-xs rounded ${
                        colors.bg
                      } ${colors.text}`}>
                        {item.type}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className={`lg:col-span-2 rounded-xl shadow-sm p-6 ${
          theme === 'dark'
            ? 'bg-gray-800 border border-cyan-500/20'
            : 'bg-white border border-gray-200'
        }`}>
          <div className="flex items-center justify-between mb-6">
            <h2 className={`text-xl font-semibold capitalize ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              {format(currentDate, 'MMMM yyyy', { locale: ptBR })}
            </h2>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentDate(subMonths(currentDate, 1))}
                className={`p-2 rounded-lg transition-colors ${
                  theme === 'dark'
                    ? 'hover:bg-gray-700 text-gray-300'
                    : 'hover:bg-gray-100 text-gray-700'
                }`}
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => setCurrentDate(new Date())}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  theme === 'dark'
                    ? 'hover:bg-gray-700 text-gray-300'
                    : 'hover:bg-gray-100 text-gray-700'
                }`}
              >
                Hoje
              </button>
              <button
                onClick={() => setCurrentDate(addMonths(currentDate, 1))}
                className={`p-2 rounded-lg transition-colors ${
                  theme === 'dark'
                    ? 'hover:bg-gray-700 text-gray-300'
                    : 'hover:bg-gray-100 text-gray-700'
                }`}
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(day => (
              <div
                key={day}
                className={`text-center text-sm font-semibold p-2 ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                }`}
              >
                {day}
              </div>
            ))}

            {Array.from({ length: monthDays[0].getDay() }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}

            {monthDays.map(day => {
              const dayItems = getItemsOnDay(day);
              const isSelected = isSameDay(day, selectedDate);
              const isToday = isSameDay(day, new Date());

              return (
                <button
                  key={day.toString()}
                  onClick={() => setSelectedDate(day)}
                  className={`aspect-square p-2 rounded-lg text-sm transition-all relative ${
                    isSelected
                      ? theme === 'dark'
                        ? 'bg-cyan-600 text-white'
                        : 'bg-blue-600 text-white'
                      : theme === 'dark'
                        ? 'hover:bg-gray-700 text-gray-300'
                        : 'hover:bg-gray-50 text-gray-900'
                  } ${isToday && !isSelected ? 'font-bold ring-2 ring-blue-400' : ''}`}
                >
                  <div>{format(day, 'd')}</div>
                  {dayItems.length > 0 && (
                    <div className="flex gap-1 justify-center mt-1">
                      {dayItems.slice(0, 3).map((item, idx) => (
                        <div
                          key={idx}
                          className={`w-1.5 h-1.5 rounded-full ${
                            colorClasses[item.color]?.dot || 'bg-blue-500'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className={`rounded-xl shadow-sm p-6 ${
          theme === 'dark'
            ? 'bg-gray-800 border border-cyan-500/20'
            : 'bg-white border border-gray-200'
        }`}>
          <h3 className={`text-lg font-semibold mb-4 ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>
            {format(selectedDate, "dd 'de' MMMM", { locale: ptBR })}
          </h3>

          {itemsOfDay.length === 0 ? (
            <div className="text-center py-8">
              <CalendarIcon className={`w-12 h-12 mx-auto mb-3 ${
                theme === 'dark' ? 'text-gray-600' : 'text-gray-300'
              }`} />
              <p className={theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}>
                Nenhum evento neste dia
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {itemsOfDay.map(item => {
                const colors = colorClasses[item.color] || colorClasses.azul;
                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedEventDetail(item)}
                    className={`p-3 rounded-lg border transition-all cursor-pointer ${
                      theme === 'dark'
                        ? 'border-gray-700 hover:bg-gray-700/50'
                        : 'border-gray-200 hover:shadow-sm'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <div className={`w-3 h-3 rounded-full ${colors.dot} mt-1 flex-shrink-0`} />
                      <div className="flex-1 min-w-0">
                        <p className={`font-semibold truncate ${
                          theme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}>
                          {item.title}
                        </p>
                        <div className="flex items-center gap-1 mt-1">
                          <Clock className="w-3 h-3" />
                          <p className={`text-xs ${
                            theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                          }`}>
                            {format(parseLocalDate(item.start_date), 'HH:mm')}
                            {item.end_date && ` - ${format(parseLocalDate(item.end_date), 'HH:mm')}`}
                          </p>
                        </div>
                        <span className={`inline-block mt-2 px-2 py-1 text-xs rounded ${
                          colors.bg
                        } ${colors.text}`}>
                          {item.type}
                        </span>
                        {item.location && (
                          <div className="flex items-center gap-1 mt-2">
                            <MapPin className="w-3 h-3" />
                            <p className={`text-xs ${
                              theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
                            }`}>
                              {item.location}
                            </p>
                          </div>
                        )}
                        {item.isTraining && (
                          <div className={`mt-2 text-xs ${
                            theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                          }`}>
                            Instrutor: {item.responsible}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className={`rounded-xl shadow-sm p-6 ${
        theme === 'dark'
          ? 'bg-gray-800 border border-cyan-500/20'
          : 'bg-white border border-gray-200'
      }`}>
        <h3 className={`text-lg font-semibold mb-4 ${
          theme === 'dark' ? 'text-white' : 'text-gray-900'
        }`}>
          Próximos Eventos e Treinamentos
        </h3>
        {itemsOfMonth.length === 0 ? (
          <p className={theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}>
            Nenhum evento ou treinamento neste mês
          </p>
        ) : (
          <div className="space-y-3">
            {itemsOfMonth.slice(0, 8).map(item => {
              const colors = colorClasses[item.color] || colorClasses.azul;
              return (
                <div
                  key={item.id}
                  className={`flex items-center gap-4 p-3 rounded-lg border ${
                    theme === 'dark'
                      ? 'border-gray-700'
                      : 'border-gray-200'
                  }`}
                >
                  <div className={`w-3 h-12 rounded-full ${colors.dot} flex-shrink-0`} />
                  <div className="flex-1 min-w-0">
                    <p className={`font-semibold truncate ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>
                      {item.title}
                    </p>
                    <p className={`text-sm ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      {format(parseLocalDate(item.start_date), "dd/MM 'às' HH:mm")}
                    </p>
                  </div>
                  <span className={`px-2 py-1 text-xs rounded flex-shrink-0 ${
                    colors.bg
                  } ${colors.text}`}>
                    {item.type}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selectedEventDetail && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className={`max-w-lg w-full rounded-xl shadow-xl p-6 ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <h2 className={`text-xl font-semibold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Detalhes do Evento
              </h2>
              <button
                onClick={() => setSelectedEventDetail(null)}
                className={`p-1 rounded-lg transition-colors ${
                  theme === 'dark'
                    ? 'hover:bg-gray-700 text-gray-400'
                    : 'hover:bg-gray-100 text-gray-600'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className={`text-2xl font-bold ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  {selectedEventDetail.title}
                </h3>
                {selectedEventDetail.description && (
                  <p className={`mt-2 ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    {selectedEventDetail.description}
                  </p>
                )}
              </div>

              <div className={`p-4 rounded-lg ${
                theme === 'dark' ? 'bg-gray-700/50' : 'bg-gray-50'
              }`}>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <CalendarIcon className="w-4 h-4" />
                    <span className={theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}>
                      {format(parseLocalDate(selectedEventDetail.start_date), "dd 'de' MMMM 'de' yyyy 'às' HH:mm", { locale: ptBR })}
                    </span>
                  </div>
                  {selectedEventDetail.end_date && (
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      <span className={theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}>
                        Até {format(parseLocalDate(selectedEventDetail.end_date), "HH:mm")}
                      </span>
                    </div>
                  )}
                  {selectedEventDetail.location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      <span className={theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}>
                        {selectedEventDetail.location}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <span className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                      Responsável:
                    </span>
                    <span className={theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}>
                      {selectedEventDetail.responsible}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                      Tipo:
                    </span>
                    <span className={`px-2 py-1 text-xs rounded ${
                      colorClasses[selectedEventDetail.color]?.bg
                    } ${colorClasses[selectedEventDetail.color]?.text}`}>
                      {selectedEventDetail.type}
                    </span>
                  </div>
                </div>
              </div>

              {selectedEventDetail.isTraining && (
                <div className={`p-3 rounded-lg ${
                  theme === 'dark' ? 'bg-blue-900/20 border border-blue-700' : 'bg-blue-50 border border-blue-200'
                }`}>
                  <p className={`text-sm ${
                    theme === 'dark' ? 'text-blue-300' : 'text-blue-700'
                  }`}>
                    Este é um treinamento. Para editar ou excluir, acesse a página de Treinamentos.
                  </p>
                </div>
              )}

              <div className="flex justify-between gap-3 pt-4">
                {!selectedEventDetail.isTraining && (profile?.role === 'administrador' || profile?.role === 'qualidade') && (
                  <>
                    <button
                      onClick={() => handleDeleteEvent(selectedEventDetail.id, selectedEventDetail.isTraining || false)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                        theme === 'dark'
                          ? 'bg-red-900/30 hover:bg-red-900/50 text-red-400'
                          : 'bg-red-50 hover:bg-red-100 text-red-600'
                      }`}
                    >
                      <Trash2 className="w-4 h-4" />
                      Excluir
                    </button>
                    <button
                      onClick={() => handleEditEvent(selectedEventDetail)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                        theme === 'dark'
                          ? 'bg-cyan-600 hover:bg-cyan-700 text-white'
                          : 'bg-blue-600 hover:bg-blue-700 text-white'
                      }`}
                    >
                      <Edit className="w-4 h-4" />
                      Editar
                    </button>
                  </>
                )}
                {(selectedEventDetail.isTraining || (profile?.role !== 'administrador' && profile?.role !== 'qualidade')) && (
                  <button
                    onClick={() => setSelectedEventDetail(null)}
                    className={`w-full px-4 py-2 rounded-lg transition-colors ${
                      theme === 'dark'
                        ? 'bg-gray-700 hover:bg-gray-600 text-white'
                        : 'bg-gray-100 hover:bg-gray-200 text-gray-900'
                    }`}
                  >
                    Fechar
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {isDialogOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className={`max-w-lg w-full rounded-xl shadow-xl p-6 ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <h2 className={`text-xl font-semibold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                {isEditMode ? 'Editar Evento' : 'Novo Evento'}
              </h2>
              <button
                onClick={closeDialog}
                className={`p-1 rounded-lg transition-colors ${
                  theme === 'dark'
                    ? 'hover:bg-gray-700 text-gray-400'
                    : 'hover:bg-gray-100 text-gray-600'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="space-y-4">
              <div>
                <label className={`block text-sm font-medium mb-1 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Título *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg border ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'bg-white border-gray-300'
                  }`}
                  placeholder="Nome do evento"
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-1 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Descrição
                </label>
                <textarea
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  rows={2}
                  className={`w-full px-3 py-2 rounded-lg border ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'bg-white border-gray-300'
                  }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm font-medium mb-1 ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Tipo
                  </label>
                  <select
                    value={formData.type}
                    onChange={e => setFormData({ ...formData, type: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-300'
                    }`}
                  >
                    <option>Treinamento</option>
                    <option>Mentoria</option>
                    <option>Reunião</option>
                    <option>Avaliação</option>
                    <option>Apresentação</option>
                    <option>Outro</option>
                  </select>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Cor
                  </label>
                  <select
                    value={formData.color}
                    onChange={e => setFormData({ ...formData, color: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-300'
                    }`}
                  >
                    <option value="azul">Azul</option>
                    <option value="verde">Verde</option>
                    <option value="laranja">Laranja</option>
                    <option value="vermelho">Vermelho</option>
                    <option value="roxo">Roxo</option>
                    <option value="rosa">Rosa</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm font-medium mb-1 ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Data/Hora Início *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={formData.start_date}
                    onChange={e => setFormData({ ...formData, start_date: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-300'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Data/Hora Fim
                  </label>
                  <input
                    type="datetime-local"
                    value={formData.end_date}
                    onChange={e => setFormData({ ...formData, end_date: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-300'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-1 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Local
                </label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={e => setFormData({ ...formData, location: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg border ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'bg-white border-gray-300'
                  }`}
                  placeholder="Sala de reuniões, auditório..."
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-1 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Responsável *
                </label>
                <input
                  type="text"
                  required
                  value={formData.responsible}
                  onChange={e => setFormData({ ...formData, responsible: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg border ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'bg-white border-gray-300'
                  }`}
                  placeholder="Nome do responsável"
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={closeDialog}
                  className={`flex-1 py-2 rounded-lg font-medium transition-colors ${
                    theme === 'dark'
                      ? 'bg-gray-700 hover:bg-gray-600 text-white'
                      : 'bg-gray-100 hover:bg-gray-200 text-gray-900'
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={`flex-1 py-2 rounded-lg font-medium transition-colors ${
                    theme === 'dark'
                      ? 'bg-cyan-600 hover:bg-cyan-700 text-white'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {isEditMode ? 'Salvar Alterações' : 'Criar Evento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
