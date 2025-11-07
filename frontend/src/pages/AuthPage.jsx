import React, { useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AuthPage = ({ telegramUser, onRegister }) => {
  const [formData, setFormData] = useState({
    first_name: telegramUser?.first_name || '',
    last_name: telegramUser?.last_name || '',
    patronymic: '',
    phone: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.first_name || !formData.last_name || !formData.phone) {
      toast.error('Заполните все обязательные поля');
      return;
    }

    setLoading(true);
    try {
      const telegram_id = telegramUser?.id?.toString() || `test_${Date.now()}`;
      
      const response = await axios.post(`${API}/auth/register`, {
        telegram_id,
        ...formData
      });

      toast.success('Регистрация успешна!');
      onRegister(response.data);
    } catch (error) {
      console.error('Registration error:', error);
      toast.error(error.response?.data?.detail || 'Ошибка регистрации');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page" data-testid="auth-page" style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}>
      <div style={{
        background: 'white',
        borderRadius: '24px',
        padding: '40px',
        maxWidth: '500px',
        width: '100%',
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <h1 style={{
            fontSize: '32px',
            fontWeight: '700',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '12px'
          }}>
            Регистрация
          </h1>
          <p style={{ color: '#718096', fontSize: '16px' }}>
            Заполните данные для начала работы
          </p>
        </div>

        <form onSubmit={handleSubmit} data-testid="registration-form">
          <div style={{ marginBottom: '20px' }}>
            <Label htmlFor="first_name">Имя *</Label>
            <Input
              id="first_name"
              data-testid="input-first-name"
              type="text"
              value={formData.first_name}
              onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
              placeholder="Ваше имя"
              required
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <Label htmlFor="last_name">Фамилия *</Label>
            <Input
              id="last_name"
              data-testid="input-last-name"
              type="text"
              value={formData.last_name}
              onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
              placeholder="Ваша фамилия"
              required
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <Label htmlFor="patronymic">Отчество</Label>
            <Input
              id="patronymic"
              data-testid="input-patronymic"
              type="text"
              value={formData.patronymic}
              onChange={(e) => setFormData({ ...formData, patronymic: e.target.value })}
              placeholder="Ваше отчество (необязательно)"
            />
          </div>

          <div style={{ marginBottom: '28px' }}>
            <Label htmlFor="phone">Телефон *</Label>
            <Input
              id="phone"
              data-testid="input-phone"
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="+7 (999) 123-45-67"
              required
            />
          </div>

          <Button
            type="submit"
            data-testid="register-button"
            disabled={loading}
            style={{
              width: '100%',
              padding: '14px',
              fontSize: '16px',
              fontWeight: '600',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              border: 'none',
              borderRadius: '12px',
              color: 'white',
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.3s ease'
            }}
          >
            {loading ? 'Загрузка...' : 'Зарегистрироваться'}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default AuthPage;
