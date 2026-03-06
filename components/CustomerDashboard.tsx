import React, { useState, useRef, useEffect } from 'react';
import { UserProfile, CustomerRequest, UserProduct, UserDocument } from '../types';
import { X, User, Phone, CreditCard, LogOut, FileText, Clock, Briefcase, Edit, CheckCircle2, AlertTriangle, MapPin, Building2, Wallet, Plus, Trash2, FolderOpen, Upload, Paperclip, QrCode, Loader2, ArrowRight, Bell, PenTool, UserPlus } from 'lucide-react';
import { Button } from './Shared';
import { useAuth } from '../contexts/AuthContext';
import Logo from './Logo';
import ContractModal from './ContractModal';

interface CustomerDashboardProps {
  user: UserProfile;
  onClose: () => void;
  onLogout: () => void;
}

// Constants for dropdowns (Shared with Waive Form concept)
const REGION_CITIES: Record<string, string[]> = {
  "الرياض": ["الرياض","الدرعية","الخرج","الدوادمي","المجمعة","القويعية","وادي الدواسر","الزلفي","شقراء","حوطة بني تميم","الأفلاج","السليل","ضرما","المزاحمية"],
  "مكة المكرمة": ["مكة المكرمة","جدة","الطائف","رابغ","خليص","الليث","القنفذة","العرضيات","الكامل"],
  "المدينة": ["المدينة المنورة","ينبع","العلا","بدر","الحناكية","خيبر"],
  "القصيم": ["بريدة","عنيزة","الرس","البكيرية","البدائع","المذنب","عيون الجواء","رياض الخبراء"],
  "الشرقية": ["الدمام","الخبر","الظهران","القطيف","الأحساء","الجبيل","الخفجي","حفر الباطن","بقيق","رأس تنورة"],
  "عسير": ["أبها","خميس مشيط","بيشة","محايل عسير","النماص","رجال ألمع"],
  "تبوك": ["تبوك","الوجه","ضباء","تيماء","أملج","حقل"],
  "حائل": ["حائل","بقعاء","الغزالة","الشنان"],
  "الحدود الشمالية": ["عرعر","رفحاء","طريف","العويقلية"],
  "جازان": ["جيزان","صبيا","أبو عريش","صامطة","بيش","الدرب"],
  "نجران": ["نجران","شرورة","حبونا","بدر الجنوب"],
  "الباحة": ["الباحة","بلجرشي","المندق","المخواة"],
  "الجوف": ["سكاكا","القريات","دومة الجندل","طبرجل"]
};

const BANKS = [
  "البنك الأهلي السعودي (SNB)", "مصرف الراجحي", "بنك الرياض", 
  "البنك السعودي البريطاني (ساب)", "البنك السعودي الفرنسي", "بنك البلاد", 
  "بنك الجزيرة", "بنك الإنماء", "بنك الخليج الدولي - السعودية", "جهة تمويلية أخرى"
];

const DOCUMENT_TYPES = [
  "تقرير طبي",
  "قرار انهاء الخدمة",
  "مشهد تقييم إعاقة",
  "مشهد ضمان اجتماعي",
  "قرار الهيئة الطبية",
  "قرار طبي",
  "مستندات اخرى"
];

// Mock Data for demo - Empty requests as requested
const MOCK_REQUESTS: CustomerRequest[] = [];

