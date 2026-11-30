import React, { useMemo, useState } from 'react';
import {
  Users,
  BookOpen,
  TrendingUp,
  CheckCircle2,
  Clock,
  Layers,
  Sparkles,
  BarChart3,
  PieChart as PieChartIcon,
  Target,
  ArrowUpRight,
  Filter,
  GraduationCap,
  Calendar,
  Zap,
  Activity,
  FileText
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import type { Course, Competition, User, StudentExamSubmission } from '../types';

interface AdminAnalyticsDashboardProps {
  students: User[];
  courses: Course[];
  competitions?: Competition[];
  submissions: StudentExamSubmission[];
  onNavigateTab?: (tab: 'students' | 'courses') => void;
}

// Colors for Charts
const GRADE_COLORS = ['#6366f1', '#3b82f6', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];
const STATUS_COLORS = {
  active: '#10b981',
  pending: '#f59e0b',
  rejected: '#f43f5e',
  teachers: '#6366f1',
};
const COURSE_TYPE_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#8b5cf6'];

// Custom Tooltip for Recharts with RTL support
const CustomAnalyticsTooltip: React.FC<any> = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900/95 backdrop-blur-md text-white p-3.5 rounded-2xl border border-slate-700/80 shadow-2xl text-xs space-y-1.5 min-w-[180px]" dir="rtl">
        <div className="font-black text-amber-300 border-b border-slate-700 pb-1.5 mb-1.5 truncate">
          {label}
        </div>
        {payload.map((entry: any, index: number) => (
          <div key={`item-${index}`} className="flex items-center justify-between gap-3 text-slate-200">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color || entry.fill }} />
              <span className="text-slate-300 font-medium text-[11px]">{entry.name}:</span>
            </div>
            <span className="font-black font-mono text-xs text-white">
              {entry.value !== undefined ? (typeof entry.value === 'number' ? entry.value.toLocaleString('ar-EG') : entry.value) : '-'}
              {entry.unit ? ` ${entry.unit}` : ''}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export const AdminAnalyticsDashboard: React.FC<AdminAnalyticsDashboardProps> = ({
  students,
  courses,
  onNavigateTab,
}) => {
  const [gradeFilter, setGradeFilter] = useState<string>('all');

  // --- 1. Student Calculations ---
  const registeredStudents = useMemo(() => {
    return students.filter((s) => s.role === 'student' || !s.role);
  }, [students]);

  const activeStudents = useMemo(() => {
    return registeredStudents.filter((s) => s.status === 'active' || s.status === 'approved' || !s.status);
  }, [registeredStudents]);

  const pendingStudents = useMemo(() => {
    return registeredStudents.filter((s) => s.status === 'pending');
  }, [registeredStudents]);

  const totalTeachers = useMemo(() => {
    return students.filter((s) => s.role === 'teacher').length;
  }, [students]);

  // Students by Grade
  const gradeDistribution = useMemo(() => {
    const gradesMap: Record<string, { total: number; active: number }> = {
      'الصف الأول الثانوي': { total: 0, active: 0 },
      'صفوف أخرى': { total: 0, active: 0 },
    };

    registeredStudents.forEach((st) => {
      const year = st.schoolYear?.trim() || '';
      let matchedKey = 'صفوف أخرى';
      for (const k of Object.keys(gradesMap)) {
        if (k !== 'صفوف أخرى' && year.includes(k.replace('الصف ', ''))) {
          matchedKey = k;
          break;
        }
      }
      gradesMap[matchedKey].total += 1;
      if (st.status === 'active' || st.status === 'approved' || !st.status) {
        gradesMap[matchedKey].active += 1;
      }
    });

    return Object.entries(gradesMap).map(([grade, data]) => ({
      name: grade.replace('الصف ', ''),
      fullName: grade,
      'إجمالي الطلاب': data.total,
      'الطلاب النشطين': data.active,
    }));
  }, [registeredStudents]);

  // User Status Breakdown (Pie)
  const userStatusPieData = useMemo(() => {
    return [
      { name: 'طلاب مفعلين', value: activeStudents.length, color: STATUS_COLORS.active },
      { name: 'قيد المراجعة', value: pendingStudents.length, color: STATUS_COLORS.pending },
    ].filter((item) => item.value > 0);
  }, [activeStudents, pendingStudents]);

  // --- 2. Courses Calculations ---
  const activeCourses = useMemo(() => {
    return courses.filter((c) => c.isPublished);
  }, [courses]);

  const freeCourses = useMemo(() => {
    return activeCourses.filter((c) => !c.price || Number(c.price) === 0);
  }, [activeCourses]);

  const paidCourses = useMemo(() => {
    return activeCourses.filter((c) => Number(c.price) > 0);
  }, [activeCourses]);

  const totalLessonsCount = useMemo(() => {
    return courses.reduce((sum, c) => sum + (c.lessons?.length || 0), 0);
  }, [courses]);

  const totalExamsCount = useMemo(() => {
    return courses.reduce(
      (sum, c) =>
        sum +
        (c.exams?.length || 0) +
        (c.lessons?.reduce((lSum, l) => lSum + (l.exams?.length || 0), 0) || 0),
      0
    );
  }, [courses]);

  // Courses by Subject Distribution
  const courseSubjectData = useMemo(() => {
    const map: Record<string, { count: number; lessons: number; exams: number }> = {};
    activeCourses.forEach((c) => {
      const sub = c.subject || 'مادة عامة';
      if (!map[sub]) map[sub] = { count: 0, lessons: 0, exams: 0 };
      map[sub].count += 1;
      map[sub].lessons += c.lessons?.length || 0;
      map[sub].exams += (c.exams?.length || 0) + (c.lessons?.reduce((s, l) => s + (l.exams?.length || 0), 0) || 0);
    });

    return Object.entries(map)
      .map(([subject, data]) => ({
        subject,
        'عدد الكورسات': data.count,
        'إجمالي الدروس': data.lessons,
        'إجمالي الامتحانات': data.exams,
      }))
      .sort((a, b) => b['عدد الكورسات'] - a['عدد الكورسات'])
      .slice(0, 7);
  }, [activeCourses]);

  // Course Pricing Type (Pie)
  const coursePricingPieData = useMemo(() => {
    return [
      { name: 'كورسات مجانية', value: freeCourses.length, color: '#10b981' },
      { name: 'كورسات باشتراك (مدفوعة)', value: paidCourses.length, color: '#6366f1' },
      { name: 'مسودات غير منشورة', value: courses.length - activeCourses.length, color: '#94a3b8' },
    ].filter((item) => item.value > 0);
  }, [freeCourses, paidCourses, courses, activeCourses]);

  return (
    <div className="space-y-8 animate-fadeIn" dir="rtl">
      {/* Top Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 rounded-[32px] border border-indigo-500/20 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/20 text-indigo-300 rounded-full text-xs font-black border border-indigo-500/30">
              <Activity className="w-3.5 h-3.5 text-indigo-400" />
              <span>لوحة التحليلات والإحصائيات الحية للدفعة المعتمدة</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white flex items-center gap-3">
              <span>إحصائيات المنصة والأداء العام</span>
              <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                تحديث فوري
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              متابعة دقيقة لنمو قاعدة الطلاب، وتوزيع الكورسات والامتحانات المفعلة على المنصة.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onNavigateTab && (
              <>
                <button
                  onClick={() => onNavigateTab('students')}
                  className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-black transition-all flex items-center gap-1.5 border border-white/10"
                >
                  <Users className="w-3.5 h-3.5 text-indigo-300" />
                  <span>إدارة الطلاب</span>
                </button>
                <button
                  onClick={() => onNavigateTab('courses')}
                  className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-black transition-all flex items-center gap-1.5 border border-white/10"
                >
                  <BookOpen className="w-3.5 h-3.5 text-emerald-300" />
                  <span>إدارة الكورسات</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* PRIMARY KPI CARDS */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* KPI 1: عدد الطلاب المسجلين */}
        <div className="bg-white border-2 border-indigo-100 hover:border-indigo-300 rounded-[28px] p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-50 rounded-bl-full -z-0 transition-transform group-hover:scale-110" />

          <div className="relative z-10 space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center font-black">
                <Users className="w-6 h-6" />
              </div>
              <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                قاعدة الطلاب
              </span>
            </div>

            <div>
              <div className="text-3xl sm:text-4xl font-black text-slate-900 font-mono tracking-tight">
                {registeredStudents.length.toLocaleString('ar-EG')}
              </div>
              <h3 className="text-sm font-black text-slate-700 mt-1">
                إجمالي الطلاب المسجلين
              </h3>
            </div>

            {/* Sub-breakdown */}
            <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
              <div className="bg-emerald-50/80 p-2.5 rounded-xl border border-emerald-100">
                <div className="text-[10px] font-bold text-emerald-800">حسابات نشطة ومفعلة</div>
                <div className="text-base font-black text-emerald-700 font-mono mt-0.5">
                  {activeStudents.length.toLocaleString('ar-EG')}
                </div>
              </div>
              <div className="bg-amber-50/80 p-2.5 rounded-xl border border-amber-100">
                <div className="text-[10px] font-bold text-amber-800">قيد المراجعة</div>
                <div className="text-base font-black text-amber-700 font-mono mt-0.5">
                  {pendingStudents.length.toLocaleString('ar-EG')}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* KPI 2: إجمالي الكورسات المفعلة */}
        <div className="bg-white border-2 border-emerald-100 hover:border-emerald-300 rounded-[28px] p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-50 rounded-bl-full -z-0 transition-transform group-hover:scale-110" />

          <div className="relative z-10 space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center font-black">
                <BookOpen className="w-6 h-6" />
              </div>
              <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                المناهج المعتمدة
              </span>
            </div>

            <div>
              <div className="text-3xl sm:text-4xl font-black text-slate-900 font-mono tracking-tight">
                {activeCourses.length.toLocaleString('ar-EG')}
              </div>
              <h3 className="text-sm font-black text-slate-700 mt-1">
                إجمالي الكورسات المفعلة (المنشورة)
              </h3>
            </div>

            {/* Sub-breakdown */}
            <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
              <div className="bg-indigo-50/80 p-2.5 rounded-xl border border-indigo-100">
                <div className="text-[10px] font-bold text-indigo-800">كورسات مجانية / اشتراك</div>
                <div className="text-base font-black text-indigo-700 font-mono mt-0.5">
                  {freeCourses.length} / {paidCourses.length}
                </div>
              </div>
              <div className="bg-slate-100 p-2.5 rounded-xl border border-slate-200">
                <div className="text-[10px] font-bold text-slate-700">امتحانات تسلسلية</div>
                <div className="text-base font-black text-slate-900 font-mono mt-0.5">
                  {totalExamsCount.toLocaleString('ar-EG')}
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* RECHARTS SECTION 2: STUDENTS BY GRADE & COURSES BY SUBJECT (2 CHARTS) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart A: توزيع الطلاب حسب المراحل الدراسية */}
        <div className="bg-white border border-slate-200 rounded-[32px] p-6 sm:p-7 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                <GraduationCap className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-base font-black text-slate-900">
                  توزيع الطلاب حسب المراحل الدراسية
                </h3>
                <p className="text-[11px] text-slate-500">إجمالي المسجلين والنشطين بكل صف دراسي</p>
              </div>
            </div>
            <span className="text-xs font-black font-mono text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-xl">
              {registeredStudents.length} طالب
            </span>
          </div>

          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={gradeDistribution}
                margin={{ top: 15, right: 15, left: -10, bottom: 25 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#64748b', fontSize: 10, fontWeight: 700 }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 10 }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <Tooltip content={<CustomAnalyticsTooltip />} />
                <Legend wrapperStyle={{ paddingTop: '8px', fontSize: '11px', fontWeight: 700 }} />
                <Bar
                  dataKey="إجمالي الطلاب"
                  fill="#6366f1"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={32}
                />
                <Bar
                  dataKey="الطلاب النشطين"
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart B: الكورسات المفعلة حسب المواد الدراسية */}
        <div className="bg-white border border-slate-200 rounded-[32px] p-6 sm:p-7 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <BookOpen className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-base font-black text-slate-900">
                  الكورسات والمحتوى حسب المادة
                </h3>
                <p className="text-[11px] text-slate-500">حجم الدروس والامتحانات المتوفرة بكل مادة</p>
              </div>
            </div>
            <span className="text-xs font-black font-mono text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-xl">
              {activeCourses.length} كورس مفعل
            </span>
          </div>

          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={courseSubjectData}
                margin={{ top: 15, right: 15, left: -10, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis
                  dataKey="subject"
                  tick={{ fill: '#64748b', fontSize: 11, fontWeight: 700 }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 10 }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <Tooltip content={<CustomAnalyticsTooltip />} />
                <Legend wrapperStyle={{ paddingTop: '8px', fontSize: '11px', fontWeight: 700 }} />
                <Bar
                  dataKey="عدد الكورسات"
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="إجمالي الدروس"
                  fill="#6366f1"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="إجمالي الامتحانات"
                  fill="#f59e0b"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* RECHARTS SECTION 3: PIE CHARTS (حالة الحسابات + تصنيف الكورسات) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Pie 1: حالة الحسابات */}
        <div className="bg-white border border-slate-200 rounded-[32px] p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-600" />
              <span>توزيع حالة حسابات المنصة</span>
            </h4>
            <span className="text-[11px] font-bold text-slate-500">
              إجمالي {students.length} مستخدم
            </span>
          </div>

          <div className="h-60 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={userStatusPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {userStatusPieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomAnalyticsTooltip />} />
                <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 text-center text-xs">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-100">
              <div className="font-black text-base font-mono">{activeStudents.length}</div>
              <div className="text-[10px] font-bold">مفعلين</div>
            </div>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-100">
              <div className="font-black text-base font-mono">{pendingStudents.length}</div>
              <div className="text-[10px] font-bold">قيد المراجعة</div>
            </div>
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-100">
              <div className="font-black text-base font-mono">{totalTeachers}</div>
              <div className="text-[10px] font-bold">معلمون</div>
            </div>
          </div>
        </div>

        {/* Pie 2: تصنيف الكورسات */}
        <div className="bg-white border border-slate-200 rounded-[32px] p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-600" />
              <span>تصنيف وحالة الكورسات</span>
            </h4>
            <span className="text-[11px] font-bold text-slate-500">
              إجمالي {courses.length} كورس
            </span>
          </div>

          <div className="h-60 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={coursePricingPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {coursePricingPieData.map((entry, index) => (
                    <Cell key={`cell-course-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomAnalyticsTooltip />} />
                <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 text-center text-xs">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-100">
              <div className="font-black text-base font-mono">{freeCourses.length}</div>
              <div className="text-[10px] font-bold">مجانية</div>
            </div>
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-100">
              <div className="font-black text-base font-mono">{paidCourses.length}</div>
              <div className="text-[10px] font-bold">مدفوعة</div>
            </div>
            <div className="p-2 rounded-xl bg-slate-100 text-slate-700 border border-slate-200">
              <div className="font-black text-base font-mono">{courses.length - activeCourses.length}</div>
              <div className="text-[10px] font-bold">مسودات</div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};
