import React, { useState, useEffect } from 'react';
import { CheckCircle, AlertCircle, Loader2, BookOpen, Lightbulb, TrendingUp, Crown, Zap, Download, Upload, Clipboard, Languages, FileText, Hash, GraduationCap, Search, Sparkles } from 'lucide-react';

export default function GrammarChecker() {
  const [inputText, setInputText] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [activeTab, setActiveTab] = useState('grammar');
  
  // Subscription state
  const [userPlan, setUserPlan] = useState(null);
  const [tokensUsed, setTokensUsed] = useState(0);
  const [showPlans, setShowPlans] = useState(false);
  const [showExtensionModal, setShowExtensionModal] = useState(false);

  // Translation state
  const [targetLanguage, setTargetLanguage] = useState('Spanish');

  // Load subscription data
  useEffect(() => {
    const plan = { type: userPlan?.type || 'free', tokensUsed };
    setUserPlan(plan);
  }, []);

  const plans = [
    {
      name: 'Free',
      price: 0,
      tokens: 10000,
      features: ['10,000 tokens', 'Basic grammar check', 'Limited explanations', 'Community support']
    },
    {
      name: 'Starter',
      price: 5,
      tokens: 100000,
      features: ['100,000 tokens', 'Advanced grammar check', 'Detailed explanations', 'Priority support', 'All writing tools']
    },
    {
      name: 'Pro',
      price: 10,
      tokens: 500000,
      features: ['500,000 tokens', 'Premium grammar check', 'Expert explanations', '24/7 Premium support', 'All advanced tools', 'Plagiarism detection']
    }
  ];

  const tools = [
    { id: 'grammar', name: 'Grammar Checker', icon: CheckCircle, color: 'blue' },
    { id: 'translate', name: 'Translator', icon: Languages, color: 'purple' },
    { id: 'summarize', name: 'Summarizer', icon: FileText, color: 'green' },
    { id: 'wordcount', name: 'Word Counter', icon: Hash, color: 'orange' },
    { id: 'essay', name: 'Essay Checker', icon: GraduationCap, color: 'red' },
    { id: 'plagiarism', name: 'Plagiarism Detector', icon: Search, color: 'pink' },
    { id: 'paraphrase', name: 'Paraphraser', icon: Sparkles, color: 'indigo' }
  ];

  const selectPlan = (plan) => {
    const newPlan = {
      type: plan.name.toLowerCase(),
      maxTokens: plan.tokens,
      price: plan.price
    };
    setUserPlan(newPlan);
    setTokensUsed(0);
    setShowPlans(false);
  };

  const getCurrentPlan = () => {
    if (!userPlan || userPlan.type === 'free') {
      return { name: 'Free', maxTokens: 10000, price: 0 };
    }
    const plan = plans.find(p => p.name.toLowerCase() === userPlan.type);
    return { name: plan.name, maxTokens: plan.tokens, price: plan.price };
  };

  const getRemainingTokens = () => {
    const current = getCurrentPlan();
    return current.maxTokens - tokensUsed;
  };

  const getTokenPercentage = () => {
    const current = getCurrentPlan();
    return (tokensUsed / current.maxTokens) * 100;
  };

  const handleInstallExtension = () => {
    window.open('https://chrome.google.com/webstore', '_blank');
  };

  const handlePasteText = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setInputText(text);
        setError('');
      }
    } catch (err) {
      setError('Unable to access clipboard. Please paste manually using Ctrl+V or Cmd+V');
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const validTypes = ['text/plain', 'application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!validTypes.includes(file.type)) {
      setError('Please upload a .txt, .pdf, or .docx file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be less than 5MB');
      return;
    }

    setUploadedFileName(file.name);
    setError('');
    setLoading(true);

    try {
      if (file.type === 'text/plain') {
        const text = await file.text();
        setInputText(text);
      } else if (file.type === 'application/pdf') {
        const arrayBuffer = await file.arrayBuffer();
        const uint8Array = new Uint8Array(arrayBuffer);
        const base64 = btoa(String.fromCharCode(...uint8Array));
        
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'claude-sonnet-4-20250514',
            max_tokens: 1000,
            messages: [{
              role: 'user',
              content: [
                {
                  type: 'document',
                  source: {
                    type: 'base64',
                    media_type: 'application/pdf',
                    data: base64
                  }
                },
                {
                  type: 'text',
                  text: 'Extract all the text from this PDF document and return only the text content, no explanations.'
                }
              ]
            }]
          })
        });

        const data = await response.json();
        const extractedText = data.content
          .filter(item => item.type === 'text')
          .map(item => item.text)
          .join('\n');
        
        setInputText(extractedText);
      } else if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        const arrayBuffer = await file.arrayBuffer();
        const mammoth = await import('mammoth');
        const result = await mammoth.extractRawText({ arrayBuffer });
        setInputText(result.value);
      }
    } catch (err) {
      setError('Failed to process file. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const analyzeText = async () => {
    if (!inputText.trim()) {
      setError('Please enter some text to analyze');
      return;
    }

    const remaining = getRemainingTokens();
    const estimatedTokens = Math.ceil(inputText.length / 4);

    if (estimatedTokens > remaining) {
      setError(`Not enough tokens! You need approximately ${estimatedTokens} tokens but only have ${remaining} remaining. Please upgrade your plan.`);
      setShowPlans(true);
      return;
    }

    setLoading(true);
    setError('');
    setAnalysis(null);

    try {
      let prompt = '';
      
      switch(activeTab) {
        case 'grammar':
          prompt = `You are a helpful English writing tutor. Analyze the following text for grammar errors, sentence structure issues, and suggest improvements. Provide your response in the following JSON format (respond ONLY with valid JSON, no markdown, no preambles):

{
  "correctedText": "The improved version of the text",
  "issues": [
    {
      "type": "Grammar|Punctuation|Structure|Word Choice|Clarity",
      "original": "the problematic part",
      "corrected": "the corrected version",
      "explanation": "detailed explanation of why this is wrong and how to fix it",
      "rule": "the grammar rule or writing principle involved"
    }
  ],
  "overallFeedback": "general feedback about the writing quality and areas for improvement",
  "tips": ["tip 1", "tip 2", "tip 3"]
}

Text to analyze: "${inputText}"`;
          break;

        case 'translate':
          prompt = `Translate the following text to ${targetLanguage}. Respond ONLY with valid JSON:
{
  "translatedText": "the translation",
  "originalLanguage": "detected language",
  "targetLanguage": "${targetLanguage}",
  "confidence": "high/medium/low"
}

Text: "${inputText}"`;
          break;

        case 'summarize':
          prompt = `Summarize the following text in a concise manner. Respond ONLY with valid JSON:
{
  "summary": "concise summary of the text",
  "keyPoints": ["point 1", "point 2", "point 3"],
  "wordCount": "original vs summary word count",
  "readingTime": "estimated reading time"
}

Text: "${inputText}"`;
          break;

        case 'wordcount':
          const words = inputText.trim().split(/\s+/).length;
          const sentences = inputText.split(/[.!?]+/).filter(s => s.trim()).length;
          const paragraphs = inputText.split(/\n\n+/).filter(p => p.trim()).length;
          const readingTime = Math.ceil(words / 200);
          
          setAnalysis({
            type: 'wordcount',
            words,
            characters: inputText.length,
            charactersNoSpaces: inputText.replace(/\s/g, '').length,
            sentences,
            paragraphs,
            readingTime,
            speakingTime: Math.ceil(words / 130)
          });
          setLoading(false);
          return;

        case 'essay':
          prompt = `Analyze this essay for structure, coherence, argumentation, and academic quality. Respond ONLY with valid JSON:
{
  "score": "score out of 100",
  "strengths": ["strength 1", "strength 2"],
  "weaknesses": ["weakness 1", "weakness 2"],
  "structure": "analysis of essay structure",
  "thesis": "analysis of thesis statement",
  "arguments": "analysis of arguments",
  "improvements": ["improvement 1", "improvement 2", "improvement 3"]
}

Essay: "${inputText}"`;
          break;

        case 'plagiarism':
          prompt = `Analyze this text for potential plagiarism indicators. Respond ONLY with valid JSON:
{
  "riskLevel": "Low|Medium|High",
  "indicators": ["indicator 1", "indicator 2"],
  "suggestions": ["suggestion 1", "suggestion 2"],
  "note": "explanation of the analysis"
}

Text: "${inputText}"`;
          break;

        case 'paraphrase':
          prompt = `Paraphrase the following text while maintaining the original meaning. Respond ONLY with valid JSON:
{
  "original": "original text",
  "paraphrased": "paraphrased version",
  "changes": ["change 1", "change 2"],
  "similarity": "percentage similarity"
}

Text: "${inputText}"`;
          break;
      }

      if (activeTab !== 'wordcount') {
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'claude-sonnet-4-20250514',
            max_tokens: 1000,
            messages: [{
              role: 'user',
              content: prompt
            }]
          })
        });

        const data = await response.json();
        const textContent = data.content
          .filter(item => item.type === 'text')
          .map(item => item.text)
          .join('\n');

        const cleanJson = textContent.replace(/```json\n?|\n?```/g, '').trim();
        const result = JSON.parse(cleanJson);
        result.type = activeTab;
        
        const tokensConsumed = Math.ceil((inputText.length + textContent.length) / 4);
        setTokensUsed(prev => prev + tokensConsumed);
        
        setAnalysis(result);
      }
    } catch (err) {
      setError('Failed to analyze text. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getTypeColor = (type) => {
    const colors = {
      'Grammar': 'bg-red-100 text-red-800 border-red-300',
      'Punctuation': 'bg-orange-100 text-orange-800 border-orange-300',
      'Structure': 'bg-blue-100 text-blue-800 border-blue-300',
      'Word Choice': 'bg-purple-100 text-purple-800 border-purple-300',
      'Clarity': 'bg-green-100 text-green-800 border-green-300'
    };
    return colors[type] || 'bg-gray-100 text-gray-800 border-gray-300';
  };

  const currentPlan = getCurrentPlan();
  const tokenPercentage = getTokenPercentage();
  const remainingTokens = getRemainingTokens();

  const renderResults = () => {
    if (!analysis) return null;

    switch(analysis.type) {
      case 'grammar':
        return (
          <div className="space-y-6">
            <div className="bg-green-50 border-2 border-green-300 rounded-xl p-6 shadow-md">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle className="w-6 h-6 text-green-600" />
                <h2 className="text-2xl font-bold text-green-800">Improved Version</h2>
              </div>
              <p className="text-gray-800 text-lg leading-relaxed">{analysis.correctedText}</p>
            </div>

            {analysis.issues && analysis.issues.length > 0 && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <AlertCircle className="w-6 h-6 text-orange-600" />
                  Issues Found ({analysis.issues.length})
                </h2>
                
                <div className="space-y-4">
                  {analysis.issues.map((issue, idx) => (
                    <div key={idx} className="border-l-4 border-blue-500 bg-gray-50 p-5 rounded-r-lg">
                      <div className="flex items-start justify-between mb-3">
                        <span className={`px-3 py-1 rounded-full text-sm font-semibold border ${getTypeColor(issue.type)}`}>
                          {issue.type}
                        </span>
                      </div>
                      
                      <div className="space-y-3">
                        <div>
                          <p className="text-sm font-semibold text-gray-600 mb-1">Original:</p>
                          <p className="text-red-700 bg-red-50 p-2 rounded border border-red-200 line-through">
                            {issue.original}
                          </p>
                        </div>
                        
                        <div>
                          <p className="text-sm font-semibold text-gray-600 mb-1">Corrected:</p>
                          <p className="text-green-700 bg-green-50 p-2 rounded border border-green-200 font-medium">
                            {issue.corrected}
                          </p>
                        </div>
                        
                        <div>
                          <p className="text-sm font-semibold text-gray-600 mb-1">Explanation:</p>
                          <p className="text-gray-700 leading-relaxed">{issue.explanation}</p>
                        </div>
                        
                        <div>
                          <p className="text-sm font-semibold text-gray-600 mb-1">Rule:</p>
                          <p className="text-blue-700 bg-blue-50 p-2 rounded border border-blue-200 italic">
                            {issue.rule}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl shadow-lg p-6 border-2 border-purple-200">
              <h2 className="text-2xl font-bold text-gray-800 mb-3 flex items-center gap-2">
                <TrendingUp className="w-6 h-6 text-purple-600" />
                Overall Feedback
              </h2>
              <p className="text-gray-700 leading-relaxed text-lg">{analysis.overallFeedback}</p>
            </div>

            {analysis.tips && analysis.tips.length > 0 && (
              <div className="bg-yellow-50 border-2 border-yellow-300 rounded-xl shadow-lg p-6">
                <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <Lightbulb className="w-6 h-6 text-yellow-600" />
                  Writing Tips for Improvement
                </h2>
                <ul className="space-y-3">
                  {analysis.tips.map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-6 h-6 bg-yellow-400 text-white rounded-full flex items-center justify-center font-bold text-sm">
                        {idx + 1}
                      </span>
                      <span className="text-gray-700 leading-relaxed">{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );

      case 'translate':
        return (
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Languages className="w-6 h-6 text-purple-600" />
              Translation
            </h2>
            <div className="space-y-4">
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-2">Original ({analysis.originalLanguage}):</p>
                <p className="text-gray-700 bg-gray-50 p-4 rounded-lg border">{inputText}</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-2">Translation ({analysis.targetLanguage}):</p>
                <p className="text-gray-800 bg-purple-50 p-4 rounded-lg border-2 border-purple-300 text-lg">{analysis.translatedText}</p>
              </div>
              <p className="text-sm text-gray-600">Confidence: <span className="font-semibold capitalize">{analysis.confidence}</span></p>
            </div>
          </div>
        );

      case 'summarize':
        return (
          <div className="space-y-6">
            <div className="bg-green-50 border-2 border-green-300 rounded-xl p-6 shadow-md">
              <h2 className="text-2xl font-bold text-green-800 mb-3 flex items-center gap-2">
                <FileText className="w-6 h-6" />
                Summary
              </h2>
              <p className="text-gray-800 text-lg leading-relaxed">{analysis.summary}</p>
              <div className="mt-4 flex gap-4 text-sm text-gray-600">
                <span>📝 {analysis.wordCount}</span>
                <span>⏱️ {analysis.readingTime}</span>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-xl font-bold text-gray-800 mb-3">Key Points</h3>
              <ul className="space-y-2">
                {analysis.keyPoints.map((point, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-green-600">•</span>
                    <span className="text-gray-700">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        );

      case 'wordcount':
        return (
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
              <Hash className="w-6 h-6 text-orange-600" />
              Text Statistics
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-orange-50 p-4 rounded-lg border-2 border-orange-200">
                <p className="text-sm text-gray-600 mb-1">Words</p>
                <p className="text-3xl font-bold text-orange-600">{analysis.words}</p>
              </div>
              <div className="bg-blue-50 p-4 rounded-lg border-2 border-blue-200">
                <p className="text-sm text-gray-600 mb-1">Characters</p>
                <p className="text-3xl font-bold text-blue-600">{analysis.characters}</p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg border-2 border-green-200">
                <p className="text-sm text-gray-600 mb-1">Characters (no spaces)</p>
                <p className="text-3xl font-bold text-green-600">{analysis.charactersNoSpaces}</p>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg border-2 border-purple-200">
                <p className="text-sm text-gray-600 mb-1">Sentences</p>
                <p className="text-3xl font-bold text-purple-600">{analysis.sentences}</p>
              </div>
              <div className="bg-pink-50 p-4 rounded-lg border-2 border-pink-200">
                <p className="text-sm text-gray-600 mb-1">Paragraphs</p>
                <p className="text-3xl font-bold text-pink-600">{analysis.paragraphs}</p>
              </div>
              <div className="bg-indigo-50 p-4 rounded-lg border-2 border-indigo-200">
                <p className="text-sm text-gray-600 mb-1">Reading Time</p>
                <p className="text-3xl font-bold text-indigo-600">{analysis.readingTime} min</p>
              </div>
            </div>
          </div>
        );

      case 'essay':
        return (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-red-50 to-orange-50 border-2 border-red-300 rounded-xl p-6 shadow-md">
              <h2 className="text-2xl font-bold text-gray-800 mb-3 flex items-center gap-2">
                <GraduationCap className="w-6 h-6 text-red-600" />
                Essay Score
              </h2>
              <p className="text-5xl font-bold text-red-600">{analysis.score}/100</p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-green-50 border-2 border-green-300 rounded-xl p-6">
                <h3 className="text-xl font-bold text-green-800 mb-3">✓ Strengths</h3>
                <ul className="space-y-2">
                  {analysis.strengths.map((s, idx) => (
                    <li key={idx} className="text-gray-700">• {s}</li>
                  ))}
                </ul>
              </div>

              <div className="bg-red-50 border-2 border-red-300 rounded-xl p-6">
                <h3 className="text-xl font-bold text-red-800 mb-3">✗ Weaknesses</h3>
                <ul className="space-y-2">
                  {analysis.weaknesses.map((w, idx) => (
                    <li key={idx} className="text-gray-700">• {w}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6 space-y-4">
              <div>
                <h3 className="text-lg font-bold text-gray-800 mb-2">Structure Analysis</h3>
                <p className="text-gray-700">{analysis.structure}</p>
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-800 mb-2">Thesis Statement</h3>
                <p className="text-gray-700">{analysis.thesis}</p>
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-800 mb-2">Arguments</h3>
                <p className="text-gray-700">{analysis.arguments}</p>
              </div>
            </div>

            <div className="bg-blue-50 border-2 border-blue-300 rounded-xl p-6">
              <h3 className="text-xl font-bold text-gray-800 mb-3">💡 Improvements</h3>
              <ul className="space-y-2">
                {analysis.improvements.map((imp, idx) => (
                  <li key={idx} className="text-gray-700">• {imp}</li>
                ))}
              </ul>
            </div>
          </div>
        );

      case 'plagiarism':
        return (
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Search className="w-6 h-6 text-pink-600" />
              Plagiarism Analysis
            </h2>
            
            <div className={`p-6 rounded-lg mb-6 border-2 ${
              analysis.riskLevel === 'Low' ? 'bg-green-50 border-green-300' :
              analysis.riskLevel === 'Medium' ? 'bg-yellow-50 border-yellow-300' :
              'bg-red-50 border-red-300'
            }`}>
              <p className="text-sm text-gray-600 mb-2">Risk Level</p>
              <p className={`text-4xl font-bold ${
                analysis.riskLevel === 'Low' ? 'text-green-600' :
                analysis.riskLevel === 'Medium' ? 'text-yellow-600' :
                'text-red-600'
              }`}>{analysis.riskLevel}</p>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-bold text-gray-800 mb-2">Indicators</h3>
                <ul className="space-y-2">
                  {analysis.indicators.map((ind, idx) => (
                    <li key={idx} className="text-gray-700 bg-gray-50 p-3 rounded-lg">• {ind}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-bold text-gray-800 mb-2">Suggestions</h3>
                <ul className="space-y-2">
                  {analysis.suggestions.map((sug, idx) => (
                    <li key={idx} className="text-gray-700 bg-blue-50 p-3 rounded-lg">• {sug}</li>
                  ))}
                </ul>
              </div>

              <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-300">
                <p className="text-sm text-gray-700">{analysis.note}</p>
              </div>
            </div>
          </div>
        );

      case 'paraphrase':
        return (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Sparkles className="w-6 h-6 text-indigo-600" />
                Paraphrased Version
              </h2>
              
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-semibold text-gray-600 mb-2">Original:</p>
                  <p className="text-gray-700 bg-gray-50 p-4 rounded-lg border">{analysis.original}</p>
                </div>
                
                <div>
                  <p className="text-sm font-semibold text-gray-600 mb-2">Paraphrased:</p>
                  <p className="text-gray-800 bg-indigo-50 p-4 rounded-lg border-2 border-indigo-300 text-lg">{analysis.paraphrased}</p>
                </div>

                <div className="bg-blue-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600 mb-2">Similarity: <span className="font-bold text-blue-600">{analysis.similarity}</span></p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-xl font-bold text-gray-800 mb-3">Key Changes</h3>
              <ul className="space-y-2">
                {analysis.changes.map((change, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-indigo-600">•</span>
                    <span className="text-gray-700">{change}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Top Navigation Bar */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <BookOpen className="w-8 h-8 text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-800">AI Writing Assistant</h1>
            </div>
            
            <div className="flex items-center gap-4">
              <button
                onClick={() => setShowExtensionModal(true)}
                className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold py-2 px-4 rounded-lg transition-all shadow-md"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm.843 4.157c3.45.128 6.428 2.337 7.594 5.485H15.36c-.59-1.513-1.806-2.713-3.368-3.318.284-.11.568-.142.851-.167zm-1.686 0c.284.025.567.057.851.167-1.562.605-2.778 1.805-3.368 3.318H3.563c1.166-3.148 4.144-5.357 7.594-5.485zM2.55 11.357h6.26c-.113.538-.172 1.095-.172 1.667 0 .572.059 1.129.172 1.667H2.55c-.298-.534-.473-1.142-.473-1.794s.175-1.26.473-1.794h6.26c.113.538.172 1.095.172 1.667 0 .572-.059 1.129-.172 1.667zm8.607 8.486c-3.45-.128-6.428-2.337-7.594-5.485h5.077c.59 1.513 1.806 2.713 3.368 3.318-.284.11-.568.142-.851.167zm1.686 0c-.284-.025-.567-.057-.851-.167 1.562-.605 2.778-1.805 3.368-3.318h5.077c-1.166 3.148-4.144 5.357-7.594 5.485zm8.607-6.152h-6.26c.113-.538.172-1.095.172-1.667 0-.572-.059-1.129-.172-1.667h6.26c.298.534.473 1.142.473 1.794s-.175 1.26-.473 1.794h-6.26c-.113-.538-.172-1.095-.172-1.667 0-.572.059-1.129.172-1.667z"/>
                </svg>
                <span className="hidden sm:inline">Chrome Extension</span>
              </button>
              
              <button
                onClick={() => setShowPlans(!showPlans)}
                className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold py-2 px-4 rounded-lg transition-all"
              >
                <Crown className={`w-5 h-5 ${currentPlan.name === 'Free' ? 'text-gray-400' : 'text-yellow-500'}`} />
                <span className="hidden sm:inline">{currentPlan.name}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tool Selection Bar */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 border-b border-purple-700 sticky top-[64px] z-30 shadow-lg">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center gap-2 py-3 overflow-x-auto scrollbar-hide">
            {tools.map((tool) => {
              const Icon = tool.icon;
              return (
                <button
                  key={tool.id}
                  onClick={() => {
                    setActiveTab(tool.id);
                    setAnalysis(null);
                    setError('');
                  }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-all ${
                    activeTab === tool.id
                      ? 'bg-white text-blue-700 shadow-lg'
                      : 'bg-white bg-opacity-20 text-white hover:bg-opacity-30'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-sm">{tool.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">

        {/* Extension Modal */}
        {showExtensionModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 relative">
              <button
                onClick={() => setShowExtensionModal(false)}
                className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 text-xl"
              >
                ×
              </button>
              
              <div className="text-center">
                <svg className="w-16 h-16 mx-auto mb-3 text-blue-600" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm.843 4.157c3.45.128 6.428 2.337 7.594 5.485H15.36c-.59-1.513-1.806-2.713-3.368-3.318.284-.11.568-.142.851-.167zm-1.686 0c.284.025.567.057.851.167-1.562.605-2.778 1.805-3.368 3.318H3.563c1.166-3.148 4.144-5.357 7.594-5.485zM2.55 11.357h6.26c-.113.538-.172 1.095-.172 1.667 0 .572.059 1.129.172 1.667H2.55c-.298-.534-.473-1.142-.473-1.794s.175-1.26.473-1.794h6.26c.113.538.172 1.095.172 1.667 0 .572-.059 1.129-.172 1.667zm8.607 8.486c-3.45-.128-6.428-2.337-7.594-5.485h5.077c.59 1.513 1.806 2.713 3.368 3.318-.284.11-.568.142-.851.167zm1.686 0c-.284-.025-.567-.057-.851-.167 1.562-.605 2.778-1.805 3.368-3.318h5.077c-1.166 3.148-4.144 5.357-7.594 5.485zm8.607-6.152h-6.26c.113-.538.172-1.095.172-1.667 0-.572-.059-1.129-.172-1.667h6.26c.298.534.473 1.142.473 1.794s-.175 1.26-.473 1.794h-6.26c-.113-.538-.172-1.095-.172-1.667 0-.572.059-1.129.172-1.667z"/>
                </svg>
                
                <h2 className="text-2xl font-bold text-gray-800 mb-2">Chrome Extension</h2>
                <p className="text-gray-600 mb-4 text-sm">Install our extension to use all writing tools on any website!</p>
                
                <div className="bg-blue-50 rounded-lg p-3 mb-4 text-left">
                  <h3 className="font-semibold text-gray-800 mb-2 text-sm">Features:</h3>
                  <ul className="space-y-1.5 text-xs text-gray-700">
                    <li className="flex items-start gap-2">
                      <CheckCircle className="w-3.5 h-3.5 text-green-500 flex-shrink-0 mt-0.5" />
                      <span>All 7 AI writing tools in one extension</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle className="w-3.5 h-3.5 text-green-500 flex-shrink-0 mt-0.5" />
                      <span>Works on Gmail, Docs, social media & more</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle className="w-3.5 h-3.5 text-green-500 flex-shrink-0 mt-0.5" />
                      <span>Real-time suggestions and corrections</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle className="w-3.5 h-3.5 text-green-500 flex-shrink-0 mt-0.5" />
                      <span>Syncs with your subscription plan</span>
                    </li>
                  </ul>
                </div>

                <button
                  onClick={handleInstallExtension}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold py-2.5 px-4 rounded-lg transition-all flex items-center justify-center gap-2 mb-2"
                >
                  <Download className="w-4 h-4" />
                  Install Extension
                </button>
                
                <p className="text-xs text-gray-500">Free to install • Uses your current plan tokens</p>
              </div>
            </div>
          </div>
        )}

        {/* Subscription Info Bar */}
        <div className="bg-white rounded-xl shadow-lg p-4 mb-6 border-2 border-blue-200">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div>
                <p className="text-sm text-gray-600">Token Usage</p>
                <p className="text-lg font-bold text-gray-800">{tokensUsed.toLocaleString()} / {currentPlan.maxTokens.toLocaleString()}</p>
              </div>
            </div>
            
            <div className="flex-1 max-w-md">
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div 
                  className={`h-3 rounded-full transition-all ${
                    tokenPercentage > 80 ? 'bg-red-500' : tokenPercentage > 50 ? 'bg-yellow-500' : 'bg-green-500'
                  }`}
                  style={{ width: `${Math.min(tokenPercentage, 100)}%` }}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">{remainingTokens.toLocaleString()} tokens remaining</p>
            </div>
          </div>
        </div>

        {/* Pricing Plans */}
        {showPlans && (
          <div className="bg-white rounded-xl shadow-2xl p-6 mb-6 border-2 border-purple-200">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-800">Choose Your Plan</h2>
              <button
                onClick={() => setShowPlans(false)}
                className="text-gray-400 hover:text-gray-600 text-xl"
              >
                ×
              </button>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {plans.map((plan, idx) => (
                <div 
                  key={idx}
                  className={`border-2 rounded-xl p-6 transition-all ${
                    plan.name.toLowerCase() === currentPlan.name.toLowerCase()
                      ? 'border-blue-500 bg-blue-50 shadow-lg'
                      : 'border-gray-300 hover:border-blue-400 hover:shadow-md'
                  }`}
                >
                  <div className="text-center mb-4">
                    <h3 className="text-xl font-bold text-gray-800 mb-2">{plan.name}</h3>
                    <div className="text-4xl font-bold text-blue-600 mb-1">
                      ${plan.price}
                      <span className="text-lg text-gray-500">/month</span>
                    </div>
                    <p className="text-sm text-gray-600">{(plan.tokens / 1000).toLocaleString()}K tokens</p>
                  </div>
                  
                  <ul className="space-y-3 mb-6">
                    {plan.features.map((feature, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                        <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    onClick={() => selectPlan(plan)}
                    disabled={plan.name.toLowerCase() === currentPlan.name.toLowerCase()}
                    className={`w-full py-2 px-4 rounded-lg font-semibold transition-all ${
                      plan.name.toLowerCase() === currentPlan.name.toLowerCase()
                        ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    {plan.name.toLowerCase() === currentPlan.name.toLowerCase() ? 'Current Plan' : 'Select Plan'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Input Section */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <label className="block text-lg font-semibold text-gray-700 mb-3">
            Enter your text:
          </label>
          
          {/* Input Options */}
          <div className="flex flex-wrap gap-3 mb-4">
            <button
              onClick={handlePasteText}
              className="flex items-center gap-2 px-4 py-2 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-lg transition-colors font-medium"
            >
              <Clipboard className="w-4 h-4" />
              Paste from Clipboard
            </button>
            
            <label className="flex items-center gap-2 px-4 py-2 bg-purple-100 hover:bg-purple-200 text-purple-700 rounded-lg transition-colors font-medium cursor-pointer">
              <Upload className="w-4 h-4" />
              Upload Document
              <input
                type="file"
                accept=".txt,.pdf,.docx"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
            
            {uploadedFileName && (
              <div className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 rounded-lg">
                <CheckCircle className="w-4 h-4" />
                <span className="text-sm">{uploadedFileName}</span>
              </div>
            )}
          </div>

          {/* Language Selection for Translation */}
          {activeTab === 'translate' && (
            <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Translate to:
              </label>
              <select
                value={targetLanguage}
                onChange={(e) => setTargetLanguage(e.target.value)}
                className="w-full p-3 border-2 border-gray-300 rounded-lg focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-none"
              >
                <option>Spanish</option>
                <option>French</option>
                <option>German</option>
                <option>Italian</option>
                <option>Portuguese</option>
                <option>Chinese</option>
                <option>Japanese</option>
                <option>Korean</option>
                <option>Hindi</option>
                <option>Arabic</option>
              </select>
            </div>
          )}

          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`Type, paste, or upload your text here for ${tools.find(t => t.id === activeTab)?.name.toLowerCase()}...`}
            className="w-full h-40 p-4 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none resize-none text-gray-700"
          />
          
          <div className="flex items-center justify-between mt-2 text-sm text-gray-600">
            <span>Characters: {inputText.length}</span>
            <span>Est. tokens: ~{Math.ceil(inputText.length / 4)}</span>
          </div>
          
          {error && (
            <div className="mt-3 p-3 bg-red-50 border border-red-300 rounded-lg flex items-center gap-2 text-red-700">
              <AlertCircle className="w-5 h-5" />
              <span>{error}</span>
            </div>
          )}

          <button
            onClick={analyzeText}
            disabled={loading || remainingTokens <= 0}
            className="mt-4 w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <CheckCircle className="w-5 h-5" />
                {remainingTokens <= 0 ? 'No Tokens Remaining - Upgrade Plan' : `Run ${tools.find(t => t.id === activeTab)?.name}`}
              </>
            )}
          </button>
        </div>

        {/* Results Section */}
        {renderResults()}
      </div>
    </div>
  );
}