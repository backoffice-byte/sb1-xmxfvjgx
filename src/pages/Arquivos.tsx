import React, { useState, useEffect, useRef } from 'react';
import { Upload, FileText, Download, Trash2, Search, Filter, FolderOpen, File, X, Link as LinkIcon, ExternalLink } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';

interface Document {
  id: string;
  name: string;
  description: string | null;
  file_path: string | null;
  file_size: number;
  file_type: string;
  external_link: string | null;
  category: string | null;
  uploaded_by: string;
  created_at: string;
  uploader?: {
    full_name: string;
    email: string;
  };
}

export default function Arquivos() {
  const { theme } = useTheme();
  const { profile } = useAuth();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [filteredDocuments, setFilteredDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [uploadForm, setUploadForm] = useState({
    file: null as File | null,
    description: '',
    category: '',
    external_link: '',
    upload_type: 'file' as 'file' | 'link',
  });

  const categories = [
    { value: 'planilhas', label: 'Planilhas', icon: FileText },
    { value: 'relatorios', label: 'Relatórios', icon: FileText },
    { value: 'apresentacoes', label: 'Apresentações', icon: FileText },
    { value: 'contratos', label: 'Contratos', icon: FileText },
    { value: 'pesquisas', label: 'Pesquisas', icon: LinkIcon },
    { value: 'outros', label: 'Outros', icon: File },
  ];

  useEffect(() => {
    loadDocuments();
  }, []);

  useEffect(() => {
    filterDocuments();
  }, [documents, searchTerm, selectedCategory]);

  const loadDocuments = async () => {
    try {
      const { data, error } = await supabase
        .from('documents')
        .select(`
          *,
          uploader:profiles!documents_uploaded_by_fkey(
            full_name,
            email
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedDocs = data?.map((doc: any) => ({
        ...doc,
        uploader: doc.uploader,
      })) || [];

      setDocuments(formattedDocs);
    } catch (error) {
      console.error('Error loading documents:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterDocuments = () => {
    let filtered = documents;

    if (searchTerm) {
      filtered = filtered.filter(doc =>
        doc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        doc.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (selectedCategory !== 'all') {
      filtered = filtered.filter(doc => doc.category === selectedCategory);
    }

    setFilteredDocuments(filtered);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadForm({ ...uploadForm, file });
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    if (uploadForm.upload_type === 'file' && !uploadForm.file) {
      alert('Por favor, selecione um arquivo.');
      return;
    }

    if (uploadForm.upload_type === 'link' && !uploadForm.external_link) {
      alert('Por favor, insira um link.');
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    try {
      if (uploadForm.upload_type === 'file' && uploadForm.file) {
        const fileExt = uploadForm.file.name.split('.').pop();
        const fileName = `${profile.id}/${Date.now()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('documents')
          .upload(fileName, uploadForm.file, {
            cacheControl: '3600',
            upsert: false,
          });

        if (uploadError) throw uploadError;

        const { error: dbError } = await supabase
          .from('documents')
          .insert({
            name: uploadForm.file.name,
            description: uploadForm.description || null,
            file_path: fileName,
            file_size: uploadForm.file.size,
            file_type: uploadForm.file.type,
            category: uploadForm.category || null,
            uploaded_by: profile.id,
          });

        if (dbError) throw dbError;
      } else if (uploadForm.upload_type === 'link') {
        const linkName = uploadForm.description || uploadForm.external_link;

        const { error: dbError } = await supabase
          .from('documents')
          .insert({
            name: linkName,
            description: uploadForm.description || null,
            external_link: uploadForm.external_link,
            file_path: null,
            file_size: 0,
            file_type: 'link',
            category: uploadForm.category || null,
            uploaded_by: profile.id,
          });

        if (dbError) throw dbError;
      }

      setUploadForm({ file: null, description: '', category: '', external_link: '', upload_type: 'file' });
      setShowUploadModal(false);
      loadDocuments();
      alert(uploadForm.upload_type === 'file' ? 'Arquivo enviado com sucesso!' : 'Link adicionado com sucesso!');
    } catch (error: any) {
      console.error('Error uploading:', error);
      alert(`Erro ao enviar: ${error.message}`);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDownload = async (doc: Document) => {
    try {
      const { data, error } = await supabase.storage
        .from('documents')
        .download(doc.file_path);

      if (error) throw error;

      const url = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading file:', error);
      alert('Erro ao baixar arquivo.');
    }
  };

  const handleDelete = async (doc: Document) => {
    if (!confirm(`Tem certeza que deseja excluir "${doc.name}"?`)) return;

    try {
      if (doc.file_path) {
        const { error: storageError } = await supabase.storage
          .from('documents')
          .remove([doc.file_path]);

        if (storageError) throw storageError;
      }

      const { error: dbError } = await supabase
        .from('documents')
        .delete()
        .eq('id', doc.id);

      if (dbError) throw dbError;

      setDocuments(prev => prev.filter(d => d.id !== doc.id));
      alert(doc.external_link ? 'Link excluído com sucesso!' : 'Arquivo excluído com sucesso!');
    } catch (error) {
      console.error('Error deleting file:', error);
      alert('Erro ao excluir arquivo.');
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const getFileIcon = (fileType: string) => {
    if (fileType.includes('pdf')) return '📄';
    if (fileType.includes('word') || fileType.includes('document')) return '📝';
    if (fileType.includes('excel') || fileType.includes('spreadsheet')) return '📊';
    if (fileType.includes('powerpoint') || fileType.includes('presentation')) return '📽️';
    if (fileType.includes('image')) return '🖼️';
    if (fileType.includes('video')) return '🎥';
    if (fileType.includes('audio')) return '🎵';
    if (fileType.includes('zip') || fileType.includes('rar')) return '📦';
    return '📄';
  };

  const canDelete = (doc: Document) => {
    return doc.uploaded_by === profile?.id ||
           profile?.role === 'administrador' ||
           profile?.role === 'supervisor';
  };

  return (
    <div className={`min-h-screen p-8 ${theme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className={`text-3xl font-bold mb-2 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>Arquivos do Setor</h1>
            <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
              Gerencie documentos, planilhas e arquivos compartilhados
            </p>
          </div>
          <button
            onClick={() => setShowUploadModal(true)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              theme === 'dark'
                ? 'bg-cyan-600 hover:bg-cyan-700 text-white'
                : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          >
            <Upload className="w-5 h-5" />
            Enviar Arquivo
          </button>
        </div>

        <div className={`rounded-xl shadow-sm p-6 mb-6 ${
          theme === 'dark'
            ? 'bg-gray-800 border border-cyan-500/20'
            : 'bg-white border border-gray-200'
        }`}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="relative">
              <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${
                theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
              }`} />
              <input
                type="text"
                placeholder="Buscar arquivos..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`w-full pl-10 pr-4 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  theme === 'dark'
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                    : 'border border-gray-300'
                }`}
              />
            </div>

            <div className="relative">
              <Filter className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${
                theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
              }`} />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className={`w-full pl-10 pr-4 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  theme === 'dark'
                    ? 'bg-gray-700 border-gray-600 text-white'
                    : 'border border-gray-300'
                }`}
              >
                <option value="all">Todas as Categorias</option>
                {categories.map(cat => (
                  <option key={cat.value} value={cat.value}>{cat.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
            {categories.map(cat => {
              const count = documents.filter(d => d.category === cat.value).length;
              return (
                <button
                  key={cat.value}
                  onClick={() => setSelectedCategory(selectedCategory === cat.value ? 'all' : cat.value)}
                  className={`p-4 rounded-lg transition-all ${
                    selectedCategory === cat.value
                      ? theme === 'dark'
                        ? 'bg-cyan-600/20 border-2 border-cyan-500'
                        : 'bg-blue-50 border-2 border-blue-500'
                      : theme === 'dark'
                        ? 'bg-gray-700 border border-gray-600 hover:border-gray-500'
                        : 'bg-gray-50 border border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <cat.icon className={`w-5 h-5 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`} />
                    <span className={`text-2xl font-bold ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>{count}</span>
                  </div>
                  <p className={`text-sm font-medium ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>{cat.label}</p>
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className={`animate-spin rounded-full h-12 w-12 border-b-2 ${
                theme === 'dark' ? 'border-cyan-400' : 'border-blue-600'
              }`}></div>
            </div>
          ) : filteredDocuments.length === 0 ? (
            <div className="text-center py-12">
              <FolderOpen className={`w-16 h-16 mx-auto mb-4 ${
                theme === 'dark' ? 'text-gray-600' : 'text-gray-400'
              }`} />
              <h3 className={`text-lg font-medium mb-2 ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>Nenhum arquivo encontrado</h3>
              <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                {searchTerm || selectedCategory !== 'all'
                  ? 'Tente ajustar os filtros de busca'
                  : 'Comece enviando seu primeiro arquivo'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredDocuments.map((doc) => (
                <div
                  key={doc.id}
                  className={`p-4 rounded-lg border transition-all ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 hover:border-cyan-500/40'
                      : 'bg-gray-50 border-gray-200 hover:shadow-md hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="text-4xl">
                      {doc.external_link ? (
                        <LinkIcon className={`w-10 h-10 ${
                          theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
                        }`} />
                      ) : (
                        getFileIcon(doc.file_type)
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <h3 className={`font-semibold mb-1 truncate ${
                            theme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>{doc.name}</h3>
                          {doc.description && (
                            <p className={`text-sm mb-2 ${
                              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                            }`}>{doc.description}</p>
                          )}
                          {doc.external_link && (
                            <p className={`text-xs mb-2 truncate ${
                              theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
                            }`}>{doc.external_link}</p>
                          )}
                          <div className="flex flex-wrap items-center gap-3 text-xs">
                            {!doc.external_link && (
                              <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                                {formatFileSize(doc.file_size)}
                              </span>
                            )}
                            {doc.category && (
                              <span className={`px-2 py-0.5 rounded ${
                                theme === 'dark'
                                  ? 'bg-gray-600 text-gray-300'
                                  : 'bg-gray-200 text-gray-700'
                              }`}>
                                {categories.find(c => c.value === doc.category)?.label}
                              </span>
                            )}
                            <span className={theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}>
                              {doc.external_link ? 'Adicionado' : 'Enviado'} por {doc.uploader?.full_name} • {' '}
                              {formatDistanceToNow(new Date(doc.created_at), {
                                addSuffix: true,
                                locale: ptBR
                              })}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-shrink-0">
                          {doc.external_link ? (
                            <a
                              href={doc.external_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`p-2 rounded-lg transition-colors ${
                                theme === 'dark'
                                  ? 'hover:bg-gray-600 text-cyan-400'
                                  : 'hover:bg-gray-200 text-blue-600'
                              }`}
                              title="Abrir link"
                            >
                              <ExternalLink className="w-5 h-5" />
                            </a>
                          ) : (
                            <button
                              onClick={() => handleDownload(doc)}
                              className={`p-2 rounded-lg transition-colors ${
                                theme === 'dark'
                                  ? 'hover:bg-gray-600 text-cyan-400'
                                  : 'hover:bg-gray-200 text-blue-600'
                              }`}
                              title="Baixar arquivo"
                            >
                              <Download className="w-5 h-5" />
                            </button>
                          )}
                          {canDelete(doc) && (
                            <button
                              onClick={() => handleDelete(doc)}
                              className={`p-2 rounded-lg transition-colors ${
                                theme === 'dark'
                                  ? 'hover:bg-red-900/30 text-red-400'
                                  : 'hover:bg-red-50 text-red-600'
                              }`}
                              title={doc.external_link ? 'Excluir link' : 'Excluir arquivo'}
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showUploadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className={`rounded-xl shadow-xl max-w-2xl w-full ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className={`p-6 ${
              theme === 'dark' ? 'border-b border-gray-700' : 'border-b border-gray-200'
            }`}>
              <div className="flex items-center justify-between">
                <h2 className={`text-xl font-bold ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>Adicionar Arquivo ou Link</h2>
                <button
                  onClick={() => setShowUploadModal(false)}
                  className={`p-2 rounded-lg transition-colors ${
                    theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-100'
                  }`}
                >
                  <X className={`w-5 h-5 ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                  }`} />
                </button>
              </div>
            </div>

            <form onSubmit={handleUpload} className="p-6 space-y-4">
              <div className="flex gap-2 mb-4">
                <button
                  type="button"
                  onClick={() => setUploadForm({ ...uploadForm, upload_type: 'file' })}
                  className={`flex-1 px-4 py-2 rounded-lg transition-colors font-medium inline-flex items-center justify-center gap-2 ${
                    uploadForm.upload_type === 'file'
                      ? theme === 'dark'
                        ? 'bg-cyan-600 text-white'
                        : 'bg-blue-600 text-white'
                      : theme === 'dark'
                        ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  <Upload className="w-4 h-4" />
                  Enviar Arquivo
                </button>
                <button
                  type="button"
                  onClick={() => setUploadForm({ ...uploadForm, upload_type: 'link' })}
                  className={`flex-1 px-4 py-2 rounded-lg transition-colors font-medium inline-flex items-center justify-center gap-2 ${
                    uploadForm.upload_type === 'link'
                      ? theme === 'dark'
                        ? 'bg-cyan-600 text-white'
                        : 'bg-blue-600 text-white'
                      : theme === 'dark'
                        ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  <LinkIcon className="w-4 h-4" />
                  Adicionar Link
                </button>
              </div>

              {uploadForm.upload_type === 'file' ? (
                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Arquivo *
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    onChange={handleFileSelect}
                    className={`w-full px-4 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'border border-gray-300'
                    }`}
                  />
                  {uploadForm.file && (
                    <p className={`text-sm mt-2 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      Arquivo selecionado: {uploadForm.file.name} ({formatFileSize(uploadForm.file.size)})
                    </p>
                  )}
                </div>
              ) : (
                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Link *
                  </label>
                  <input
                    type="url"
                    value={uploadForm.external_link}
                    onChange={(e) => setUploadForm({ ...uploadForm, external_link: e.target.value })}
                    placeholder="https://exemplo.com/pesquisa"
                    className={`w-full px-4 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                        : 'border border-gray-300'
                    }`}
                  />
                </div>
              )}

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Categoria
                </label>
                <select
                  value={uploadForm.category}
                  onChange={(e) => setUploadForm({ ...uploadForm, category: e.target.value })}
                  className={`w-full px-4 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border border-gray-300'
                  }`}
                >
                  <option value="">Selecione uma categoria</option>
                  {categories.map(cat => (
                    <option key={cat.value} value={cat.value}>{cat.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Descrição
                </label>
                <textarea
                  value={uploadForm.description}
                  onChange={(e) => setUploadForm({ ...uploadForm, description: e.target.value })}
                  rows={3}
                  className={`w-full px-4 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'border border-gray-300'
                  }`}
                  placeholder="Adicione uma descrição (opcional)"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  disabled={uploading}
                  className={`flex-1 px-4 py-2 rounded-lg transition-colors ${
                    theme === 'dark'
                      ? 'border border-gray-600 text-gray-300 hover:bg-gray-700'
                      : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={uploading || (uploadForm.upload_type === 'file' ? !uploadForm.file : !uploadForm.external_link)}
                  className={`flex-1 px-4 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                    theme === 'dark'
                      ? 'bg-cyan-600 hover:bg-cyan-700 text-white'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {uploading
                    ? (uploadForm.upload_type === 'file' ? 'Enviando...' : 'Adicionando...')
                    : (uploadForm.upload_type === 'file' ? 'Enviar Arquivo' : 'Adicionar Link')
                  }
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
