import React, { useState, useEffect } from 'react';
import { 
  Sprout, 
  Droplets, 
  Thermometer, 
  CloudRain, 
  FlaskConical, 
  ChevronRight, 
  Info, 
  CheckCircle2, 
  AlertTriangle,
  BarChart3,
  Star,
  MapPin,
  RefreshCw
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Recommendation {
  name: string;
  score: number;
  reasons: string[];
  water_need: number;
}

interface IrrigationAdvice {
  advice: string;
  action: string;
  confidence: number;
}

interface FeedbackTrend {
  crop_name: string;
  avg_rating: number;
  count: number;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'crop' | 'irrigation' | 'analytics'>('crop');
  
  // Crop Form State
  const [soilType, setSoilType] = useState('Loamy');
  const [ph, setPh] = useState(6.5);
  const [temp, setTemp] = useState(25);
  const [rainfall, setRainfall] = useState(600);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(false);

  // Irrigation Form State
  const [selectedCrop, setSelectedCrop] = useState('');
  const [moisture, setMoisture] = useState(45);
  const [weather, setWeather] = useState('Sunny');
  const [advice, setAdvice] = useState<IrrigationAdvice | null>(null);

  // Analytics State
  const [trends, setTrends] = useState<FeedbackTrend[]>([]);

  const fetchRecommendations = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/recommend-crop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ soil_type: soilType, ph, temp, rainfall })
      });
      const data = await res.json();
      setRecommendations(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchIrrigationAdvice = async () => {
    if (!selectedCrop) return;
    try {
      const res = await fetch('/api/irrigation-advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ crop_name: selectedCrop, moisture_level: moisture, weather_forecast: weather })
      });
      const data = await res.json();
      setAdvice(data);
    } catch (err) {
      console.error(err);
    }
  };

  const submitFeedback = async (cropName: string, rating: number) => {
    try {
      await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ crop_name: cropName, soil_type: soilType, ph, rating })
      });
      fetchTrends();
    } catch (err) {
      console.error(err);
    }
  };

  const fetchTrends = async () => {
    try {
      const res = await fetch('/api/analytics/feedback');
      const data = await res.json();
      setTrends(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (activeTab === 'analytics') fetchTrends();
  }, [activeTab]);

  return (
    <div className="min-h-screen bg-[#FDFCFB] text-[#1A1A1A] font-sans">
      {/* Header */}
      <header className="border-b border-black/5 bg-white/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
              <Sprout className="text-white w-5 h-5" />
            </div>
            <span className="font-semibold text-lg tracking-tight">AgroExpert</span>
          </div>
          <nav className="flex gap-8">
            {[
              { id: 'crop', label: 'Crop Advisor', icon: Sprout },
              { id: 'irrigation', label: 'Irrigation', icon: Droplets },
              { id: 'analytics', label: 'Analytics', icon: BarChart3 },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={cn(
                  "flex items-center gap-2 text-sm font-medium transition-colors relative py-2",
                  activeTab === tab.id ? "text-emerald-600" : "text-gray-500 hover:text-gray-900"
                )}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
                {activeTab === tab.id && (
                  <motion.div 
                    layoutId="activeTab"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-600 rounded-full"
                  />
                )}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <AnimatePresence mode="wait">
          {activeTab === 'crop' && (
            <motion.div
              key="crop"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-12"
            >
              {/* Form Section */}
              <div className="lg:col-span-4 space-y-8">
                <div>
                  <h1 className="text-4xl font-light tracking-tight mb-4">
                    Intelligent <span className="font-semibold text-emerald-700">Crop Selection</span>
                  </h1>
                  <p className="text-gray-500 leading-relaxed">
                    Our expert system analyzes your soil and climate data to recommend the most suitable crops with confidence scoring.
                  </p>
                </div>

                <div className="bg-white p-8 rounded-3xl shadow-sm border border-black/5 space-y-6">
                  <div className="space-y-4">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400">Soil Type</label>
                    <div className="grid grid-cols-3 gap-2">
                      {['Clay', 'Sandy', 'Loamy'].map((type) => (
                        <button
                          key={type}
                          onClick={() => setSoilType(type)}
                          className={cn(
                            "px-4 py-2 rounded-xl text-sm font-medium border transition-all",
                            soilType === type 
                              ? "bg-emerald-50 border-emerald-200 text-emerald-700 shadow-sm" 
                              : "border-gray-100 text-gray-500 hover:border-gray-200"
                          )}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-semibold uppercase tracking-wider text-gray-400">Soil pH</label>
                      <span className="text-sm font-mono text-emerald-600">{ph.toFixed(1)}</span>
                    </div>
                    <input 
                      type="range" min="4" max="9" step="0.1" value={ph} 
                      onChange={(e) => setPh(parseFloat(e.target.value))}
                      className="w-full accent-emerald-600"
                    />
                  </div>

                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-semibold uppercase tracking-wider text-gray-400">Avg Temp (°C)</label>
                      <span className="text-sm font-mono text-emerald-600">{temp}°C</span>
                    </div>
                    <input 
                      type="range" min="0" max="50" value={temp} 
                      onChange={(e) => setTemp(parseInt(e.target.value))}
                      className="w-full accent-emerald-600"
                    />
                  </div>

                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-semibold uppercase tracking-wider text-gray-400">Annual Rainfall (mm)</label>
                      <span className="text-sm font-mono text-emerald-600">{rainfall}mm</span>
                    </div>
                    <input 
                      type="range" min="0" max="3000" step="50" value={rainfall} 
                      onChange={(e) => setRainfall(parseInt(e.target.value))}
                      className="w-full accent-emerald-600"
                    />
                  </div>

                  <button
                    onClick={fetchRecommendations}
                    disabled={loading}
                    className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-semibold hover:bg-emerald-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 disabled:opacity-50"
                  >
                    {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Sprout className="w-5 h-5" />}
                    Get Recommendations
                  </button>
                </div>
              </div>

              {/* Results Section */}
              <div className="lg:col-span-8">
                {recommendations.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {recommendations.map((crop, idx) => (
                      <motion.div
                        key={crop.name}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: idx * 0.1 }}
                        className="bg-white p-8 rounded-3xl border border-black/5 shadow-sm hover:shadow-md transition-shadow group"
                      >
                        <div className="flex justify-between items-start mb-6">
                          <div>
                            <h3 className="text-2xl font-semibold mb-1">{crop.name}</h3>
                            <div className="flex items-center gap-1 text-emerald-600">
                              <CheckCircle2 className="w-4 h-4" />
                              <span className="text-sm font-medium">Suitability Score: {crop.score}%</span>
                            </div>
                          </div>
                          <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                            <Sprout className="w-6 h-6" />
                          </div>
                        </div>

                        <div className="space-y-4 mb-8">
                          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Reasoning</p>
                          <ul className="space-y-2">
                            {crop.reasons.map((reason, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                                <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                                {reason}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="pt-6 border-t border-gray-50 flex items-center justify-between">
                          <div className="flex gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                onClick={() => submitFeedback(crop.name, star)}
                                className="text-gray-200 hover:text-amber-400 transition-colors"
                              >
                                <Star className="w-4 h-4 fill-current" />
                              </button>
                            ))}
                          </div>
                          <span className="text-[10px] uppercase font-bold tracking-widest text-gray-300">Rate Success</span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center p-12 border-2 border-dashed border-gray-100 rounded-[40px]">
                    <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-6">
                      <FlaskConical className="w-10 h-10 text-gray-300" />
                    </div>
                    <h3 className="text-xl font-medium text-gray-400">No recommendations yet</h3>
                    <p className="text-gray-400 max-w-xs mt-2">Enter your soil parameters and click the button to start the analysis.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'irrigation' && (
            <motion.div
              key="irrigation"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-3xl mx-auto"
            >
              <div className="text-center mb-12">
                <h1 className="text-4xl font-light tracking-tight mb-4">
                  Smart <span className="font-semibold text-blue-700">Irrigation Advisor</span>
                </h1>
                <p className="text-gray-500">
                  Precision water management based on crop type, soil moisture, and weather heuristics.
                </p>
              </div>

              <div className="bg-white p-10 rounded-[40px] shadow-sm border border-black/5 space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <label className="text-xs font-semibold uppercase tracking-wider text-gray-400">Select Crop</label>
                    <select 
                      value={selectedCrop} 
                      onChange={(e) => setSelectedCrop(e.target.value)}
                      className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Choose a crop...</option>
                      {['Rice', 'Wheat', 'Maize', 'Cotton', 'Sugarcane', 'Tomato', 'Potato'].map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-4">
                    <label className="text-xs font-semibold uppercase tracking-wider text-gray-400">Weather Forecast</label>
                    <div className="flex gap-2">
                      {['Sunny', 'Rainy', 'Cloudy'].map(w => (
                        <button
                          key={w}
                          onClick={() => setWeather(w)}
                          className={cn(
                            "flex-1 py-3 rounded-2xl text-sm font-medium border transition-all",
                            weather === w 
                              ? "bg-blue-50 border-blue-200 text-blue-700 shadow-sm" 
                              : "border-gray-100 text-gray-500 hover:border-gray-200"
                          )}
                        >
                          {w}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-semibold uppercase tracking-wider text-gray-400">Soil Moisture Level</label>
                    <span className="text-lg font-mono text-blue-600">{moisture}%</span>
                  </div>
                  <div className="relative h-4 bg-gray-100 rounded-full overflow-hidden">
                    <motion.div 
                      className="absolute inset-y-0 left-0 bg-blue-500"
                      animate={{ width: `${moisture}%` }}
                    />
                  </div>
                  <input 
                    type="range" min="0" max="100" value={moisture} 
                    onChange={(e) => setMoisture(parseInt(e.target.value))}
                    className="w-full accent-blue-600"
                  />
                </div>

                <button
                  onClick={fetchIrrigationAdvice}
                  disabled={!selectedCrop}
                  className="w-full bg-blue-600 text-white py-5 rounded-3xl font-semibold hover:bg-blue-700 transition-all flex items-center justify-center gap-2 shadow-xl shadow-blue-600/20 disabled:opacity-50"
                >
                  <Droplets className="w-5 h-5" />
                  Analyze Water Needs
                </button>

                {advice && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className={cn(
                      "p-8 rounded-3xl border flex gap-6 items-start",
                      advice.action === 'Irrigate' ? "bg-red-50 border-red-100" : 
                      advice.action === 'Delay' ? "bg-amber-50 border-amber-100" :
                      "bg-emerald-50 border-emerald-100"
                    )}
                  >
                    <div className={cn(
                      "w-14 h-14 rounded-2xl flex items-center justify-center shrink-0",
                      advice.action === 'Irrigate' ? "bg-red-100 text-red-600" : 
                      advice.action === 'Delay' ? "bg-amber-100 text-amber-600" :
                      "bg-emerald-100 text-emerald-600"
                    )}>
                      {advice.action === 'Irrigate' ? <AlertTriangle className="w-7 h-7" /> : <Droplets className="w-7 h-7" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="font-bold text-lg">{advice.action} Recommended</h4>
                        <span className="text-[10px] font-black uppercase tracking-widest bg-white/50 px-2 py-0.5 rounded-full">
                          Confidence: {advice.confidence}%
                        </span>
                      </div>
                      <p className="text-gray-700 leading-relaxed">{advice.advice}</p>
                    </div>
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'analytics' && (
            <motion.div
              key="analytics"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-12"
            >
              <div className="text-center">
                <h1 className="text-4xl font-light tracking-tight mb-4">
                  Adaptive <span className="font-semibold text-amber-700">Learning Insights</span>
                </h1>
                <p className="text-gray-500">
                  Visualizing system performance and recommendation accuracy based on real-world user feedback.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 bg-white p-10 rounded-[40px] border border-black/5 shadow-sm h-[500px]">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-8">Crop Success Trends (Avg Rating)</h3>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={trends}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                      <XAxis dataKey="crop_name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#999' }} />
                      <YAxis domain={[0, 5]} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#999' }} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}
                        cursor={{ fill: '#f8f8f8' }}
                      />
                      <Bar dataKey="avg_rating" radius={[8, 8, 0, 0]}>
                        {trends.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.avg_rating > 4 ? '#059669' : entry.avg_rating > 3 ? '#10b981' : '#f59e0b'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-6">
                  <div className="bg-emerald-600 p-8 rounded-[40px] text-white shadow-xl shadow-emerald-600/20">
                    <h4 className="text-emerald-100 text-xs font-bold uppercase tracking-widest mb-2">Total Feedback</h4>
                    <div className="text-5xl font-light">{trends.reduce((acc, curr) => acc + curr.count, 0)}</div>
                    <p className="mt-4 text-emerald-100 text-sm">Data points used for system adaptation and reasoning refinement.</p>
                  </div>

                  <div className="bg-white p-8 rounded-[40px] border border-black/5 shadow-sm">
                    <h4 className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-6">Top Rated Crops</h4>
                    <div className="space-y-4">
                      {trends.sort((a, b) => b.avg_rating - a.avg_rating).slice(0, 3).map((t, i) => (
                        <div key={t.crop_name} className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center text-xs font-bold text-gray-400">
                              0{i + 1}
                            </div>
                            <span className="font-medium">{t.crop_name}</span>
                          </div>
                          <div className="flex items-center gap-1 text-amber-500">
                            <Star className="w-3 h-3 fill-current" />
                            <span className="text-sm font-bold">{t.avg_rating.toFixed(1)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="mt-24 border-t border-black/5 py-12">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2 opacity-50">
            <Sprout className="w-5 h-5" />
            <span className="font-semibold text-sm">AgroExpert v2.0</span>
          </div>
          <div className="flex gap-8 text-xs font-medium text-gray-400 uppercase tracking-widest">
            <span>Knowledge Base: 5.2k Rules</span>
            <span>Inference Engine: Hybrid</span>
            <span>Learning: Active</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
