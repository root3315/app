import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { Clock, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const TestTakingPage = ({ user }) => {
  const navigate = useNavigate();
  const { testPath } = useParams();
  const [test, setTest] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [startTime] = useState(Date.now());

  useEffect(() => {
    fetchTest();
  }, [testPath]);

  useEffect(() => {
    if (timeLeft <= 0 && test) {
      handleSubmit();
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, test]);

  const fetchTest = async () => {
    try {
      const response = await axios.get(`${API}/tests/structure`);
      const [subjectId, topicId, subtopicId, testIndex] = testPath.split('.');
      
      const subject = response.data.data.subjects.find(s => s.id === subjectId);
      const topic = subject?.topics.find(t => t.id === topicId);
      const subtopic = topic?.subtopics.find(st => st.id === subtopicId);
      const foundTest = subtopic?.tests[parseInt(testIndex)];

      setTest(foundTest);
      setTimeLeft(foundTest.time_limit);
    } catch (error) {
      console.error('Error fetching test:', error);
      toast.error('Ошибка загрузки теста');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!test) return;

    const timeSpent = Math.floor((Date.now() - startTime) / 1000);
    let score = 0;
    const answersList = [];

    test.questions.forEach((question, index) => {
      const userAnswer = answers[index] !== undefined ? answers[index] : -1;
      answersList.push(userAnswer);
      if (userAnswer === question.correct) {
        score++;
      }
    });

    try {
      await axios.post(`${API}/results`, {
        user_id: user.id,
        test_path: testPath,
        score,
        total_questions: test.questions.length,
        answers: answersList,
        time_spent: timeSpent
      });

      toast.success('Тест завершен!');
      navigate(`/result/${testPath}`);
    } catch (error) {
      console.error('Error saving result:', error);
      toast.error('Ошибка сохранения результата');
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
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

  if (!test) {
    return <div className="page-container">Тест не найден</div>;
  }

  const question = test.questions[currentQuestion];
  const progress = ((currentQuestion + 1) / test.questions.length) * 100;

  return (
    <div className="page-container" data-testid="test-taking-page">
      <div style={{
        background: 'white',
        borderRadius: '16px',
        padding: '24px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
        marginBottom: '24px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h2 style={{ fontSize: '24px', fontWeight: '700', color: '#2d3748' }}>
              {test.title}
            </h2>
            <p style={{ color: '#718096', marginTop: '4px' }}>
              Вопрос {currentQuestion + 1} из {test.questions.length}
            </p>
          </div>
          <div
            className={`timer ${timeLeft < 60 ? 'warning' : ''}`}
            data-testid="timer"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 20px',
              background: timeLeft < 60 ? '#fed7d7' : 'white',
              color: timeLeft < 60 ? '#c53030' : '#667eea',
              borderRadius: '12px',
              fontWeight: '700',
              fontSize: '20px',
              boxShadow: '0 4px 15px rgba(0, 0, 0, 0.08)'
            }}
          >
            <Clock size={24} />
            {formatTime(timeLeft)}
          </div>
        </div>

        <div className="progress-bar" style={{ marginBottom: '20px' }}>
          <div className="progress-fill" style={{ width: `${progress}%` }}></div>
        </div>
      </div>

      <div style={{
        background: 'white',
        borderRadius: '16px',
        padding: '32px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)'
      }}>
        <h3 style={{
          fontSize: '20px',
          fontWeight: '600',
          marginBottom: '24px',
          color: '#2d3748',
          lineHeight: '1.6'
        }}>
          {question.question}
        </h3>

        <RadioGroup
          value={answers[currentQuestion]?.toString()}
          onValueChange={(value) => setAnswers({ ...answers, [currentQuestion]: parseInt(value) })}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {question.options.map((option, index) => (
              <div
                key={index}
                data-testid={`option-${index}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '16px 20px',
                  background: answers[currentQuestion] === index
                    ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                    : '#f7fafc',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  border: answers[currentQuestion] === index ? '2px solid #667eea' : '2px solid transparent'
                }}
                onClick={() => setAnswers({ ...answers, [currentQuestion]: index })}
              >
                <RadioGroupItem value={index.toString()} id={`option-${index}`} />
                <Label
                  htmlFor={`option-${index}`}
                  style={{
                    marginLeft: '12px',
                    cursor: 'pointer',
                    fontSize: '16px',
                    color: answers[currentQuestion] === index ? 'white' : '#2d3748',
                    fontWeight: answers[currentQuestion] === index ? '600' : '400'
                  }}
                >
                  {option}
                </Label>
              </div>
            ))}
          </div>
        </RadioGroup>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '32px', gap: '12px' }}>
          <Button
            onClick={() => setCurrentQuestion(prev => Math.max(0, prev - 1))}
            disabled={currentQuestion === 0}
            data-testid="prev-button"
            variant="outline"
            style={{ flex: 1 }}
          >
            Назад
          </Button>
          
          {currentQuestion < test.questions.length - 1 ? (
            <Button
              onClick={() => setCurrentQuestion(prev => prev + 1)}
              data-testid="next-button"
              style={{
                flex: 1,
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white'
              }}
            >
              Далее
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              data-testid="submit-button"
              style={{
                flex: 1,
                background: 'linear-gradient(135deg, #48bb78 0%, #38a169 100%)',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <CheckCircle size={20} />
              Завершить
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default TestTakingPage;
