import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { ArrowLeft, ChevronRight } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const TopicsPage = ({ user }) => {
  const navigate = useNavigate();
  const { subjectId } = useParams();
  const [subject, setSubject] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSubject();
  }, [subjectId]);

  const fetchSubject = async () => {
    try {
      const response = await axios.get(`${API}/tests/subjects`);
      const foundSubject = response.data.find(s => s.id === subjectId);
      setSubject(foundSubject);
    } catch (error) {
      console.error('Error fetching subject:', error);
      toast.error('Ошибка загрузки данных');
    } finally {
      setLoading(false);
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

  if (!subject) {
    return (
      <div className="page-container">
        <p>Предмет не найден</p>
      </div>
    );
  }

  return (
    <div className="page-container" data-testid="topics-page">
      <div className="header">
        <button onClick={() => navigate('/home')} className="back-button" data-testid="back-button">
          <ArrowLeft size={20} />
          Назад
        </button>
        <div className="user-info">
          <span>{user.first_name}</span>
        </div>
      </div>

      <div style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
          <span style={{ fontSize: '48px' }}>{subject.icon}</span>
          <h2 style={{ fontSize: '32px', fontWeight: '700', color: '#2d3748' }}>
            {subject.name}
          </h2>
        </div>
        <p style={{ color: '#718096', fontSize: '16px' }}>
          Выберите раздел для прохождения тестов
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {subject.topics.map((topic) => (
          <div
            key={topic.id}
            style={{
              background: 'white',
              borderRadius: '16px',
              padding: '20px',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
            }}
          >
            <h3 style={{
              fontSize: '24px',
              fontWeight: '700',
              marginBottom: '16px',
              color: '#2d3748'
            }}>
              {topic.name}
            </h3>
            <div style={{ display: 'grid', gap: '12px' }}>
              {topic.subtopics.map((subtopic) => (
                <div
                  key={subtopic.id}
                  data-testid={`subtopic-card-${subtopic.id}`}
                  onClick={() => navigate(`/tests/${subjectId}/${topic.id}/${subtopic.id}`)}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '16px 20px',
                    background: 'linear-gradient(135deg, #f5f7fa 0%, #e4e9f2 100%)',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
                    e.currentTarget.style.color = 'white';
                    e.currentTarget.style.transform = 'translateX(8px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'linear-gradient(135deg, #f5f7fa 0%, #e4e9f2 100%)';
                    e.currentTarget.style.color = '#2d3748';
                    e.currentTarget.style.transform = 'translateX(0)';
                  }}
                >
                  <div>
                    <h4 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '4px' }}>
                      {subtopic.name}
                    </h4>
                    <p style={{ fontSize: '14px', opacity: 0.8 }}>
                      {subtopic.tests.length} {subtopic.tests.length === 1 ? 'тест' : 'теста'}
                    </p>
                  </div>
                  <ChevronRight size={24} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TopicsPage;
