import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { ArrowLeft, Clock, Award } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const TestsListPage = ({ user }) => {
  const navigate = useNavigate();
  const { subjectId, topicId, subtopicId } = useParams();
  const [tests, setTests] = useState([]);
  const [results, setResults] = useState({});
  const [subtopic, setSubtopic] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [subjectId, topicId, subtopicId]);

  const fetchData = async () => {
    try {
      const [structureRes, resultsRes] = await Promise.all([
        axios.get(`${API}/tests/subjects`),
        axios.get(`${API}/results/user/${user.id}`)
      ]);

      const subject = structureRes.data.find(s => s.id === subjectId);
      const topic = subject?.topics.find(t => t.id === topicId);
      const foundSubtopic = topic?.subtopics.find(st => st.id === subtopicId);

      setSubtopic(foundSubtopic);
      setTests(foundSubtopic?.tests || []);

      // Map results by test path
      const resultsMap = {};
      resultsRes.data.forEach(result => {
        resultsMap[result.test_path] = result;
      });
      setResults(resultsMap);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Ошибка загрузки данных');
    } finally {
      setLoading(false);
    }
  };

  const getTestStatus = (testIndex) => {
    const testPath = `${subjectId}.${topicId}.${subtopicId}.${testIndex}`;
    const result = results[testPath];
    
    if (!result) return null;
    
    const percentage = (result.score / result.total_questions) * 100;
    
    if (percentage >= 80) return { color: '#48bb78', label: 'Отлично' };
    if (percentage >= 60) return { color: '#ed8936', label: 'Хорошо' };
    return { color: '#f56565', label: 'Плохо' };
  };

  const handleTestClick = (testIndex) => {
    const testPath = `${subjectId}.${topicId}.${subtopicId}.${testIndex}`;
    const result = results[testPath];
    
    if (result) {
      navigate(`/result/${testPath}`);
    } else {
      navigate(`/test/${testPath}`);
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
    <div className="page-container" data-testid="tests-list-page">
      <div className="header">
        <button
          onClick={() => navigate(`/topics/${subjectId}`)}
          className="back-button"
          data-testid="back-button"
        >
          <ArrowLeft size={20} />
          Назад
        </button>
        <div className="user-info">
          <span>{user.first_name}</span>
        </div>
      </div>

      <div style={{ marginBottom: '24px' }}>
        <h2 style={{ fontSize: '28px', fontWeight: '700', color: '#2d3748', marginBottom: '8px' }}>
          {subtopic?.name}
        </h2>
        <p style={{ color: '#718096', fontSize: '16px' }}>
          Выберите тест для прохождения или просмотра результатов
        </p>
      </div>

      <div style={{ display: 'grid', gap: '16px' }}>
        {tests.map((test, index) => {
          const status = getTestStatus(index);
          
          return (
            <div
              key={index}
              data-testid={`test-card-${index}`}
              onClick={() => handleTestClick(index)}
              style={{
                background: 'white',
                borderRadius: '16px',
                padding: '24px',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                border: status ? `3px solid ${status.color}` : '3px solid transparent',
                position: 'relative',
                overflow: 'hidden'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = '0 8px 30px rgba(102, 126, 234, 0.2)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 20px rgba(0, 0, 0, 0.08)';
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  <h3 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '12px', color: '#2d3748' }}>
                    Тест {index + 1}: {test.title}
                  </h3>
                  <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#718096' }}>
                      <Clock size={18} />
                      <span>{test.time_limit / 60} минут</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#718096' }}>
                      <Award size={18} />
                      <span>{test.questions.length} вопросов</span>
                    </div>
                  </div>
                </div>
                {status && (
                  <div
                    data-testid={`status-badge-${index}`}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '20px',
                      background: status.color,
                      color: 'white',
                      fontWeight: '600',
                      fontSize: '14px'
                    }}
                  >
                    {status.label}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TestsListPage;
