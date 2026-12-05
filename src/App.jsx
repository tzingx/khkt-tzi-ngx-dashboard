import React, { useState, useRef } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { Activity, Thermometer, Droplets, Battery, MapPin, Zap, BrainCircuit, Usb, Navigation2, AlertTriangle, ShieldCheck, Cpu } from 'lucide-react';

export default function App() {
  const [port, setPort] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [dataPoints, setDataPoints] = useState([]);
  const [currentData, setCurrentData] = useState({ temp: 26.5, hum: 65, vibration: 0.1, v_cap: 1.2 });
  
  // Nâng cấp: Khai báo 2 biến độc lập cho Điểm đi và Điểm đến
  const [startPoint, setStartPoint] = useState('Ngã tư Liễu Giai');
  const [destination, setDestination] = useState('Hồ Tây');
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiReport, setAiReport] = useState(null);
  
  const simulationInterval = useRef(null);

  // Thuật toán Đánh giá Giao thông
  const getTrafficStatus = (vib) => {
    if (vib > 1.8) return { level: 'NGUY HIỂM', color: 'text-red-500', bgGlow: 'shadow-[0_0_30px_rgba(239,68,68,0.3)]', border: 'border-red-500/50', icon: <AlertTriangle className="text-red-500" /> };
    if (vib > 0.8) return { level: 'ÙN Ứ', color: 'text-amber-400', bgGlow: 'shadow-[0_0_30px_rgba(251,191,36,0.3)]', border: 'border-amber-500/50', icon: <Activity className="text-amber-400" /> };
    return { level: 'THÔNG THOÁNG', color: 'text-emerald-400', bgGlow: 'shadow-[0_0_30px_rgba(52,211,153,0.3)]', border: 'border-emerald-500/50', icon: <ShieldCheck className="text-emerald-400" /> };
  };

  const status = getTrafficStatus(currentData.vibration);

  const connectUSB = async () => {
    try {
      const serialPort = await navigator.serial.requestPort();
      await serialPort.open({ baudRate: 115200 });
      setPort(serialPort);
      setIsConnected(true);
      readSerial(serialPort);
    } catch (error) {
      alert("Chưa kết nối được USB. Vui lòng cắm mạch ESP32 và thử lại.");
    }
  };

  const readSerial = async (serialPort) => {
    const textDecoder = new TextDecoderStream();
    serialPort.readable.pipeTo(textDecoder.writable);
    const reader = textDecoder.readable.getReader();
    let buffer = '';
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split('\n');
        buffer = lines.pop(); 
        for (const line of lines) {
          if (line.trim().startsWith('{') && line.trim().endsWith('}')) {
            try { updateData(JSON.parse(line.trim())); } catch (e) {}
          }
        }
      }
    } finally {
      reader.releaseLock();
      setIsConnected(false);
    }
  };

  const toggleSimulation = () => {
    if (isSimulating) {
      clearInterval(simulationInterval.current);
      setIsSimulating(false);
    } else {
      setIsSimulating(true);
      let vcap = currentData.v_cap;
      simulationInterval.current = setInterval(() => {
        const isSpike = Math.random() > 0.85;
        const baseVib = isSpike ? 1.5 + Math.random() : Math.random() * 0.6;
        vcap = Math.min(3.6, vcap + (baseVib * 0.08));
        updateData({
          temp: 26 + (Math.random() * 2 - 1),
          hum: 65 + (Math.random() * 10 - 5),
          vibration: baseVib,
          v_cap: vcap
        });
      }, 1000);
    }
  };

  const updateData = (newData) => {
    setCurrentData(newData);
    setDataPoints(prev => {
      const newPoints = [...prev, { time: new Date().toLocaleTimeString('vi-VN', {hour12: false}), ...newData }];
      return newPoints.length > 15 ? newPoints.slice(newPoints.length - 15) : newPoints;
    });
  };

  // AI Lập trình phân tích lộ trình động theo 2 đầu biến StartPoint và Destination
  const generateAIReport = () => {
    setIsAnalyzing(true);
    setAiReport(null);
    setTimeout(() => {
      const isRaining = currentData.hum > 75;
      const isHot = currentData.temp > 35;
      const riskLevel = currentData.vibration > 1.8 ? "RỦI RO TẮC NGHẼN CAO" : "AN TOÀN";
      
      setAiReport({
        route: status.level === 'NGUY HIỂM' 
          ? `Tuyến đường đi từ [${startPoint}] đến [${destination}] đang có dấu hiệu quá tải phương tiện. Cảm biến nhận diện rung chấn cao. Hệ thống khuyến nghị chọn hướng đi vòng để tránh điểm nghẽn.`
          : `Tuyến đường đi từ [${startPoint}] đến [${destination}] đang hoạt động ổn định. Giao thông thông suốt, tiếp tục di chuyển theo lộ trình vạch ra trên bản đồ.`,
        structure: `Nút giao tại ${startPoint} ghi nhận rung chấn ${currentData.vibration.toFixed(2)}G. ${riskLevel}. Áp suất thu hoạch từ Piezo đạt ${currentData.v_cap.toFixed(2)}V (Mạch điện duy trì năng lượng tự chủ ${(currentData.v_cap/3.6*100).toFixed(0)}%).`,
        env: `Nhiệt độ mặt đường: ${currentData.temp.toFixed(1)}°C. Độ ẩm: ${currentData.hum.toFixed(0)}%. ${isRaining ? "Cảnh báo đường trơn trượt, tầm nhìn hạn chế!" : (isHot ? "Mặt đường hấp thụ nhiệt lớn, dễ lốp mòn." : "Điều kiện môi trường lý tưởng.")}`
      });
      setIsAnalyzing(false);
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-[#030712] text-slate-200 p-4 md:p-6 relative">
      <div className="fixed top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/20 blur-[120px] rounded-full pointer-events-none"></div>
      <div className="fixed bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-cyan-600/10 blur-[120px] rounded-full pointer-events-none"></div>

      <header className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 border-b border-white/5 pb-6 animate-fade-in">
        <div className="group cursor-default">
          <h1 className="text-3xl md:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-400 flex items-center gap-3">
            <Cpu className="text-cyan-400 animate-pulse" size={36} />
            IOT COMMAND CENTER
          </h1>
          <p className="text-slate-400 mt-2 text-sm tracking-widest uppercase">Mạng lưới AI Cảm biến Giao Thông (IoT)</p>
        </div>
        
        <div className="flex gap-3 backdrop-blur-md bg-white/5 p-2 rounded-2xl border border-white/10">
          <button onClick={connectUSB} disabled={isConnected || isSimulating} className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 px-6 py-2.5 rounded-xl font-semibold transition-all duration-300 shadow-[0_0_15px_rgba(59,130,246,0.3)]">
            <Usb size={18}/> {isConnected ? 'ĐÃ KẾT NỐI ESP32' : 'KẾT NỐI ESP32'}
          </button>
          <button onClick={toggleSimulation} disabled={isConnected} className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-semibold transition-all duration-300 shadow-lg ${isSimulating ? 'bg-red-500/20 text-red-400 border border-red-500/50 hover:bg-red-500/30' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50 hover:bg-emerald-500/30'}`}>
            <Zap size={18}/> {isSimulating ? 'DỪNG MÔ PHỎNG' : 'CHẠY MÔ PHỎNG'}
          </button>
        </div>
      </header>

      <div className="relative z-10 grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        <div className="xl:col-span-8 flex flex-col gap-6 animate-fade-in" style={{animationDelay: '0.1s'}}>
          <div className={`relative w-full h-[450px] rounded-3xl overflow-hidden border ${status.border} transition-all duration-700 ${status.bgGlow} bg-[#0a0a0a]`}>
            
            {/* THAY ĐỔI LỚN: Khung chọn Lộ trình Kép (Glassmorphism) */}
            <div className="absolute top-4 left-4 z-20 w-[90%] md:w-[400px]">
              <div className="bg-black/70 backdrop-blur-xl border border-white/10 rounded-2xl p-4 shadow-2xl flex flex-col gap-3">
                {/* Dòng 1: Điểm Bắt Đầu */}
                <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                  <Navigation2 className="text-emerald-400" size={20} />
                  <div className="flex-1">
                    <div className="text-[10px] text-slate-400 uppercase tracking-wider mb-1 font-bold">Điểm Xuất Phát</div>
                    <input 
                      type="text" 
                      value={startPoint} 
                      onChange={(e) => setStartPoint(e.target.value)} 
                      className="w-full bg-transparent text-white outline-none font-medium placeholder:text-slate-600" 
                      placeholder="Nhập vị trí bắt đầu..."
                    />
                  </div>
                </div>
                {/* Dòng 2: Điểm Đến */}
                <div className="flex items-center gap-3 pt-1">
                  <MapPin className="text-cyan-400" size={20} />
                  <div className="flex-1">
                    <div className="text-[10px] text-slate-400 uppercase tracking-wider mb-1 font-bold">Điểm Đến</div>
                    <input 
                      type="text" 
                      value={destination} 
                      onChange={(e) => setDestination(e.target.value)} 
                      className="w-full bg-transparent text-white outline-none font-medium placeholder:text-slate-600" 
                      placeholder="Nhập vị trí cần đến..."
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute bottom-4 left-4 right-4 z-20 flex gap-4">
              <div className="bg-black/80 backdrop-blur-md border border-white/10 rounded-2xl p-4 flex items-center gap-4 shadow-2xl overflow-hidden max-w-fit">
                <div className={`p-3 rounded-full bg-white/5 border ${status.border}`}>
                  {status.icon}
                </div>
                <div>
                  <div className="text-slate-400 text-xs tracking-wider mb-1 uppercase">MẬT ĐỘ TẠI ĐIỂM XUẤT PHÁT</div>
                  <div className={`text-2xl font-bold tracking-wider ${status.color}`}>{status.level}</div>
                </div>
              </div>
            </div>

            {/* Cập nhật thuật toán nối Link Google Maps (Dynamic Iframe) */}
            <iframe
              width="100%" height="100%" frameBorder="0"
              className="absolute inset-0 z-10"
              style={{ filter: 'invert(95%) hue-rotate(200deg) contrast(105%) brightness(95%)' }}
              src={`https://maps.google.com/maps?saddr=${encodeURIComponent(startPoint + ', Việt Nam')}&daddr=${encodeURIComponent(destination + ', Việt Nam')}&output=embed`}
              allowFullScreen
            ></iframe>
          </div>

          <div className="bg-white/[0.02] backdrop-blur-xl border border-white/10 rounded-3xl p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-300 mb-6 flex items-center gap-2">
              <Activity className="text-cyan-400"/> Phân tích Rung chấn & Năng lượng (Live)
            </h3>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dataPoints}>
                  <defs>
                    <linearGradient id="colorVib" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorVcap" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                  <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickMargin={10} />
                  <YAxis yAxisId="left" stroke="#ef4444" fontSize={11} />
                  <YAxis yAxisId="right" orientation="right" stroke="#10b981" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px', color: '#fff' }} />
                  <Legend iconType="circle" />
                  <Area yAxisId="left" type="monotone" dataKey="vibration" name="Độ rung (G)" stroke="#ef4444" strokeWidth={3} fillOpacity={1} fill="url(#colorVib)" isAnimationActive={false}/>
                  <Area yAxisId="right" type="monotone" dataKey="v_cap" name="Pin Thu hoạch (V)" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorVcap)" isAnimationActive={false}/>
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="xl:col-span-4 flex flex-col gap-6 animate-fade-in" style={{animationDelay: '0.2s'}}>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/[0.03] backdrop-blur-xl border border-white/10 hover:border-red-500/30 rounded-2xl p-5 transition-all duration-300">
              <Activity className="text-red-400 mb-2" size={28}/>
              <div className="text-slate-400 text-xs tracking-wider mb-1">ĐỘ RUNG</div>
              <div className="text-3xl font-bold text-white">{currentData.vibration.toFixed(2)}<span className="text-lg text-slate-500 ml-1">G</span></div>
            </div>
            
            <div className="bg-white/[0.03] backdrop-blur-xl border border-white/10 hover:border-emerald-500/30 rounded-2xl p-5 transition-all duration-300">
              <Battery className="text-emerald-400 mb-2" size={28}/>
              <div className="text-slate-400 text-xs tracking-wider mb-1">NĂNG LƯỢNG PIEZO</div>
              <div className="text-3xl font-bold text-white">{currentData.v_cap.toFixed(2)}<span className="text-lg text-slate-500 ml-1">V</span></div>
            </div>

            <div className="bg-white/[0.03] backdrop-blur-xl border border-white/10 hover:border-orange-500/30 rounded-2xl p-5 transition-all duration-300">
              <Thermometer className="text-orange-400 mb-2" size={28}/>
              <div className="text-slate-400 text-xs tracking-wider mb-1">NHIỆT ĐỘ</div>
              <div className="text-3xl font-bold text-white">{currentData.temp.toFixed(1)}<span className="text-lg text-slate-500 ml-1">°C</span></div>
            </div>

            <div className="bg-white/[0.03] backdrop-blur-xl border border-white/10 hover:border-blue-400/30 rounded-2xl p-5 transition-all duration-300">
              <Droplets className="text-blue-400 mb-2" size={28}/>
              <div className="text-slate-400 text-xs tracking-wider mb-1">ĐỘ ẨM KHÔNG KHÍ</div>
              <div className="text-3xl font-bold text-white">{currentData.hum.toFixed(0)}<span className="text-lg text-slate-500 ml-1">%</span></div>
            </div>
          </div>

          <div className="bg-gradient-to-b from-indigo-900/20 to-purple-900/10 backdrop-blur-xl border border-indigo-500/20 rounded-3xl p-6 flex-1 flex flex-col shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 blur-[50px] rounded-full"></div>
            
            <h3 className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400 mb-6 flex items-center gap-2">
              <BrainCircuit className="text-indigo-400"/> AI Phân Tích Dữ Liệu
            </h3>

            <button 
              onClick={generateAIReport} 
              disabled={isAnalyzing}
              className="w-full bg-white/5 hover:bg-white/10 border border-indigo-500/30 text-indigo-300 hover:text-white py-4 rounded-xl font-bold transition-all duration-300 flex justify-center items-center gap-3 mb-6 relative overflow-hidden group"
            >
              <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-indigo-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <BrainCircuit size={20} className="relative z-10 group-hover:animate-pulse" /> 
              <span className="relative z-10">{isAnalyzing ? 'ĐANG TỔNG HỢP...' : 'XUẤT BÁO CÁO TOÀN DIỆN'}</span>
            </button>

            <div className="flex-1 flex flex-col gap-4">
              {aiReport ? (
                <div className="space-y-4 animate-fade-in">
                  <div className="bg-black/40 border border-white/5 p-4 rounded-xl">
                    <div className="flex items-center gap-2 text-emerald-400 font-semibold mb-2 text-sm">
                      <Navigation2 size={16} /> BÁO CÁO LỘ TRÌNH
                    </div>
                    <p className="text-slate-300 text-sm leading-relaxed">{aiReport.route}</p>
                  </div>
                  
                  <div className="bg-black/40 border border-white/5 p-4 rounded-xl">
                    <div className="flex items-center gap-2 text-amber-400 font-semibold mb-2 text-sm">
                      <Activity size={16} /> KẾT CẤU & NĂNG LƯỢNG
                    </div>
                    <p className="text-slate-300 text-sm leading-relaxed">{aiReport.structure}</p>
                  </div>

                  <div className="bg-black/40 border border-white/5 p-4 rounded-xl">
                    <div className="flex items-center gap-2 text-cyan-400 font-semibold mb-2 text-sm">
                      <Thermometer size={16} /> ĐIỀU KIỆN MÔI TRƯỜNG
                    </div>
                    <p className="text-slate-300 text-sm leading-relaxed">{aiReport.env}</p>
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-500 opacity-50">
                  <BrainCircuit size={48} className="mb-4 opacity-20" />
                  <p className="text-sm text-center">AI Standby.<br/>Nhấn nút để AI quét lộ trình {startPoint} ➔ {destination}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
