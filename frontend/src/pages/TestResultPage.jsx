import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { ArrowLeft, Trophy, Clock, CheckCircle, XCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const TestResultPage = ({ user }) => {
  const navigate = useNavigate();
  const { testPath } = useParams();
  const [result, setResult] = useState(null);
  const [test, setTest] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [testPath]);

  const fetchData = async () => {
    try {
      const [resultRes, structureRes] = await Promise.all([
        axios.get(`${API}/results/test/${testPath}`, {
          params: { user_id: user.id }
        }),
        axios.get(`${API}/tests/structure`)
      ]);

      const [subjectId, topicId, subtopicId, testIndex] = testPath.split('.');
      const subject = structureRes.data.data.subjects.find(s => s.id === subjectId);
      const topic = subject?.topics.find(t => t.id === topicId);
      const subtopic = topic?.subtopics.find(st => st.id === subtopicId);
      const foundTest = subtopic?.tests[parseInt(testIndex)];

      setTest(foundTest);
      setResult(resultRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Ошибка загрузки данных');
    } finally {
      setLoading(false);
    }
  };

  const handleRetake = async () => {
    navigate(`/test/${testPath}`);
  };

  const handleBack = () => {
    const [subjectId, topicId, subtopicId] = testPath.split('.');
    navigate(`/tests/${subjectId}/${topicId}/${subtopicId}`);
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

  if (!result || !test) {
    return <div className="page-container">Результаты не найдены</div>;
  }

  const percentage = (result.score / result.total_questions) * 100;
  const status = percentage >= 80 ? 'excellent' : percentage >= 60 ? 'good' : 'poor';
  const statusColor = status === 'excellent' ? '#48bb78' : status === 'good' ? '#ed8936' : '#f56565';
  const statusLabel = status === 'excellent' ? 'Отлично' : status === 'good' ? 'Хорошо' : 'Плохо';

  return (
    <div className="page-container" data-testid="test-result-page">
      <div className="header">
        <button onClick={handleBack} className="back-button" data-testid="back-button">
          <ArrowLeft size={20} />
          К списку тестов
        </button>
        <div className="user-info">
          <span>{user.first_name}</span>
        </div>
      </div>

      {/* Results Summary */}
      <div style={{
        background: `linear-gradient(135deg, ${statusColor}15 0%, ${statusColor}30 100%)`,
        borderRadius: '24px',
        padding: '40px',
        marginBottom: '24px',
        border: `3px solid ${statusColor}`,
        textAlign: 'center'
      }}>
        <Trophy size={64} style={{ color: statusColor, marginBottom: '16px' }} />
        <h2 style={{ fontSize: '32px', fontWeight: '700', color: '#2d3748', marginBottom: '8px' }}>
          {test.title}
        </h2>
        <div style={{
          display: 'inline-block',
          padding: '12px 24px',
          borderRadius: '30px',
          background: statusColor,
          color: 'white',
          fontWeight: '700',
          fontSize: '20px',
          marginBottom: '24px'
        }}>
          {statusLabel}
        </div>
        
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '20px',
          marginTop: '24px'
        }}>
          <div>
            <div style={{ fontSize: '48px', fontWeight: '700', color: statusColor }}>
              {result.score}/{result.total_questions}
            </div>
            <div style={{ color: '#718096', marginTop: '8px' }}>Правильных ответов</div>
          </div>
          <div>
            <div style={{ fontSize: '48px', fontWeight: '700', color: statusColor }}>
              {percentage.toFixed(0)}%
            </div>
            <div style={{ color: '#718096', marginTop: '8px' }}>Результат</div>
          </div>
          <div>
            <div style={{ fontSize: '48px', fontWeight: '700', color: statusColor }}>
              {Math.floor(result.time_spent / 60)}:{(result.time_spent % 60).toString().padStart(2, '0')}
            </div>
            <div style={{ color: '#718096', marginTop: '8px' }}>Время</div>
          </div>
        </div>
      </div>

      {/* Detailed Answers */}
      <div style={{
        background: 'white',
        borderRadius: '16px',
        padding: '32px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
        marginBottom: '24px'
      }}>
        <h3 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '24px', color: '#2d3748' }}>
          Детальные результаты
        </h3>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {test.questions.map((question, index) => {
            const userAnswer = result.answers[index];
            const isCorrect = userAnswer === question.correct;
            
            return (
              <div
                key={index}
                style={{
                  padding: '20px',
                  background: isCorrect ? '#f0fff4' : '#fff5f5',
                  borderRadius: '12px',
                  border: `2px solid ${isCorrect ? '#48bb78' : '#f56565'}`
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  {isCorrect ? (
                    <CheckCircle size={24} style={{ color: '#48bb78', flexShrink: 0, marginTop: '2px' }} />
                  ) : (
                    <XCircle size={24} style={{ color: '#f56565', flexShrink: 0, marginTop: '2px' }} />
                  )}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: '600', marginBottom: '12px', color: '#2d3748' }}>
                      Вопрос {index + 1}: {question.question}
                    </div>
                    <div style={{ marginLeft: '12px' }}>
                      {question.options.map((option, optIndex) => (
                        <div
                          key={optIndex}
                          style={{
                            padding: '8px 12px',
                            marginBottom: '8px',
                            borderRadius: '8px',
                            background:
                              optIndex === question.correct
                                ? '#c6f6d5'
                                : optIndex === userAnswer && !isCorrect
                                ? '#fed7d7'
                                : 'transparent',
                            fontWeight: optIndex === question.correct || optIndex === userAnswer ? '600' : '400',
                            color: '#2d3748'
                          }}
                        >
                          {option}
                          {optIndex === question.correct && ' ✓ (Правильный ответ)'}
                          {optIndex === userAnswer && !isCorrect && ' ✗ (Ваш ответ)'}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
        <Button
          onClick={handleRetake}
          data-testid="retake-button"
          style={{
            padding: '14px 32px',
            fontSize: '16px',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <RefreshCw size={20} />
          Перепройти тест
        </Button>
        <Button
          onClick={handleBack}
          data-testid="back-to-list-button"
          variant="outline"
          style={{
            padding: '14px 32px',
            fontSize: '16px'
          }}
        >
          К списку
        </Button>
      </div>
    </div>
  );
};

export default TestResultPage;
