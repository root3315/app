import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { ArrowLeft, Users, FileText, Settings as SettingsIcon, Award } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AdminPanel = ({ user }) => {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [results, setResults] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [usersRes, resultsRes, settingsRes] = await Promise.all([
        axios.get(`${API}/admin/users`, { params: { admin_id: user.id } }),
        axios.get(`${API}/admin/results`, { params: { admin_id: user.id } }),
        axios.get(`${API}/settings`)
      ]);

      setUsers(usersRes.data);
      setResults(resultsRes.data);
      setSettings(settingsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Ошибка загрузки данных');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateSettings = async () => {
    try {
      await axios.put(`${API}/settings`, settings, {
        params: { admin_id: user.id }
      });
      toast.success('Настройки сохранены');
    } catch (error) {
      console.error('Error updating settings:', error);
      toast.error('Ошибка сохранения');
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <div className="loader" style={{ margin: '0 auto' }}></div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container" data-testid="admin-panel">
      <div className="header">
        <button onClick={() => navigate('/home')} className="back-button" data-testid="back-button">
          <ArrowLeft size={20} />
          Назад
        </button>
        <h1 style={{
          fontSize: '28px',
          fontWeight: '700',
          background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }}>
          Админ Панель
        </h1>
      </div>

      <Tabs defaultValue="users" className="w-full">
        <TabsList style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          background: 'white',
          padding: '4px',
          borderRadius: '12px',
          marginBottom: '24px'
        }}>
          <TabsTrigger value="users" data-testid="tab-users" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Users size={18} />
            Пользователи
          </TabsTrigger>
          <TabsTrigger value="results" data-testid="tab-results" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Award size={18} />
            Результаты
          </TabsTrigger>
          <TabsTrigger value="settings" data-testid="tab-settings" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <SettingsIcon size={18} />
            Настройки
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)'
          }}>
            <h3 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '20px', color: '#2d3748' }}>
              Список пользователей ({users.length})
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {users.map((u) => (
                <div
                  key={u.id}
                  data-testid={`user-item-${u.id}`}
                  style={{
                    padding: '16px',
                    background: '#f7fafc',
                    borderRadius: '12px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: '600', color: '#2d3748' }}>
                      {u.first_name} {u.last_name} {u.patronymic}
                    </div>
                    <div style={{ fontSize: '14px', color: '#718096', marginTop: '4px' }}>
                      {u.phone} | Telegram ID: {u.telegram_id}
                    </div>
                  </div>
                  {u.is_admin && (
                    <div style={{
                      padding: '4px 12px',
                      background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                      color: 'white',
                      borderRadius: '20px',
                      fontSize: '12px',
                      fontWeight: '600'
                    }}>
                      Админ
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="results">
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)'
          }}>
            <h3 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '20px', color: '#2d3748' }}>
              Все результаты тестов ({results.length})
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '600px', overflowY: 'auto' }}>
              {results.map((result) => {
                const percentage = (result.score / result.total_questions) * 100;
                const statusColor = percentage >= 80 ? '#48bb78' : percentage >= 60 ? '#ed8936' : '#f56565';
                const user = users.find(u => u.id === result.user_id);
                
                return (
                  <div
                    key={result.id}
                    data-testid={`result-item-${result.id}`}
                    style={{
                      padding: '16px',
                      background: '#f7fafc',
                      borderRadius: '12px',
                      borderLeft: `4px solid ${statusColor}`
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: '600', color: '#2d3748' }}>
                          {user ? `${user.first_name} ${user.last_name}` : 'Неизвестный'}
                        </div>
                        <div style={{ fontSize: '14px', color: '#718096', marginTop: '4px' }}>
                          {result.test_path} | {result.score}/{result.total_questions} ({percentage.toFixed(0)}%)
                        </div>
                      </div>
                      <div style={{
                        padding: '8px 16px',
                        background: statusColor,
                        color: 'white',
                        borderRadius: '20px',
                        fontWeight: '600',
                        fontSize: '14px'
                      }}>
                        {percentage.toFixed(0)}%
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="settings">
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '32px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)'
          }}>
            <h3 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '24px', color: '#2d3748' }}>
              Настройки сайта
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '600px' }}>
              <div>
                <Label htmlFor="site_name">Название сайта</Label>
                <Input
                  id="site_name"
                  data-testid="input-site-name"
                  value={settings?.site_name || ''}
                  onChange={(e) => setSettings({ ...settings, site_name: e.target.value })}
                  placeholder="Образовательные Тесты"
                />
              </div>

              <div>
                <Label htmlFor="primary_color">Основной цвет</Label>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <Input
                    id="primary_color"
                    data-testid="input-primary-color"
                    type="color"
                    value={settings?.primary_color || '#6366f1'}
                    onChange={(e) => setSettings({ ...settings, primary_color: e.target.value })}
                    style={{ width: '80px', height: '50px', cursor: 'pointer' }}
                  />
                  <span style={{ color: '#718096' }}>{settings?.primary_color}</span>
                </div>
              </div>

              <div>
                <Label htmlFor="secondary_color">Дополнительный цвет</Label>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <Input
                    id="secondary_color"
                    data-testid="input-secondary-color"
                    type="color"
                    value={settings?.secondary_color || '#8b5cf6'}
                    onChange={(e) => setSettings({ ...settings, secondary_color: e.target.value })}
                    style={{ width: '80px', height: '50px', cursor: 'pointer' }}
                  />
                  <span style={{ color: '#718096' }}>{settings?.secondary_color}</span>
                </div>
              </div>

              <Button
                onClick={handleUpdateSettings}
                data-testid="save-settings-button"
                style={{
                  marginTop: '16px',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  padding: '12px 32px'
                }}
              >
                Сохранить настройки
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminPanel;
