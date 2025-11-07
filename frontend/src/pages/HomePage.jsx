import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { User, Settings } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const HomePage = ({ user }) => {
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSubjects();
  }, []);

  const fetchSubjects = async () => {
    try {
      const response = await axios.get(`${API}/tests/subjects`);
      setSubjects(response.data);
    } catch (error) {
      console.error('Error fetching subjects:', error);
      toast.error('Ошибка загрузки предметов');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container" data-testid="home-page">
      <div className="header">
        <h1 data-testid="page-title">Образовательные Тесты</h1>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <div className="user-info" data-testid="user-info">
            <User size={20} />
            <span>{user.first_name} {user.last_name}</span>
          </div>
          {user.is_admin && (
            <button
              onClick={() => navigate('/admin')}
              data-testid="admin-button"
              style={{
                padding: '10px 18px',
                background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '30px',
                cursor: 'pointer',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 4px 15px rgba(245, 87, 108, 0.3)',
                transition: 'all 0.3s ease'
              }}
            >
              <Settings size={18} />
              Админ
            </button>
          )}
        </div>
      </div>

      <div style={{ marginBottom: '24px' }}>
        <h2 style={{
          fontSize: '24px',
          fontWeight: '700',
          color: '#2d3748',
          marginBottom: '8px'
        }}>
          Выберите предмет
        </h2>
        <p style={{ color: '#718096', fontSize: '16px' }}>
          Начните прохождение тестов по выбранному предмету
        </p>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px' }} data-testid="loading-subjects">
          <div className="loader" style={{ margin: '0 auto' }}></div>
        </div>
      ) : (
        <div className="cards-grid">
          {subjects.map((subject) => (
            <div
              key={subject.id}
              data-testid={`subject-card-${subject.id}`}
              className="card"
              onClick={() => navigate(`/topics/${subject.id}`)}
              style={{ cursor: 'pointer' }}
            >
              <div className="card-icon">{subject.icon}</div>
              <h3 className="card-title">{subject.name}</h3>
              <p className="card-subtitle">
                {subject.topics.length} {subject.topics.length === 1 ? 'раздел' : 'раздела'}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default HomePage;