const CustomerDashboard: React.FC<CustomerDashboardProps> = ({ user, onClose, onLogout }) => {
  const { token } = useAuth();
  const [activeTab, setActiveTab] = useState<'profile' | 'requests' | 'contracts' | 'notifications'>('profile');
  const [userData, setUserData] = useState<UserProfile>(user);
  const [requests, setRequests] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showCompleteProfile, setShowCompleteProfile] = useState(false);
  const [profileError, setProfileError] = useState('');
  
  const generateFileNumber = () => {
    const now = new Date();
    const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
    const randomPart = Math.floor(1000 + Math.random() * 9000);
    return `RF-${datePart}-${randomPart}`;
  };
  
  // Document Upload State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedDocType, setSelectedDocType] = useState('');
  const [showRequestTypeSelector, setShowRequestTypeSelector] = useState(false);

  useEffect(() => {
    fetchData();
    fetchNotifications();

    const handleRefresh = () => {
      fetchData();
      fetchNotifications();
    };
    window.addEventListener('request-submitted', handleRefresh);
    return () => window.removeEventListener('request-submitted', handleRefresh);
  }, []);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      // Fetch user requests
      const reqsRes = await fetch('/api/my-submissions', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (reqsRes.ok) {
        const data = await reqsRes.json();
        setRequests(data);
      }

      // In a real app, we'd fetch the full profile here too
      // For now we use the user passed from context and local storage for extra fields
      const savedProfile = localStorage.getItem(`profile_${user.id}`);
      if (savedProfile) {
        const parsed = JSON.parse(savedProfile);
        // Clean up old placeholders if any
        if (parsed.nationalId === '---') parsed.nationalId = '';
        if (parsed.mobile === '---') parsed.mobile = '';
        setUserData(parsed);
        
        // Check if profile is incomplete
        if (!parsed.fullName || parsed.fullName === '') {
          setShowCompleteProfile(true);
        }
      } else {
        // If no saved profile, check the user object from context
        if (!user.fullName || user.fullName === '') {
          setShowCompleteProfile(true);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const markAsRead = async (id: string) => {
    try {
      const res = await fetch(`/api/notifications/${id}/read`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setNotifications(notifications.map(n => n.id === id ? { ...n, is_read: 1 } : n));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const markAllAsRead = async () => {
    try {
      const res = await fetch('/api/notifications/read-all', {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setNotifications(notifications.map(n => ({ ...n, is_read: 1 })));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const handleSaveProfile = () => {
    setProfileError('');
    
    // Validate required fields
    if (!userData.firstName || !userData.lastName || !userData.region || !userData.city || !userData.jobStatus || !userData.bank) {
      setProfileError('يرجى إكمال جميع الحقول المطلوبة المميزة بعلامة (*)');
      return;
    }

    const fullName = `${userData.firstName || ''} ${userData.fatherName || ''} ${userData.lastName || ''}`.trim();
    let fileNumber = userData.fileNumber;
    if (!fileNumber || fileNumber === 'RF-####-####') {
      fileNumber = generateFileNumber();
    }
    const updatedData = { ...userData, fullName, fileNumber };
    localStorage.setItem(`profile_${user.id}`, JSON.stringify(updatedData));
    setUserData(updatedData);
    setIsEditing(false);
    setShowCompleteProfile(false);
  };

  // Product Management Handlers
  const addProduct = () => {
    setUserData({
      ...userData,
      products: [...(userData.products || []), { id: Date.now(), type: '', amount: '', accountNumber: '' }]
    });
  };

  const removeProduct = (id: number) => {
    setUserData({
      ...userData,
      products: userData.products?.filter(p => p.id !== id)
    });
  };

  const updateProduct = (id: number, field: 'type' | 'amount' | 'accountNumber', value: string) => {
    setUserData({
      ...userData,
      products: userData.products?.map(p => p.id === id ? { ...p, [field]: value } : p)
    });
  };

  // Document Management Handlers
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && selectedDocType) {
      const file = e.target.files[0];
      const newDoc: UserDocument = {
        id: Date.now(),
        type: selectedDocType,
        fileName: file.name,
        date: new Date().toLocaleDateString('ar-SA')
      };
      
      setUserData({
        ...userData,
        documents: [...(userData.documents || []), newDoc]
      });
      
      // Reset inputs
      if (fileInputRef.current) fileInputRef.current.value = '';
      setSelectedDocType('');
    }
  };

  const removeDocument = (id: number) => {
    setUserData({
      ...userData,
      documents: userData.documents?.filter(d => d.id !== id)
    });
  };

  const handleOpenRequestForm = (type: string) => {
    setShowRequestTypeSelector(false);
    if (type === 'waive_request') {
      // Dispatch event to open WaiveRequestForm with pre-filled data
      window.dispatchEvent(new CustomEvent('open-waive-form', { 
        detail: userData 
      }));
      onClose(); // Close dashboard to simulate redirect
    } else if (type === 'scheduling_request') {
      // Dispatch event to open WaiveRequestForm with pre-filled data and serviceType
      window.dispatchEvent(new CustomEvent('open-waive-form', { 
        detail: { ...userData, serviceType: 'جدولة المديونيات' }
      }));
      onClose();
    } else if (type === 'consultation_request') {
      // Scroll to calculator or open a specific consultation form
      window.location.hash = '#/calculator';
      onClose();
    }
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      pending: 'bg-amber-100 text-amber-700 border-amber-200',
      processing: 'bg-blue-100 text-blue-700 border-blue-200',
      executing: 'bg-purple-100 text-purple-700 border-purple-200',
      contract_signature: 'bg-gold/20 text-brand border-gold/30',
      completed: 'bg-green-100 text-green-700 border-green-200',
      rejected: 'bg-red-100 text-red-700 border-red-200',
    };
    const labels = {
      pending: 'جديد',
      processing: 'تحت الإجراء',
      executing: 'قيد التنفيذ',
      contract_signature: 'بانتظار التوقيع',
      completed: 'مكتمل',
      rejected: 'مرفوض',
    };
    return (
      <span className={`text-[10px] px-2 py-0.5 rounded-full border ${styles[status as keyof typeof styles] || styles.pending}`}>
        {labels[status as keyof typeof labels] || status}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-[90] flex justify-end transition-opacity duration-300">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />

      {/* Drawer */}
      <div className="relative w-full max-w-[450px] h-full bg-[#F9F8FC] dark:bg-[#06010a] shadow-2xl flex flex-col animate-in slide-in-from-left duration-300 border-r border-gold/20">
        
        {/* Complete Profile Popup */}
        {showCompleteProfile && (
          <div className="absolute inset-0 z-[100] bg-brand/90 backdrop-blur-md flex items-center justify-center p-4 text-right overflow-y-auto">
            <div className="bg-white dark:bg-[#12031a] w-full max-w-[340px] rounded-[24px] p-5 shadow-2xl border border-gold/30 animate-in zoom-in-95 duration-300 my-auto">
              <div className="text-center mb-5">
                <div className="w-14 h-14 bg-gold/10 rounded-full flex items-center justify-center mx-auto mb-3 border border-gold/20">
                  <UserPlus className="text-gold" size={28} />
                </div>
                <h3 className="text-lg font-bold text-brand dark:text-white">إكمال ملفك الشخصي</h3>
                <p className="text-[10px] text-muted mt-1 leading-relaxed">يرجى تزويدنا ببعض المعلومات الإضافية لنتمكن من خدمتك بشكل أفضل</p>
              </div>

              <div className="space-y-3">
                {profileError && (
                  <div className="p-2.5 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800 rounded-xl text-red-600 dark:text-red-400 text-[10px] flex items-center gap-2 animate-in fade-in slide-in-from-top-1">
                    <AlertTriangle size={12} />
                    {profileError}
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-brand dark:text-gold/80 px-1">الاسم الأول <span className="text-red-500">*</span></label>
                    <input 
                      type="text" 
                      placeholder="الأول"
                      value={userData.firstName || ''}
                      onChange={(e) => { setUserData({...userData, firstName: e.target.value}); setProfileError(''); }}
                      className="w-full p-2 bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-xl text-[11px] focus:border-gold outline-none dark:text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-brand dark:text-gold/80 px-1">اسم الأب</label>
                    <input 
                      type="text" 
                      placeholder="الأب"
                      value={userData.fatherName || ''}
                      onChange={(e) => setUserData({...userData, fatherName: e.target.value})}
                      className="w-full p-2 bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-xl text-[11px] focus:border-gold outline-none dark:text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-brand dark:text-gold/80 px-1">العائلة <span className="text-red-500">*</span></label>
                    <input 
                      type="text" 
                      placeholder="العائلة"
                      value={userData.lastName || ''}
                      onChange={(e) => { setUserData({...userData, lastName: e.target.value}); setProfileError(''); }}
                      className="w-full p-2 bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-xl text-[11px] focus:border-gold outline-none dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-brand dark:text-gold/80 px-1">العمر</label>
                    <input 
                      type="text" 
                      placeholder="بالسنوات"
                      value={userData.age || ''}
                      onChange={(e) => setUserData({...userData, age: e.target.value.replace(/\D/g, '')})}
                      className="w-full p-2 bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-xl text-[11px] focus:border-gold outline-none dark:text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-brand dark:text-gold/80 px-1">رقم الهوية</label>
                    <input 
                      type="text" 
                      placeholder="10 أرقام"
                      maxLength={10}
                      value={userData.nationalId || ''}
                      readOnly
                      className="w-full p-2 bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-xl text-[11px] focus:border-gold outline-none dark:text-white opacity-70"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-brand dark:text-gold/80 px-1">رقم الجوال</label>
                    <input 
                      type="text" 
                      placeholder="05xxxxxxxx"
                      maxLength={10}
                      value={userData.mobile || ''}
                      readOnly
                      className="w-full p-2 bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-xl text-[11px] focus:border-gold outline-none dark:text-white opacity-70"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-brand dark:text-gold/80 px-1">الحالة الوظيفية <span className="text-red-500">*</span></label>
                    <select 
                      value={userData.jobStatus || ''} 
                      onChange={(e) => { setUserData({...userData, jobStatus: e.target.value}); setProfileError(''); }}
                      className="w-full p-2 bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-xl text-[11px] focus:border-gold outline-none dark:text-white"
                    >
                      <option value="">اختر الحالة</option>
                      <option value="موظف حكومي">موظف حكومي</option>
                      <option value="موظف قطاع خاص">موظف قطاع خاص</option>
                      <option value="متقاعد">متقاعد</option>
                      <option value="لا يوجد عمل">لا يوجد عمل</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-brand dark:text-gold/80 px-1">المنطقة <span className="text-red-500">*</span></label>
                    <select 
                      value={userData.region || ''} 
                      onChange={(e) => { setUserData({...userData, region: e.target.value, city: ''}); setProfileError(''); }}
                      className="w-full p-2 bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-xl text-[11px] focus:border-gold outline-none dark:text-white"
                    >
                      <option value="">اختر</option>
                      {Object.keys(REGION_CITIES).map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-brand dark:text-gold/80 px-1">المدينة <span className="text-red-500">*</span></label>
                    <select 
                      value={userData.city || ''} 
                      onChange={(e) => { setUserData({...userData, city: e.target.value}); setProfileError(''); }}
                      className="w-full p-2 bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-xl text-[11px] focus:border-gold outline-none dark:text-white"
                      disabled={!userData.region}
                    >
                      <option value="">اختر</option>
                      {userData.region && REGION_CITIES[userData.region]?.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-brand dark:text-gold/80 px-1">الجهة المالية <span className="text-red-500">*</span></label>
                  <select 
                    value={userData.bank || ''} 
                    onChange={(e) => { setUserData({...userData, bank: e.target.value}); setProfileError(''); }}
                    className="w-full p-2 bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-xl text-[11px] focus:border-gold outline-none dark:text-white"
                  >
                    <option value="">اختر البنك أو الجهة التمويلية</option>
                    {BANKS.map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>

                <Button 
                  onClick={handleSaveProfile} 
                  className="w-full py-3 mt-2 bg-gold text-brand hover:bg-gold/90 border-none text-sm"
                >
                  حفظ ومتابعة
                </Button>
              </div>
            </div>
          </div>
        )}
        
        {/* Header */}
        <div className="bg-white dark:bg-[#12031a] p-5 border-b border-gold/10 flex items-center justify-between sticky top-0 z-10">
           <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gold/10 text-gold flex items-center justify-center border border-gold/20">
                 <User size={20} />
              </div>
              <div>
                 <h2 className="text-[14px] font-bold text-brand dark:text-white">{userData.fullName}</h2>
                 <p className="text-[10px] text-muted">ملف رقم: <span className="font-mono text-gold">{userData.fileNumber || ''}</span></p>
              </div>
           </div>
           <button onClick={onClose} className="w-8 h-8 rounded-full bg-gray-50 dark:bg-white/5 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-white/10 transition-colors">
             <X size={18} />
           </button>
        </div>

        {/* Tabs */}
        <div className="flex p-3 gap-1.5 overflow-x-auto no-scrollbar">
           <button 
             onClick={() => setActiveTab('profile')}
             className={`flex-1 min-w-[80px] py-2 rounded-[12px] text-[11px] font-bold transition-all flex flex-col items-center justify-center gap-1
               ${activeTab === 'profile' ? 'bg-brand text-gold shadow-md' : 'bg-white text-muted border border-gray-100 hover:bg-gray-50'}`}
           >
             <User size={14} />
             بياناتي
           </button>
           <button 
             onClick={() => setActiveTab('requests')}
             className={`flex-1 min-w-[80px] py-2 rounded-[12px] text-[11px] font-bold transition-all flex flex-col items-center justify-center gap-1
               ${activeTab === 'requests' ? 'bg-brand text-gold shadow-md' : 'bg-white text-muted border border-gray-100 hover:bg-gray-50'}`}
           >
             <FileText size={14} />
             طلباتي
           </button>
           <button 
             onClick={() => setActiveTab('contracts')}
             className={`flex-1 min-w-[80px] py-2 rounded-[12px] text-[11px] font-bold transition-all flex flex-col items-center justify-center gap-1
               ${activeTab === 'contracts' ? 'bg-brand text-gold shadow-md' : 'bg-white text-muted border border-gray-100 hover:bg-gray-50'}`}
           >
             <PenTool size={14} />
             عقودي
           </button>
           <button 
             onClick={() => setActiveTab('notifications')}
             className={`flex-1 min-w-[80px] py-2 rounded-[12px] text-[11px] font-bold transition-all flex flex-col items-center justify-center gap-1 relative
               ${activeTab === 'notifications' ? 'bg-brand text-gold shadow-md' : 'bg-white text-muted border border-gray-100 hover:bg-gray-50'}`}
           >
             <Bell size={14} />
             التنبيهات
             {unreadCount > 0 && (
               <span className="absolute top-1 right-1/4 w-3.5 h-3.5 bg-red-500 text-white text-[8px] flex items-center justify-center rounded-full border border-white">
                 {unreadCount}
               </span>
             )}
           </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-4 pb-8 custom-scrollbar">
           
           {activeTab === 'requests' && (
             <div className="space-y-3">
               {isLoading ? (
                 <div className="flex justify-center py-10">
                   <Loader2 className="animate-spin text-gold" size={32} />
                 </div>
               ) : requests.length > 0 ? (
                 requests.map((req) => (
                   <div key={req.id} className="bg-white dark:bg-[#12031a] p-4 rounded-[16px] border border-gold/20 shadow-sm group hover:border-gold/50 transition-all text-right">
                      <div className="flex justify-between items-start mb-2">
                         <div className="flex items-center gap-2">
                           <span className="w-2 h-2 rounded-full bg-gold block animate-pulse"></span>
                           <h3 className="text-[13px] font-bold text-brand dark:text-white">
                             {req.type === 'waive_request' ? 'طلب إعفاء' : 
                              req.type === 'scheduling_request' ? 'إعادة جدولة مديونية' : 'طلب استشارة'}
                           </h3>
                         </div>
                         {getStatusBadge(req.status)}
                      </div>
                      <div className="text-[11px] text-muted font-mono mb-2 flex items-center gap-2 justify-end">
                        <span className="flex items-center gap-1"><Clock size={10} /> {new Date(req.timestamp).toLocaleDateString('ar-SA')}</span>
                        <span className="bg-gray-100 dark:bg-white/5 px-1.5 py-0.5 rounded text-gray-500">{req.id}</span>
                      </div>
                      <p className="text-[12px] text-gray-600 dark:text-gray-300 leading-relaxed border-t border-gray-50 dark:border-white/5 pt-2 mt-2">
                        {req.type === 'waive_request' ? `طلب إعفاء للجهة: ${req.data.bank}` : 
                         req.type === 'scheduling_request' ? `إعادة جدولة للجهة: ${req.data.bank}` :
                         `استشارة براتب: ${req.data.salary}`}
                      </p>
                      {req.status === 'contract_signature' && (
                        <button 
                          onClick={() => {
                            window.location.hash = `#/contract/${req.id}`;
                            onClose();
                          }}
                          className="w-full mt-3 py-2 bg-brand text-gold font-bold text-[11px] rounded-lg shadow-sm hover:bg-brand/90 transition-all flex items-center justify-center gap-2 border border-gold/30"
                        >
                          <PenTool size={12} />
                          مراجعة وتوقيع العقد
                        </button>
                      )}
                      {(req.status === 'executing' || req.status === 'completed') && (
                        <button 
                          onClick={() => {
                            window.location.hash = `#/contract/${req.id}`;
                            onClose();
                          }}
                          className="w-full mt-3 py-2 bg-white text-brand font-bold text-[11px] rounded-lg shadow-sm hover:bg-gray-50 transition-all flex items-center justify-center gap-2 border border-gold/30"
                        >
                          <FileText size={12} />
                          الاطلاع على العقد
                        </button>
                      )}
                   </div>
                 ))
               ) : (
                 <div className="text-center py-10 text-muted flex flex-col items-center gap-3">
                    <FileText size={40} className="opacity-20" />
                    <p className="text-[12px]">لا توجد طلبات حالياً</p>
                    
                    {!showRequestTypeSelector ? (
                      <Button onClick={() => setShowRequestTypeSelector(true)} className="mt-2">تقديم طلب جديد</Button>
                    ) : (
                      <div className="w-full max-w-[280px] space-y-2 animate-in slide-in-from-bottom-2">
                         <p className="text-[11px] font-bold text-brand mb-2">اختر نوع الطلب:</p>
                         <button 
                           onClick={() => handleOpenRequestForm('waive_request')}
                           className="w-full p-3 bg-white border border-gold/30 rounded-xl text-[12px] font-bold text-brand hover:bg-gold/5 flex items-center justify-between group"
                         >
                           <span>طلب إعفاء من الالتزامات</span>
                           <ArrowRight size={14} className="rotate-180 group-hover:-translate-x-1 transition-transform" />
                         </button>
                         <button 
                           onClick={() => handleOpenRequestForm('scheduling_request')}
                           className="w-full p-3 bg-white border border-gold/30 rounded-xl text-[12px] font-bold text-brand hover:bg-gold/5 flex items-center justify-between group"
                         >
                           <span>إعادة جدولة المنتجات التمويلية</span>
                           <ArrowRight size={14} className="rotate-180 group-hover:-translate-x-1 transition-transform" />
                         </button>
                         <button 
                           onClick={() => handleOpenRequestForm('consultation_request')}
                           className="w-full p-3 bg-white border border-gold/30 rounded-xl text-[12px] font-bold text-brand hover:bg-gold/5 flex items-center justify-between group"
                         >
                           <span>طلب استشارة مالية</span>
                           <ArrowRight size={14} className="rotate-180 group-hover:-translate-x-1 transition-transform" />
                         </button>
                         <button 
                           onClick={() => setShowRequestTypeSelector(false)}
                           className="text-[11px] text-red-500 font-bold mt-2"
                         >
                           إلغاء
                         </button>
                      </div>
                    )}
                 </div>
               )}

               {/* Always show "New Request" button if not empty and not selecting */}
               {requests.length > 0 && !showRequestTypeSelector && (
                 <div className="mt-6">
                    <Button onClick={() => setShowRequestTypeSelector(true)} className="w-full py-3">تقديم طلب جديد</Button>
                 </div>
               )}
               
               {requests.length > 0 && showRequestTypeSelector && (
                  <div className="mt-6 bg-white dark:bg-[#12031a] p-4 rounded-2xl border border-gold/20 animate-in slide-in-from-bottom-2">
                      <p className="text-[11px] font-bold text-brand dark:text-gold mb-3">اختر نوع الطلب:</p>
                      <div className="space-y-2">
                        <button 
                          onClick={() => handleOpenRequestForm('waive_request')}
                          className="w-full p-3 bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-xl text-[12px] font-bold text-brand dark:text-white hover:border-gold transition-all text-right flex justify-between items-center"
                        >
                          <span>طلب إعفاء من الالتزامات</span>
                          <ArrowRight size={14} className="rotate-180" />
                        </button>
                        <button 
                          onClick={() => handleOpenRequestForm('scheduling_request')}
                          className="w-full p-3 bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-xl text-[12px] font-bold text-brand dark:text-white hover:border-gold transition-all text-right flex justify-between items-center"
                        >
                          <span>إعادة جدولة المنتجات التمويلية</span>
                          <ArrowRight size={14} className="rotate-180" />
                        </button>
                        <button 
                          onClick={() => handleOpenRequestForm('consultation_request')}
                          className="w-full p-3 bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-xl text-[12px] font-bold text-brand dark:text-white hover:border-gold transition-all text-right flex justify-between items-center"
                        >
                          <span>طلب استشارة مالية</span>
                          <ArrowRight size={14} className="rotate-180" />
                        </button>
                      </div>
                      <button 
                        onClick={() => setShowRequestTypeSelector(false)}
                        className="w-full text-center text-[11px] text-muted mt-3"
                      >
                        إلغاء
                      </button>
                  </div>
               )}

               <div className="bg-blue-50 dark:bg-blue-900/10 p-3 rounded-[12px] border border-blue-100 dark:border-blue-800 mt-4">
                  <div className="flex items-start gap-2">
                    <AlertTriangle size={16} className="text-blue-600 shrink-0 mt-0.5" />
                    <p className="text-[11px] text-blue-800 dark:text-blue-200 leading-relaxed">
                      يتم تحديث حالة الطلبات بشكل يومي. في حال وجود استفسار عاجل، يمكنك التواصل مع خدمة العملاء عبر الواتساب.
                    </p>
                  </div>
               </div>
             </div>
           )}

           {activeTab === 'contracts' && (
             <div className="space-y-3">
               <h3 className="text-[13px] font-bold text-brand dark:text-white mb-2 px-1">عقودي الموقعة</h3>
               {requests.filter(r => r.status === 'executing' || r.status === 'completed' || r.status === 'contract_signature').length > 0 ? (
                 requests.filter(r => r.status === 'executing' || r.status === 'completed' || r.status === 'contract_signature').map((req) => (
                   <div key={req.id} className="bg-white dark:bg-[#12031a] p-4 rounded-[16px] border border-gold/20 shadow-sm flex items-center justify-between gap-3 text-right">
                      <div className="w-10 h-10 rounded-full bg-gold/10 flex items-center justify-center text-gold shrink-0">
                        <FileText size={20} />
                      </div>
                      <div className="flex-1">
                        <h4 className="text-[12px] font-bold text-brand dark:text-white">
                          عقد {req.type === 'waive_request' ? 'إعفاء' : 'تمويل'} - {req.id}
                        </h4>
                        <p className="text-[10px] text-muted">بتاريخ: {new Date(req.timestamp).toLocaleDateString('ar-SA')}</p>
                      </div>
                      <button 
                        onClick={() => {
                          window.location.hash = `#/contract/${req.id}`;
                          onClose();
                        }}
                        className="px-3 py-1.5 bg-brand text-gold text-[10px] font-bold rounded-lg border border-gold/30 hover:bg-brand/90"
                      >
                        {req.status === 'contract_signature' ? 'توقيع' : 'عرض'}
                      </button>
                   </div>
                 ))
               ) : (
                 <div className="text-center py-10 text-muted flex flex-col items-center gap-3">
                    <PenTool size={40} className="opacity-20" />
                    <p className="text-[12px]">لا توجد عقود حالياً</p>
                 </div>
               )}
             </div>
           )}

           {activeTab === 'notifications' && (
             <div className="space-y-3">
               <div className="flex justify-between items-center mb-2 px-1">
                 <h3 className="text-[13px] font-bold text-brand dark:text-white">التنبيهات</h3>
                 {unreadCount > 0 && (
                   <button onClick={markAllAsRead} className="text-[10px] text-gold hover:underline">
                     تحديد الكل كمقروء
                   </button>
                 )}
               </div>
               
               {notifications.length > 0 ? (
                 notifications.map((notif) => (
                   <div 
                     key={notif.id} 
                     onClick={() => !notif.is_read && markAsRead(notif.id)}
                     className={`p-4 rounded-[16px] border transition-all text-right cursor-pointer relative
                       ${notif.is_read 
                         ? 'bg-white dark:bg-[#12031a] border-gray-100 dark:border-white/5 opacity-80' 
                         : 'bg-white dark:bg-[#12031a] border-gold/30 shadow-sm ring-1 ring-gold/10'}`}
                   >
                     {!notif.is_read && (
                       <span className="absolute top-4 left-4 w-2 h-2 bg-gold rounded-full"></span>
                     )}
                     <div className="flex items-center gap-2 mb-1">
                       <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0
                         ${notif.type === 'payment_reminder' ? 'bg-red-50 text-red-500' : 
                           notif.type === 'contract_signature' ? 'bg-gold text-white' : 'bg-gold/10 text-gold'}`}>
                         {notif.type === 'payment_reminder' ? <Wallet size={14} /> : 
                          notif.type === 'contract_signature' ? <PenTool size={14} /> : <Bell size={14} />}
                       </div>
                       <h4 className="text-[12px] font-bold text-brand dark:text-white">{notif.title}</h4>
                     </div>
                     <p className="text-[11px] text-gray-600 dark:text-gray-300 leading-relaxed mb-2">
                       {notif.message}
                     </p>

                      {notif.type === 'contract_signature' && !notif.is_read && (
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            window.location.hash = `#/contract/${notif.submission_id}`;
                            markAsRead(notif.id);
                            onClose();
                          }}
                          className="w-full mt-2 py-2 bg-gold text-brand font-bold text-[11px] rounded-lg shadow-sm hover:bg-gold/90 transition-all flex items-center justify-center gap-2"
                        >
                          <PenTool size={12} />
                          توقيع العقد الآن
                        </button>
                      )}

                     <div className="text-[9px] text-muted flex items-center gap-1 justify-end mt-2">
                       <Clock size={10} />
                       {new Date(notif.created_at).toLocaleString('ar-SA')}
                     </div>
                   </div>
                 ))
               ) : (
                 <div className="text-center py-10 text-muted flex flex-col items-center gap-3">
                    <Bell size={40} className="opacity-20" />
                    <p className="text-[12px]">لا توجد تنبيهات حالياً</p>
                 </div>
               )}
             </div>
           )}

           {activeTab === 'profile' && (
             <div className="space-y-4 pb-10">
               
               {/* Digital ID Card */}
               <div className="mb-2 perspective-1000">
                  <div className="relative w-full aspect-[1.586/1] rounded-[20px] overflow-hidden shadow-2xl transition-transform transform hover:scale-[1.02]">
                    {/* Background with Pattern */}
                    <div className="absolute inset-0 bg-[#22042C] p-5 flex flex-col justify-between text-white">
                         {/* Subtle Pattern Overlay */}
                         <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, #C7A969 1px, transparent 0)', backgroundSize: '20px 20px' }}></div>
                        
                        {/* Card Header */}
                        <div className="flex justify-between items-start relative z-10">
                            <div className="flex flex-col">
                                <Logo variant="gold" showText={false} className="w-[120px] h-auto" />
                                 <div className="text-[8px] text-gold/60 mt-1 tracking-[0.2em] font-bold">RIFANS FINANCIAL</div>
                            </div>
                            <div className="bg-white p-1 rounded-lg">
                                <QrCode className="text-brand" size={32} />
                             </div>
                        </div>

                        {/* Card Details */}
                        <div className="relative z-10">
                            <div className="text-[8px] text-gold/60 mb-0.5 uppercase">الاسم الكامل / Full Name</div>
                            <div className="text-[15px] font-bold mb-3 tracking-wide text-white border-r-2 border-gold pr-2">
                               {userData.firstName ? `${userData.firstName} ${userData.fatherName || ''} ${userData.lastName || ''}` : userData.fullName}
                            </div>
                            
                            <div className="flex justify-between items-end">
                                <div>
                                    <div className="text-[8px] text-gold/60 mb-0.5 uppercase">رقم الهوية / National ID</div>
                                    <div className="text-[11px] font-mono tracking-wider text-white/90">{userData.nationalId}</div>
                                </div>
                                <div className="text-right">
                                    <div className="text-[8px] text-gold/60 mb-0.5 uppercase">رقم الملف / File Number</div>
                                    <div className="text-[13px] font-mono font-bold text-gold tracking-wider">{userData.fileNumber || 'RF-####-####'}</div>
                                </div>
                            </div>
                        </div>

                        {/* Gloss Effect */}
                        <div className="absolute top-0 right-0 w-full h-full bg-gradient-to-bl from-white/5 via-transparent to-black/20 pointer-events-none"></div>
                         <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-gold/10 rounded-full blur-3xl"></div>
                    </div>
                  </div>
               </div>

               {/* Personal Info */}
               <div className="bg-white dark:bg-[#12031a] rounded-[18px] border border-gold/20 p-5 shadow-sm">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-[13px] font-bold text-gold flex items-center gap-2">
                        <User size={16} />
                        البيانات الشخصية
                    </h3>

                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    {/* Triple Name */}
                    <div className="grid grid-cols-3 gap-2">
                       <div>
                          <label className="text-[10px] text-muted block mb-1.5">الاسم الأول</label>
                          {isEditing ? (
                            <input 
                              type="text" 
                              value={userData.firstName || ''} 
                              onChange={(e) => setUserData({...userData, firstName: e.target.value})}
                              className="w-full p-2 rounded-[10px] border border-gray-200 text-[12px] focus:border-gold outline-none"
                            />
                          ) : (
                            <div className="text-[13px] font-medium text-brand dark:text-white p-2 bg-gray-50 dark:bg-white/5 rounded-[10px] border border-gray-100 dark:border-white/5">
                              {userData.firstName || ''}
                            </div>
                          )}
                       </div>
                       <div>
                          <label className="text-[10px] text-muted block mb-1.5">اسم الأب</label>
                          {isEditing ? (
                            <input 
                              type="text" 
                              value={userData.fatherName || ''} 
                              onChange={(e) => setUserData({...userData, fatherName: e.target.value})}
                              className="w-full p-2 rounded-[10px] border border-gray-200 text-[12px] focus:border-gold outline-none"
                            />
                          ) : (
                            <div className="text-[13px] font-medium text-brand dark:text-white p-2 bg-gray-50 dark:bg-white/5 rounded-[10px] border border-gray-100 dark:border-white/5">
                              {userData.fatherName || ''}
                            </div>
                          )}
                       </div>
                       <div>
                          <label className="text-[10px] text-muted block mb-1.5">العائلة</label>
                          {isEditing ? (
                            <input 
                              type="text" 
                              value={userData.lastName || ''} 
                              onChange={(e) => setUserData({...userData, lastName: e.target.value})}
                              className="w-full p-2 rounded-[10px] border border-gray-200 text-[12px] focus:border-gold outline-none"
                            />
                          ) : (
                            <div className="text-[13px] font-medium text-brand dark:text-white p-2 bg-gray-50 dark:bg-white/5 rounded-[10px] border border-gray-100 dark:border-white/5">
                              {userData.lastName || ''}
                            </div>
                          )}
                       </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        {/* Age */}
                        <div>
                            <label className="text-[10px] text-muted block mb-1.5">العمر</label>
                            {isEditing ? (
                                <input 
                                type="text" 
                                value={userData.age || ''} 
                                onChange={(e) => setUserData({...userData, age: e.target.value.replace(/\D/g, '')})}
                                className="w-full p-2 rounded-[10px] border border-gray-200 text-[12px] focus:border-gold outline-none"
                                placeholder="بالسنوات"
                                />
                            ) : (
                                <div className="text-[13px] font-medium text-brand dark:text-white p-2 bg-gray-50 dark:bg-white/5 rounded-[10px] border border-gray-100 dark:border-white/5">
                                {userData.age || ''}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        {/* National ID */}
                        <div>
                            <label className="text-[10px] text-muted block mb-1.5">رقم الهوية</label>
                            {isEditing ? (
                                <input 
                                    type="text" 
                                    value={userData.nationalId || ''} 
                                    onChange={(e) => setUserData({...userData, nationalId: e.target.value})}
                                    className="w-full p-2 rounded-[10px] border border-gray-200 text-[12px] focus:border-gold outline-none"
                                />
                            ) : (
                                <div className="text-[13px] font-medium text-brand dark:text-white font-mono p-2 bg-gray-50 dark:bg-white/5 rounded-[10px] border border-gray-100 dark:border-white/5 flex items-center gap-2">
                                    <CreditCard size={12} />
                                    {userData.nationalId || ''}
                                </div>
                            )}
                        </div>
                        {/* Mobile */}
                        <div>
                           <label className="text-[10px] text-muted block mb-1.5">رقم الجوال</label>
                           {isEditing ? (
                                <input 
                                type="tel" 
                                value={userData.mobile} 
                                onChange={(e) => setUserData({...userData, mobile: e.target.value})}
                                className="w-full p-2 rounded-[10px] border border-gray-200 text-[12px] focus:border-gold outline-none dir-ltr text-right"
                                />
                            ) : (
                                <div className="text-[13px] font-medium text-brand dark:text-white p-2 bg-gray-50 dark:bg-white/5 rounded-[10px] border border-gray-100 dark:border-white/5 dir-ltr text-right">
                                   {userData.mobile || ''}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                        {/* Job Status */}
                        <div>
                            <label className="text-[10px] text-muted block mb-1.5">الحالة الوظيفية</label>
                            {isEditing ? (
                            <select 
                                value={userData.jobStatus || ''} 
                                onChange={(e) => setUserData({...userData, jobStatus: e.target.value})}
                                className="w-full p-2.5 rounded-[10px] border border-gray-200 text-[12px] bg-white focus:border-gold outline-none"
                            >
                                <option value="">اختر الحالة</option>
                                <option value="موظف حكومي">موظف حكومي</option>
                                <option value="موظف قطاع خاص">موظف قطاع خاص</option>
                                <option value="متقاعد">متقاعد</option>
                                <option value="لا يوجد عمل">لا يوجد عمل</option>
                            </select>
                            ) : (
                            <div className="text-[13px] font-medium text-brand dark:text-white p-2 bg-gray-50 dark:bg-white/5 rounded-[10px] border border-gray-100 dark:border-white/5">
                                {userData.jobStatus || ''}
                            </div>
                            )}
                        </div>
                    </div>
                  </div>
               </div>

               {/* Location Info */}
               <div className="bg-white dark:bg-[#12031a] rounded-[18px] border border-gold/20 p-5 shadow-sm">
                  <h3 className="text-[13px] font-bold text-gold flex items-center gap-2 mb-4">
                      <MapPin size={16} />
                      العنوان
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                      {/* Region */}
                      <div>
                          <label className="text-[10px] text-muted block mb-1.5">المنطقة</label>
                          {isEditing ? (
                             <select 
                                value={userData.region || ''} 
                                onChange={(e) => setUserData({...userData, region: e.target.value, city: ''})}
                                className="w-full p-2.5 rounded-[10px] border border-gray-200 text-[12px] bg-white focus:border-gold outline-none"
                             >
                                <option value="">اختر المنطقة</option>
                                {Object.keys(REGION_CITIES).map(r => <option key={r} value={r}>{r}</option>)}
                             </select>
                          ) : (
                             <div className="text-[13px] font-medium text-brand dark:text-white p-2 bg-gray-50 dark:bg-white/5 rounded-[10px] border border-gray-100 dark:border-white/5">
                                {userData.region || ''}
                             </div>
                          )}
                      </div>
                      {/* City */}
                      <div>
                          <label className="text-[10px] text-muted block mb-1.5">المدينة</label>
                          {isEditing ? (
                             <select 
                                value={userData.city || ''} 
                                onChange={(e) => setUserData({...userData, city: e.target.value})}
                                className="w-full p-2.5 rounded-[10px] border border-gray-200 text-[12px] bg-white focus:border-gold outline-none"
                                disabled={!userData.region}
                             >
                                <option value="">اختر المدينة</option>
                                {userData.region && REGION_CITIES[userData.region]?.map(c => <option key={c} value={c}>{c}</option>)}
                             </select>
                          ) : (
                             <div className="text-[13px] font-medium text-brand dark:text-white p-2 bg-gray-50 dark:bg-white/5 rounded-[10px] border border-gray-100 dark:border-white/5">
                                {userData.city || ''}
                             </div>
                          )}
                      </div>
                  </div>
               </div>

               {/* Financial Info */}
               <div className="bg-white dark:bg-[#12031a] rounded-[18px] border border-gold/20 p-5 shadow-sm">
                  <h3 className="text-[13px] font-bold text-gold flex items-center gap-2 mb-4">
                      <Building2 size={16} />
                      البيانات المالية والالتزام
                  </h3>
                  
                  <div className="mb-4">
                      <label className="text-[10px] text-muted block mb-1.5">الجهة المالية (البنك)</label>
                      {isEditing ? (
                          <select 
                             value={userData.bank || ''} 
                             onChange={(e) => setUserData({...userData, bank: e.target.value})}
                             className="w-full p-2.5 rounded-[10px] border border-gray-200 text-[12px] bg-white focus:border-gold outline-none"
                          >
                             <option value="">اختر البنك</option>
                             {BANKS.map(b => <option key={b} value={b}>{b}</option>)}
                          </select>
                      ) : (
                          <div className="text-[13px] font-medium text-brand dark:text-white p-2 bg-gray-50 dark:bg-white/5 rounded-[10px] border border-gray-100 dark:border-white/5">
                             {userData.bank || ''}
                          </div>
                      )}
                  </div>

                  {/* Products List */}
                  <div className="bg-gray-50 dark:bg-black/20 rounded-[14px] p-3 border border-gray-200 dark:border-white/5 mb-4">
                      <div className="flex justify-between items-center mb-2">
                          <label className="text-[11px] font-bold text-brand flex items-center gap-1">
                             <Wallet size={12} />
                             الالتزامات القائمة
                          </label>
                          {isEditing && (
                             <button type="button" onClick={addProduct} className="text-[10px] text-brand bg-white border border-gold/30 px-2 py-1 rounded-full hover:bg-gold/10 flex items-center gap-1">
                                <Plus size={10} /> إضافة
                             </button>
                          )}
                      </div>

                      <div className="space-y-2">
                         {(userData.products && userData.products.length > 0) ? userData.products.map((product, idx) => (
                            <div key={product.id} className="flex gap-2 items-center bg-white p-2 rounded-[10px] shadow-sm border border-gray-100">
                                 <div className="flex-1">
                                    {isEditing ? (
                                        <div className="space-y-1">
                                            <select 
                                                value={product.type}
                                                onChange={(e) => updateProduct(product.id, 'type', e.target.value)}
                                                className="w-full p-1.5 rounded-[6px] border border-gray-200 text-[11px] bg-gray-50 focus:border-gold outline-none"
                                            >
                                                <option value="">نوع المنتج</option>
                                                <option value="تمويل شخصي">تمويل شخصي</option>
                                                <option value="تمويل عقاري">تمويل عقاري</option>
                                                <option value="التمويل التأجيري">التمويل التأجيري</option>
                                                <option value="بطاقة ائتمانية">بطاقة ائتمانية</option>
                                            </select>
                                            <input 
                                                type="text"
                                                placeholder="رقم الحساب"
                                                inputMode="numeric"
                                                pattern="[0-9]*"
                                                value={product.accountNumber || ''}
                                                onChange={(e) => {
                                                    const val = e.target.value.replace(/[^0-9]/g, '');
                                                    updateProduct(product.id, 'accountNumber', val);
                                                }}
                                                className="w-full p-1.5 rounded-[6px] border border-gray-200 text-[11px] bg-gray-50 focus:border-gold outline-none"
                                            />
                                        </div>
                                    ) : (
                                        <div>
                                            <div className="text-[11px] font-bold text-brand">{product.type || 'غير محدد'}</div>
                                            <div className="text-[9px] text-muted">حساب: {product.accountNumber || '---'}</div>
                                        </div>
                                    )}
                                </div>
                                <div className="w-24">
                                    {isEditing ? (
                                        <input 
                                            type="text"
                                            inputMode="numeric"
                                            pattern="[0-9]*"
                                            value={product.amount}
                                            onChange={(e) => {
                                                const val = e.target.value.replace(/[^0-9]/g, '');
                                                updateProduct(product.id, 'amount', val);
                                            }}
                                            className="w-full p-1.5 rounded-[6px] border border-gray-200 text-[11px] bg-gray-50 focus:border-gold outline-none"
                                            placeholder="المبلغ"
                                        />
                                    ) : (
                                        <div className="text-[11px] font-mono text-muted">{product.amount ? Number(product.amount).toLocaleString() : '0'} ر.س</div>
                                    )}
                                </div>
                                {isEditing && (userData.products!.length > 1) && (
                                    <button onClick={() => removeProduct(product.id)} className="text-red-400 hover:text-red-600 p-1">
                                        <Trash2 size={14} />
                                    </button>
                                )}
                            </div>
                         )) : (
                            <div className="text-center text-[11px] text-muted py-2">لا توجد التزامات مضافة</div>
                         )}
                      </div>
                      
                      {/* Total */}
                      <div className="mt-3 pt-2 border-t border-gray-200 dark:border-white/10 flex justify-between items-center">
                         <span className="text-[11px] font-bold text-muted">إجمالي الالتزامات:</span>
                         <span className="text-[13px] font-extrabold text-brand tabular-nums">
                            {userData.products?.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0).toLocaleString()} ر.س
                         </span>
                      </div>
                  </div>

                  {/* My Documents Section */}
                  <div className="bg-gray-50 dark:bg-black/20 rounded-[14px] p-3 border border-gray-200 dark:border-white/5">
                      <div className="flex justify-between items-center mb-2">
                          <label className="text-[11px] font-bold text-brand flex items-center gap-1">
                             <FolderOpen size={12} />
                             مستنداتي
                          </label>
                      </div>

                      {/* Add Document (Only in Edit Mode) */}
                      {isEditing && (
                         <div className="mb-3 p-2 bg-white rounded-[10px] border border-dashed border-gold/40 flex flex-col gap-2">
                            <select 
                               value={selectedDocType}
                               onChange={(e) => setSelectedDocType(e.target.value)}
                               className="w-full p-1.5 rounded-[6px] border border-gray-200 text-[11px] bg-gray-50 focus:border-gold outline-none"
                            >
                               <option value="">اختر نوع المستند...</option>
                               {DOCUMENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                            
                            <div className="flex gap-2">
                               <input 
                                 type="file" 
                                 ref={fileInputRef}
                                 className="hidden" 
                                 onChange={handleFileChange}
                               />
                               <button 
                                 type="button" 
                                 onClick={() => fileInputRef.current?.click()}
                                 disabled={!selectedDocType}
                                 className="flex-1 py-1.5 bg-brand text-gold rounded-[6px] text-[10px] font-bold flex items-center justify-center gap-1 hover:bg-brand/90 disabled:opacity-50 disabled:cursor-not-allowed"
                               >
                                 <Upload size={10} />
                                 {selectedDocType ? 'رفع الملف' : 'اختر النوع أولاً'}
                               </button>
                            </div>
                         </div>
                      )}

                      <div className="space-y-2">
                         {(userData.documents && userData.documents.length > 0) ? userData.documents.map((doc) => (
                            <div key={doc.id} className="flex gap-2 items-center bg-white p-2 rounded-[10px] shadow-sm border border-gray-100">
                                <div className="w-8 h-8 rounded-full bg-gold/10 flex items-center justify-center text-gold shrink-0">
                                   <Paperclip size={14} />
                                </div>
                                <div className="flex-1 overflow-hidden">
                                   <div className="text-[11px] font-bold text-brand truncate">{doc.type}</div>
                                   <div className="text-[9px] text-muted truncate">{doc.fileName}</div>
                                </div>
                                {isEditing && (
                                    <button onClick={() => removeDocument(doc.id)} className="text-red-400 hover:text-red-600 p-1">
                                        <Trash2 size={14} />
                                    </button>
                                )}
                            </div>
                         )) : (
                            <div className="text-center text-[11px] text-muted py-4 border-2 border-dashed border-gray-200 rounded-[10px]">
                               لا توجد مستندات مرفقة
                            </div>
                         )}
                      </div>
                  </div>
               </div>

               {isEditing && (
                  <div className="mt-4">
                     <button 
                       onClick={handleSaveProfile} 
                       className="w-full py-3 bg-gold text-brand rounded-[14px] text-[13px] font-bold shadow-md hover:bg-gold/90 transition-all flex items-center justify-center gap-2"
                     >
                       <CheckCircle2 size={16} />
                       حفظ التغييرات
                     </button>
                  </div>
               )}

               {/* Stats Card (Kept from original) */}
               <div className="bg-white dark:bg-[#12031a] rounded-[18px] border border-gold/20 p-5 shadow-sm mt-4">
                  <h3 className="text-[13px] font-bold text-gold mb-3">ملخص الحساب</h3>
                  <div className="grid grid-cols-2 gap-3">
                     <div className="bg-gray-50 dark:bg-white/5 p-3 rounded-xl text-center border border-gray-100">
                        <div className="text-[20px] font-extrabold text-brand dark:text-white">{requests.length}</div>
                        <div className="text-[10px] text-muted">إجمالي الطلبات</div>
                     </div>
                     <div className="bg-gray-50 dark:bg-white/5 p-3 rounded-xl text-center border border-gray-100">
                        <div className="text-[20px] font-extrabold text-brand dark:text-white">
                           {new Date(userData.joinDate).toLocaleDateString('ar-EG', {month: 'short', year: 'numeric'})}
                        </div>
                        <div className="text-[10px] text-muted">عضو منذ</div>
                     </div>
                  </div>
               </div>
             </div>
           )}

        </div>

        {/* Logout */}
        <div className="p-4 border-t border-gray-100 dark:border-white/10 bg-white dark:bg-[#12031a]">
           <button 
             onClick={onLogout}
             className="w-full flex items-center justify-center gap-2 text-[12px] font-bold text-red-500 bg-red-50 dark:bg-red-900/20 py-3 rounded-[14px] hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
           >
             <LogOut size={16} />
             تسجيل الخروج
           </button>
        </div>

      </div>
    </div>
  );
};

export default CustomerDashboard;