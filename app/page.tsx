'use client'
import React, { useState, useEffect, useRef } from 'react';

const LEVELS = ['ปวช', 'ปวส', 'ป.ตรี'];

const TABS = [
  { id: 'students', label: 'นักเรียน', icon: 'i-group' },
  { id: 'subjects', label: 'วิชา', icon: 'i-book' },
  { id: 'assignments', label: 'งาน', icon: 'i-task' },
  { id: 'scores', label: 'คะแนน', icon: 'i-grade' },
  { id: 'reports', label: 'รายงาน', icon: 'i-print' },
];

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

function Footer() {
  return (
    <footer className="footer">
      <p>ผู้พัฒนาระบบ <strong>ครูณัฐกฤษฏ์ จันทร์รุ่งเรือง</strong></p>
      <p>ครูประจำสาขาวิชาดิจิทัลกราฟิก ศิลปกรรมและเศรษฐกิจสร้างสรรค์</p>
      <p>วิทยาลัยอาชีวศึกษานครปฐม</p>
    </footer>
  );
}

function LevelSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <Field label="ระดับชั้น">
      <select required value={value} onChange={e => onChange(e.target.value)}>
        <option value="">เลือกระดับชั้น</option>
        {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
      </select>
    </Field>
  );
}

function SubjectSelect({ value, onChange, items, disabled }: { value: string; onChange: (v: string) => void; items: any[]; disabled: boolean }) {
  return (
    <Field label="รายวิชา">
      <select required value={value} disabled={disabled} onChange={e => onChange(e.target.value)}>
        <option value="">{disabled ? 'เลือกระดับชั้นก่อน' : 'เลือกรายวิชา'}</option>
        {items.map((s: any, i: number) => <option key={i} value={s.Subject}>{s.Subject}</option>)}
      </select>
    </Field>
  );
}

// กล่องให้คะแนน: พิมพ์เองหรือแตะตัวเลข แล้วแปลงเป็นคะแนนเก็บ
function ScorePicker({ title, maxScore, raw, rawMaxText, onRaw, onRawMax }: { title: string; maxScore: number; raw: string; rawMaxText: string; onRaw: (v: string) => void; onRawMax: (v: string) => void }) {
  const rawMax = Number(rawMaxText || maxScore);
  const isScaled = rawMax !== maxScore;
  const btnCount = Math.max(0, Math.min(Math.floor(rawMax) || 0, 50));
  return (
    <div className="picker">
      <h4>{title}</h4>
      <p className="muted">คะแนนเก็บ {maxScore}</p>
      <div className="picker-inputs">
        <Field label="ได้"><input type="number" step="any" inputMode="decimal" value={raw} onChange={e => onRaw(e.target.value)} /></Field>
        <span aria-hidden="true">/</span>
        <Field label="เต็มตอนตรวจ"><input type="number" step="any" inputMode="decimal" value={rawMaxText || String(maxScore)} onChange={e => onRawMax(e.target.value)} /></Field>
      </div>
      {isScaled && raw && (
        <p className="badge badge-ok">บันทึกเป็น {Number(((Number(raw) / (rawMax || 1)) * maxScore).toFixed(2))} / {maxScore} คะแนน</p>
      )}
      <div className="picker-chips">
        {[...Array(btnCount + 1).keys()].map(val => (
          <button key={val} type="button" aria-pressed={raw === String(val)} onClick={() => onRaw(String(val))} className="chip">{val}</button>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const EXAM_API_URL = 'https://script.google.com/macros/s/AKfycbwLh53iiYjMuFX_QYPAI92w7P2ZoWQ8mSixp-3mll9YOmcJa75e2V0pP9iRaafI1B6oVg/exec'; // ระบบข้อสอบ: ใช้อ่านที่มาของคะแนน
  const API_URL = "https://script.google.com/macros/s/AKfycbwigSuwpf6tU5EOQr6o2Nqk4Di9-WfUNtq69Zhsi2LK-8E7C1MNxBTAQJL63bCignv65A/exec"; 

  const [isDarkMode, setIsDarkMode] = useState(false);
  const [appMode, setAppMode] = useState('student'); 
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [teacherName, setTeacherName] = useState('');
  const [loginData, setLoginData] = useState({ username: '', password: '' });
  
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  const [activeTab, setActiveTab] = useState('scores');
  
  const [students, setStudents] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [scores, setScores] = useState<any[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchedStudent, setSearchedStudent] = useState<any>(null);
  const [studentScores, setStudentScores] = useState<any[]>([]);

  const [studentForm, setStudentForm] = useState({ studentId: '', name: '', classLevel: '' });
  const [subjectForm, setSubjectForm] = useState({ classLevel: '', subject: '' });
  const [assignmentForm, setAssignmentForm] = useState({ classLevel: '', subject: '', workName: '', maxScore: '' });
  
  const [scoreForm, setScoreForm] = useState({ classLevel: '', studentId: '', name: '', subject: '' });
  const [multiScores, setMultiScores] = useState<Record<string, string>>({}); 
  const [rawMaxScores, setRawMaxScores] = useState<Record<string, string>>({}); 

  const [scoreMode, setScoreMode] = useState<'individual' | 'group'>('individual');
  const [groupScoreForm, setGroupScoreForm] = useState({ classLevel: '', subject: '', workName: '', score: '' });
  const [groupRawMaxScore, setGroupRawMaxScore] = useState('');
  const [selectedStudents, setSelectedStudents] = useState<any[]>([]);

  const [reportForm, setReportForm] = useState({ classLevel: '', subject: '', workName: '' });

  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  const [netSpeed, setNetSpeed] = useState<number | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(true);

  const getGrade = (score: number) => {
    if (score >= 80) return '4';
    if (score >= 75) return '3.5';
    if (score >= 70) return '3';
    if (score >= 65) return '2.5';
    if (score >= 60) return '2';
    if (score >= 55) return '1.5';
    if (score >= 50) return '1';
    return '0';
  };

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const updateOnlineStatus = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);

    const connection = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
    if (connection) {
      setNetSpeed(connection.downlink);
      const updateSpeed = () => setNetSpeed(connection.downlink);
      connection.addEventListener('change', updateSpeed);
      return () => {
        connection.removeEventListener('change', updateSpeed);
        window.removeEventListener('online', updateOnlineStatus);
        window.removeEventListener('offline', updateOnlineStatus);
      }
    }
    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    }
  }, []);

  useEffect(() => {
    if (scoreMode === 'individual' && scoreForm.studentId && scoreForm.subject) {
      const works = assignments.filter(a => a.Subject === scoreForm.subject && a.ClassLevel === scoreForm.classLevel && a.TeacherName === teacherName);
      const initialScores: Record<string, string> = {};
      const initialRawMax: Record<string, string> = {};
      
      works.forEach(w => {
        const existing = scores.find(sc => 
          String(sc.StudentID) === String(scoreForm.studentId) && 
          sc.Subject === scoreForm.subject && 
          sc.WorkName === w.WorkName &&
          sc.TeacherName === teacherName
        );
        initialScores[w.WorkName] = existing ? String(existing.Score) : '';
        initialRawMax[w.WorkName] = w.MaxScore ? String(w.MaxScore) : '10'; 
      });
      setMultiScores(initialScores);
      setRawMaxScores(initialRawMax);
    } else {
      setMultiScores({});
      setRawMaxScores({});
    }
  }, [scoreForm.studentId, scoreForm.subject, scoreForm.classLevel, scores, teacherName, assignments, scoreMode]);

  useEffect(() => {
    fetchAllData();
    const savedName = sessionStorage.getItem('teacherName');
    if (savedName) {
      setIsLoggedIn(true);
      setTeacherName(savedName);
      setAppMode('teacher');
    }
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') setIsDarkMode(true);
  }, []);

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
    localStorage.setItem('theme', !isDarkMode ? 'dark' : 'light');
  };

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ show: true, message: msg, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3000);
  };

  // รายการคะแนนที่ระบบข้อสอบโอนมา ใช้บอกที่มาของคะแนน (null = อ่านไม่ได้ จึงไม่แสดงป้าย)
  const [transferred, setTransferred] = useState<Map<string, { score: number; at: string }> | null>(null);
  const sourceKey = (...v: any[]) => v.map(x => String(x ?? '').replace(/\s+/g, '').toLowerCase()).join('|');

  const fetchTransferred = async () => {
    try {
      const data = await (await fetch(EXAM_API_URL + '?action=getTransferred')).json();
      if (data.status !== 'success') throw new Error(data.message);
      setTransferred(new Map(data.data.map((r: any[]) => [sourceKey(r[0], r[2], r[3], r[4]), { score: Number(r[5]), at: String(r[6] || '') }])));
    } catch (error) {
      console.warn('อ่านที่มาของคะแนนไม่ได้:', error);
      setTransferred(null);
    }
  };

  const sourceBadge = (row: any) => {
    if (!transferred) return null;
    const t = transferred.get(sourceKey(row.StudentID, row.Subject, row.WorkName, row.TeacherName));
    if (!t) return <span className="badge i-edit">ครูบันทึกเอง</span>;
    if (Number(row.Score) === t.score) return <span className="badge badge-ok i-quiz" title={t.at ? `โอนเมื่อ ${t.at}` : undefined}>จากระบบข้อสอบ</span>;
    return <span className="badge badge-warn i-edit">ครูแก้ไข (ผลสอบ {t.score})</span>;
  };

  const fetchAllData = async () => {
    setLoading(true);
    fetchTransferred();
    try {
      const res = await fetch(API_URL);
      const data = await res.json();
      setScores(data.scores || []);
      setStudents(data.students || []);
      setSubjects(data.subjects || []);
      setAssignments(data.assignments || []);
      return data;
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e: any) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    // โหลดใหม่ทุกครั้งที่ค้นหา เพื่อให้เห็นคะแนนที่เพิ่งเข้า ถ้าโหลดไม่ได้ใช้ข้อมูลเดิม
    const data = await fetchAllData();
    const id = searchQuery.trim();
    const foundStudent = (data?.students || students).find((s: any) => String(s.StudentID) === id);
    setSearchedStudent(foundStudent || null);
    setStudentScores(foundStudent ? (data?.scores || scores).filter((sc: any) => String(sc.StudentID) === id) : []);
    if (!foundStudent) alert("ไม่พบข้อมูลนักเรียน กรุณาตรวจสอบรหัสอีกครั้ง");
  };

  const handleLoginSubmit = async (e: any) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({ action: "login", ...loginData }),
        headers: { "Content-Type": "text/plain;charset=utf-8" }
      });
      const result = await res.json();
      if (result.status === "success") {
        setIsLoggedIn(true);
        setTeacherName(result.teacherName);
        sessionStorage.setItem('teacherName', result.teacherName);
        setAppMode('teacher');
      } else {
        setErrorMsg(result.message);
      }
    } catch (error) {
      setErrorMsg("ไม่สามารถเชื่อมต่อฐานข้อมูลได้");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('teacherName');
    setIsLoggedIn(false);
    setTeacherName('');
    setLoginData({ username: '', password: '' });
    setAppMode('student');
  };

  const submitData = async (action: string, payload: any, resetForm: Function) => {
    setLoading(true);
    try {
      await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({ action, ...payload, teacherName }),
        headers: { "Content-Type": "text/plain;charset=utf-8" }
      });
      if (resetForm) resetForm();
      await fetchAllData(); 
      showToast('บันทึกข้อมูลเรียบร้อยแล้ว!', 'success');
    } catch (error) {
      showToast('เกิดข้อผิดพลาดในการบันทึกข้อมูล', 'error');
      setLoading(false); 
    }
  };

  const submitMultipleScores = async (e: any) => {
    e.preventDefault();
    setLoading(true);
    
    const scoresArray = Object.keys(multiScores).map(workName => {
      const rawValStr = multiScores[workName];
      if (rawValStr === "") return null;
      
      const w = filteredWorks.find(wx => wx.WorkName === workName);
      const maxScore = Number(w?.MaxScore || 10);
      const rawMax = Number(rawMaxScores[workName] || maxScore);
      const rawVal = Number(rawValStr);
      
      const finalScore = rawMax > 0 ? Number(((rawVal / rawMax) * maxScore).toFixed(2)) : rawVal;
      
      return { workName, score: String(finalScore) };
    }).filter(item => item !== null);

    if(scoresArray.length === 0) { showToast('กรุณากรอกคะแนนอย่างน้อย 1 ชิ้นงาน', 'error'); setLoading(false); return; }

    try {
      await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({ action: "addMultipleScores", classLevel: scoreForm.classLevel, studentId: scoreForm.studentId, name: scoreForm.name, subject: scoreForm.subject, scores: scoresArray, teacherName }),
        headers: { "Content-Type": "text/plain;charset=utf-8" }
      });
      await fetchAllData(); 
      showToast('บันทึกและแปลงคะแนนเสร็จสิ้น! ✨', 'success');
      setScoreForm(prev => ({...prev, studentId: '', name: ''}));
    } catch (error) { showToast('เกิดข้อผิดพลาดในการบันทึกคะแนน', 'error'); setLoading(false); }
  };

  const submitGroupScores = async (e: any) => {
    e.preventDefault();
    if (selectedStudents.length === 0) { showToast('กรุณาเลือกนักเรียนอย่างน้อย 1 คน', 'error'); return; }
    if (!groupScoreForm.score) { showToast('กรุณากรอกคะแนน', 'error'); return; }
    
    setLoading(true);
    
    const w = groupWorks.find(gw => gw.WorkName === groupScoreForm.workName);
    const maxScore = Number(w?.MaxScore || 10);
    const rawMax = Number(groupRawMaxScore || maxScore);
    const rawVal = Number(groupScoreForm.score);
    const finalScore = rawMax > 0 ? Number(((rawVal / rawMax) * maxScore).toFixed(2)) : rawVal;

    try {
      await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({ 
          action: "addGroupScores", 
          classLevel: groupScoreForm.classLevel, 
          subject: groupScoreForm.subject, 
          workName: groupScoreForm.workName, 
          score: String(finalScore), 
          students: selectedStudents.map(s => ({ id: s.StudentID, name: s.Name })), 
          teacherName 
        }),
        headers: { "Content-Type": "text/plain;charset=utf-8" }
      });
      await fetchAllData(); 
      showToast('บันทึกและแปลงคะแนนกลุ่มเสร็จสิ้น! ✨', 'success');
      setSelectedStudents([]); 
      setGroupScoreForm(prev => ({...prev, score: ''})); 
    } catch (error) { showToast('เกิดข้อผิดพลาดในการบันทึกคะแนน', 'error'); } 
    finally { setLoading(false); }
  };

  const handleDeleteStudent = async (studentId: string, studentName: string) => {
    if (window.confirm(`คุณต้องการลบข้อมูลนักเรียน:\n"${studentName}" (รหัส: ${studentId})\nใช่หรือไม่?`)) {
      setLoading(true);
      try {
        await fetch(API_URL, { method: "POST", body: JSON.stringify({ action: "deleteStudent", studentId: studentId }), headers: { "Content-Type": "text/plain;charset=utf-8" } });
        await fetchAllData(); showToast('ลบข้อมูลเรียบร้อย', 'success');
      } catch (error) { showToast('เกิดข้อผิดพลาด', 'error'); setLoading(false); }
    }
  };

  const handleDeleteSubject = async (classLevel: string, subject: string) => {
    if (window.confirm(`⚠️ คำเตือน: คุณต้องการลบรายวิชา "${subject}" ใช่หรือไม่?\n\nการลบจะทำให้ "ชิ้นงาน" และ "คะแนน" ในวิชานี้ของคุณหายไปทั้งหมด`)) {
      setLoading(true);
      try {
        await fetch(API_URL, { method: "POST", body: JSON.stringify({ action: "deleteSubject", classLevel, subject, teacherName }), headers: { "Content-Type": "text/plain;charset=utf-8" } });
        await fetchAllData(); showToast('ลบข้อมูลเรียบร้อย', 'success');
      } catch (error) { showToast('เกิดข้อผิดพลาด', 'error'); setLoading(false); }
    }
  };

  const handleDeleteAssignment = async (classLevel: string, subject: string, workName: string) => {
    if (window.confirm(`⚠️ คำเตือน: คุณต้องการลบชิ้นงาน "${workName}" วิชา "${subject}" ใช่หรือไม่?`)) {
      setLoading(true);
      try {
        await fetch(API_URL, { method: "POST", body: JSON.stringify({ action: "deleteAssignment", classLevel, subject, workName, teacherName }), headers: { "Content-Type": "text/plain;charset=utf-8" } });
        await fetchAllData(); showToast('ลบข้อมูลเรียบร้อย', 'success');
      } catch (error) { showToast('เกิดข้อผิดพลาด', 'error'); setLoading(false); }
    }
  };

  // --- [อัปเดต] ฟังก์ชันแก้ไขข้อมูลชิ้นงาน (แก้ได้ทั้งชื่อ และ คะแนนเต็ม) ---
  const handleEditAssignment = async (classLevel: string, subject: string, oldWorkName: string, oldMaxScore: string) => {
    // 1. หน้าต่างถามชื่อชิ้นงานใหม่
    const newWorkName = window.prompt(`[ขั้นตอน 1/2] แก้ไข "ชื่อชิ้นงาน" :`, oldWorkName);
    if (newWorkName === null) return; // กดยกเลิก
    
    // 2. หน้าต่างถามคะแนนเก็บ (คะแนนเต็ม) ใหม่
    const currentMax = oldMaxScore || "10";
    const newMaxScore = window.prompt(`[ขั้นตอน 2/2] แก้ไข "คะแนนเก็บ" (คะแนนเต็ม) ของชิ้นงาน ${newWorkName.trim() || oldWorkName} :`, currentMax);
    if (newMaxScore === null) return; // กดยกเลิก

    if (newWorkName.trim() !== "" && newMaxScore.trim() !== "") {
      setLoading(true);
      try {
        await fetch(API_URL, {
          method: "POST",
          body: JSON.stringify({ 
            action: "editAssignment", 
            classLevel, 
            subject, 
            oldWorkName, 
            newWorkName: newWorkName.trim(), 
            newMaxScore: newMaxScore.trim(), 
            teacherName 
          }),
          headers: { "Content-Type": "text/plain;charset=utf-8" }
        });
        await fetchAllData(); 
        showToast('อัปเดตชิ้นงานและคะแนนเก็บเรียบร้อยแล้ว', 'success');
      } catch (error) { 
        showToast('เกิดข้อผิดพลาดในการแก้ไขข้อมูล', 'error'); 
        setLoading(false); 
      }
    }
  };

  const handleDeleteScore = async (studentId: string, studentName: string, subject: string, workName: string) => {
    if (window.confirm(`คุณต้องการยกเลิกคะแนนของ:\n${studentName}\nชิ้นงาน "${workName}" วิชา "${subject}"\nใช่หรือไม่?`)) {
      setLoading(true);
      try {
        await fetch(API_URL, { method: "POST", body: JSON.stringify({ action: "deleteScore", studentId, subject, workName, teacherName }), headers: { "Content-Type": "text/plain;charset=utf-8" } });
        await fetchAllData(); showToast('ลบข้อมูลเรียบร้อย', 'success');
      } catch (error) { showToast('เกิดข้อผิดพลาด', 'error'); setLoading(false); }
    }
  };

  const handlePrintReport = (e: any) => {
    e.preventDefault();
    const subjectWorks = myAssignments.filter(a => a.ClassLevel === reportForm.classLevel && a.Subject === reportForm.subject);
    const enrolledStudentIds = new Set(
      myScores.filter(sc => sc.Subject === reportForm.subject && sc.ClassLevel === reportForm.classLevel).map(sc => String(sc.StudentID))
    );

    let subjectStudents = students.filter(s => s.ClassLevel === reportForm.classLevel && enrolledStudentIds.has(String(s.StudentID)));
    subjectStudents.sort((a, b) => String(a.StudentID).localeCompare(String(b.StudentID)));

    if (subjectStudents.length === 0) {
      alert("ไม่พบรายชื่อนักเรียนในวิชานี้ (กรุณากรอกคะแนนอย่างน้อย 1 ชิ้นงานเพื่อดึงรายชื่อ)");
      return;
    }

    let printWindow = window.open('', '_blank');
    if (!printWindow) { alert("กรุณาอนุญาต Pop-up เพื่อดูรายงาน"); return; }

    let html = `
      <!DOCTYPE html>
      <html lang="th">
      <head>
        <meta charset="UTF-8">
        <title>รายงานคะแนน - ${reportForm.subject}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Sarabun:wght@400;600&display=swap');
          body { font-family: 'Sarabun', sans-serif; padding: 20px; color: #333; }
          .header { text-align: center; margin-bottom: 20px; }
          .logo { height: 60px; margin-bottom: 10px; object-fit: contain; }
          .header h2 { margin: 0; font-size: 24px; }
          .header p { margin: 5px 0; font-size: 16px; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 14px; }
          th, td { border: 1px solid #000; padding: 6px 10px; text-align: center; }
          th { background-color: #f5f5f5; font-weight: 600; }
          .text-left { text-align: left; }
          .total-col { font-weight: 600; }
          .grade-col { font-weight: 600; color: #1e3a8a; }
          @media print { @page { margin: 1cm; } body { padding: 0; } }
        </style>
      </head>
      <body>
        <div class="header">
          <img src="/logo.png" alt="Logo" class="logo" onerror="this.style.display='none'" />
          <h2>รายงานสรุปผลคะแนนนักเรียน</h2>
          <p>ระดับชั้น: <b>${reportForm.classLevel}</b> | รายวิชา: <b>${reportForm.subject}</b></p>
          <p>ผู้สอน: ${teacherName}</p>
        </div>
        <table>
          <thead>
            <tr>
              <th>ลำดับ</th>
              <th>รหัสนักเรียน</th>
              <th class="text-left">ชื่อ-นามสกุล</th>
              ${subjectWorks.map((w: any) => `<th>${w.WorkName}</th>`).join('')}
              <th class="total-col">รวม</th>
              <th class="grade-col">เกรด</th>
            </tr>
          </thead>
          <tbody>
            ${subjectStudents.map((student: any, idx: number) => {
              let totalScore = 0;
              let scoresHtml = subjectWorks.map((w: any) => {
                const s = myScores.find(sc => String(sc.StudentID) === String(student.StudentID) && sc.Subject === reportForm.subject && sc.WorkName === w.WorkName);
                const scoreVal = s ? Number(s.Score) : 0;
                totalScore += scoreVal;
                return `<td>${s ? s.Score : '-'}</td>`;
              }).join('');
              
              const grade = getGrade(totalScore);

              return `
                <tr>
                  <td>${idx + 1}</td>
                  <td>${student.StudentID}</td>
                  <td class="text-left">${student.Name}</td>
                  ${scoresHtml}
                  <td class="total-col">${totalScore}</td>
                  <td class="grade-col">${grade}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
        <script>window.onload = function() { window.print(); }</script>
      </body>
      </html>
    `;
    printWindow.document.write(html);
    printWindow.document.close();
  };

  const handlePrintMissingWork = () => {
    if (!reportForm.classLevel || !reportForm.subject) {
      alert("กรุณาเลือกระดับชั้นและรายวิชา"); return;
    }

    const subjectWorks = myAssignments.filter(a => a.ClassLevel === reportForm.classLevel && a.Subject === reportForm.subject);
    const enrolledStudentIds = new Set(
      myScores.filter(sc => sc.Subject === reportForm.subject && sc.ClassLevel === reportForm.classLevel).map(sc => String(sc.StudentID))
    );

    let subjectStudents = students.filter(s => s.ClassLevel === reportForm.classLevel && enrolledStudentIds.has(String(s.StudentID)));
    subjectStudents.sort((a, b) => String(a.StudentID).localeCompare(String(b.StudentID)));

    if (subjectStudents.length === 0) { alert("ไม่พบรายชื่อนักเรียนในวิชานี้"); return; }

    const missingData = subjectStudents.map(student => {
      const studentScores = myScores.filter(sc => String(sc.StudentID) === String(student.StudentID) && sc.Subject === reportForm.subject);
      const submittedWorkNames = new Set(studentScores.map(sc => sc.WorkName));
      const missingWorks = subjectWorks.filter(w => !submittedWorkNames.has(w.WorkName));
      return { ...student, missingWorks };
    }).filter(student => student.missingWorks.length > 0);

    let printWindow = window.open('', '_blank');
    if (!printWindow) { alert("กรุณาอนุญาต Pop-up เพื่อดูรายงาน"); return; }

    let html = `
      <!DOCTYPE html>
      <html lang="th">
      <head>
        <meta charset="UTF-8">
        <title>รายงานค้างส่งงานรวม - ${reportForm.subject}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Sarabun:wght@400;600&display=swap');
          body { font-family: 'Sarabun', sans-serif; padding: 20px; color: #333; }
          .header { text-align: center; margin-bottom: 20px; }
          .logo { height: 60px; margin-bottom: 10px; object-fit: contain; }
          .header h2 { margin: 0; font-size: 24px; color: #d97706; }
          .header p { margin: 5px 0; font-size: 16px; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 14px; }
          th, td { border: 1px solid #000; padding: 10px; text-align: center; vertical-align: top; }
          th { background-color: #fff7ed; font-weight: 600; color: #9a3412; }
          .text-left { text-align: left; }
          .missing-list { color: #c2410c; font-weight: 600; margin: 0; padding-left: 20px; text-align: left; }
          @media print { @page { margin: 1cm; } body { padding: 0; } }
        </style>
      </head>
      <body>
        <div class="header">
          <img src="/logo.png" alt="Logo" class="logo" onerror="this.style.display='none'" />
          <h2>รายงานสรุปรายชื่อนักเรียนค้างส่งงาน (รวมทุกชิ้น)</h2>
          <p>ระดับชั้น: <b>${reportForm.classLevel}</b> | รายวิชา: <b>${reportForm.subject}</b></p>
          <p>ผู้สอน: ${teacherName}</p>
        </div>
        <table>
          <thead>
            <tr>
              <th width="10%">ลำดับ</th>
              <th width="20%">รหัสนักเรียน</th>
              <th width="30%" class="text-left">ชื่อ-นามสกุล</th>
              <th width="40%" class="text-left">ชิ้นงานที่ยังไม่ได้ส่ง</th>
            </tr>
          </thead>
          <tbody>
            ${missingData.length > 0 ? missingData.map((s, idx) => `
              <tr>
                <td>${idx + 1}</td>
                <td>${s.StudentID}</td>
                <td class="text-left">${s.Name}</td>
                <td>
                  <ul class="missing-list">
                    ${s.missingWorks.map((w: any) => `<li>${w.WorkName}</li>`).join('')}
                  </ul>
                </td>
              </tr>
            `).join('') : `<tr><td colspan="4" style="padding: 30px; font-size: 16px; color: #166534;">🎉 ยอดเยี่ยม! นักเรียนทุกคนส่งงานครบถ้วน 🎉</td></tr>`}
          </tbody>
        </table>
        <script>window.onload = function() { window.print(); }</script>
      </body>
      </html>
    `;
    printWindow.document.write(html);
    printWindow.document.close();
  };

  const handlePrintSpecificMissingWork = () => {
    if (!reportForm.classLevel || !reportForm.subject || !reportForm.workName) {
      alert("กรุณาเลือกระดับชั้น รายวิชา และชิ้นงาน"); return;
    }

    const enrolledStudentIds = new Set(
      myScores.filter(sc => sc.Subject === reportForm.subject && sc.ClassLevel === reportForm.classLevel).map(sc => String(sc.StudentID))
    );

    let subjectStudents = students.filter(s => s.ClassLevel === reportForm.classLevel && enrolledStudentIds.has(String(s.StudentID)));
    subjectStudents.sort((a, b) => String(a.StudentID).localeCompare(String(b.StudentID)));

    if (subjectStudents.length === 0) { alert("ไม่พบรายชื่อนักเรียนในวิชานี้"); return; }

    const missingData = subjectStudents.filter(student => {
      const hasScore = myScores.some(sc => String(sc.StudentID) === String(student.StudentID) && sc.Subject === reportForm.subject && sc.WorkName === reportForm.workName);
      return !hasScore;
    });

    let printWindow = window.open('', '_blank');
    if (!printWindow) { alert("กรุณาอนุญาต Pop-up เพื่อดูรายงาน"); return; }

    let html = `
      <!DOCTYPE html>
      <html lang="th">
      <head>
        <meta charset="UTF-8">
        <title>รายงานค้างส่ง - ${reportForm.workName}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Sarabun:wght@400;600&display=swap');
          body { font-family: 'Sarabun', sans-serif; padding: 20px; color: #333; }
          .header { text-align: center; margin-bottom: 20px; }
          .logo { height: 60px; margin-bottom: 10px; object-fit: contain; }
          .header h2 { margin: 0; font-size: 24px; color: #be123c; }
          .header p { margin: 5px 0; font-size: 16px; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 14px; }
          th, td { border: 1px solid #000; padding: 10px; text-align: center; vertical-align: middle; }
          th { background-color: #fff1f2; font-weight: 600; color: #9f1239; }
          .text-left { text-align: left; }
          @media print { @page { margin: 1cm; } body { padding: 0; } }
        </style>
      </head>
      <body>
        <div class="header">
          <img src="/logo.png" alt="Logo" class="logo" onerror="this.style.display='none'" />
          <h2>รายงานนักเรียนค้างส่งงาน (เฉพาะชิ้น)</h2>
          <p>ระดับชั้น: <b>${reportForm.classLevel}</b> | รายวิชา: <b>${reportForm.subject}</b></p>
          <p>ชิ้นงาน: <b style="color: #be123c; font-size: 18px;">${reportForm.workName}</b></p>
          <p>ผู้สอน: ${teacherName}</p>
        </div>
        <table>
          <thead>
            <tr>
              <th width="15%">ลำดับ</th>
              <th width="25%">รหัสนักเรียน</th>
              <th width="40%" class="text-left">ชื่อ-นามสกุล</th>
              <th width="20%">สถานะ</th>
            </tr>
          </thead>
          <tbody>
            ${missingData.length > 0 ? missingData.map((s, idx) => `
              <tr>
                <td>${idx + 1}</td>
                <td>${s.StudentID}</td>
                <td class="text-left">${s.Name}</td>
                <td style="color: #e11d48; font-weight: bold;">ยังไม่ส่งงาน</td>
              </tr>
            `).join('') : `<tr><td colspan="4" style="padding: 30px; font-size: 16px; color: #166534;">🎉 ยอดเยี่ยม! นักเรียนทุกคนส่งงานชิ้นนี้แล้ว 🎉</td></tr>`}
          </tbody>
        </table>
        <script>window.onload = function() { window.print(); }</script>
      </body>
      </html>
    `;
    printWindow.document.write(html);
    printWindow.document.close();
  };

  const mySubjects = subjects.filter(s => s.TeacherName === teacherName);
  const myAssignments = assignments.filter(a => a.TeacherName === teacherName);
  const myScores = scores.filter(sc => sc.TeacherName === teacherName);

  const tableStudents = [...students].reverse();
  const tableMySubjects = [...mySubjects].reverse();
  const tableMyAssignments = [...myAssignments].reverse();
  const tableMyScores = [...myScores].reverse();

  const filteredTableAssignments = tableMyAssignments.filter(a => {
    if (assignmentForm.classLevel && a.ClassLevel !== assignmentForm.classLevel) return false;
    if (assignmentForm.subject && a.Subject !== assignmentForm.subject) return false;
    return true;
  });

  const filteredTableScores = tableMyScores.filter(sc => {
    if (activeTab === 'scores') {
      if (scoreMode === 'individual') {
        if (scoreForm.classLevel && sc.ClassLevel !== scoreForm.classLevel) return false;
        if (scoreForm.subject && sc.Subject !== scoreForm.subject) return false;
        if (scoreForm.studentId && String(sc.StudentID) !== String(scoreForm.studentId)) return false;
      } else {
        if (groupScoreForm.classLevel && sc.ClassLevel !== groupScoreForm.classLevel) return false;
        if (groupScoreForm.subject && sc.Subject !== groupScoreForm.subject) return false;
        if (groupScoreForm.workName && sc.WorkName !== groupScoreForm.workName) return false;
      }
    } else if (activeTab === 'reports') {
      if (reportForm.classLevel && sc.ClassLevel !== reportForm.classLevel) return false;
      if (reportForm.subject && sc.Subject !== reportForm.subject) return false;
    }
    return true;
  });

  const filteredStudents = students.filter(s => s.ClassLevel === scoreForm.classLevel);
  const filteredGroupStudents = students.filter(s => s.ClassLevel === groupScoreForm.classLevel);
  const groupWorks = myAssignments.filter(a => a.Subject === groupScoreForm.subject && a.ClassLevel === groupScoreForm.classLevel);

  const subjectsForAssignmentForm = mySubjects.filter(s => s.ClassLevel === assignmentForm.classLevel);
  const subjectsForScoreForm = mySubjects.filter(s => s.ClassLevel === scoreForm.classLevel);
  const subjectsForGroupForm = mySubjects.filter(s => s.ClassLevel === groupScoreForm.classLevel);
  const filteredWorks = myAssignments.filter(a => a.Subject === scoreForm.subject && a.ClassLevel === scoreForm.classLevel);
  const subjectsForReportForm = mySubjects.filter(s => s.ClassLevel === reportForm.classLevel);
  
  const reportWorks = myAssignments.filter(a => a.Subject === reportForm.subject && a.ClassLevel === reportForm.classLevel);

  const handleToggleStudent = (student: any) => {
    if (selectedStudents.some(s => s.StudentID === student.StudentID)) {
      setSelectedStudents(selectedStudents.filter(s => s.StudentID !== student.StudentID));
    } else {
      setSelectedStudents([...selectedStudents, student]);
    }
  };
  
  const handleSelectAllStudents = () => {
    if (selectedStudents.length === filteredGroupStudents.length) setSelectedStudents([]);
    else setSelectedStudents([...filteredGroupStudents]);
  };

  useEffect(() => {
    if (scoreMode === 'group' && groupScoreForm.workName) {
      const w = groupWorks.find(gw => gw.WorkName === groupScoreForm.workName);
      setGroupRawMaxScore(w?.MaxScore ? String(w.MaxScore) : '10');
    }
  }, [groupScoreForm.workName, groupWorks, scoreMode]);

  const getGroupedScores = () => {
    return studentScores.reduce((acc, curr) => {
      if (!acc[curr.Subject]) { acc[curr.Subject] = { teacher: curr.TeacherName, scores: [], total: 0 }; }
      acc[curr.Subject].scores.push(curr);
      acc[curr.Subject].total += Number(curr.Score) || 0;
      return acc;
    }, {} as Record<string, { teacher: string, scores: any[], total: number }>);
  };

  // ใช้ธีมกับทั้งหน้า รวมพื้นหลังนอกกรอบ
  useEffect(() => {
    document.documentElement.dataset.theme = isDarkMode ? 'dark' : 'light';
  }, [isDarkMode]);

  const networkStatus = (() => {
    if (!isOnline) return <span className="badge badge-error i-wifioff">ออฟไลน์</span>;
    const tone = netSpeed !== null && netSpeed < 1 ? 'badge-error' : netSpeed !== null && netSpeed < 5 ? 'badge-warn' : 'badge-ok';
    return <span className={`badge ${tone} i-wifi`}>{netSpeed === null ? 'ออนไลน์' : `${netSpeed} Mbps`}</span>;
  })();

  const themeButton = (
    <button type="button" onClick={toggleDarkMode} className={`btn btn-icon ${isDarkMode ? 'i-light' : 'i-dark'}`} aria-label={isDarkMode ? 'ใช้ธีมสว่าง' : 'ใช้ธีมมืด'}></button>
  );

  // แสดงการทำงาน: วงหมุนในปุ่มที่กด แถบด้านบน และข้อความบอกว่ากำลังทำอะไร
  const lastButton = useRef<HTMLButtonElement | null>(null);
  const [busyText, setBusyText] = useState('');
  useEffect(() => {
    const remember = (e: MouseEvent) => { lastButton.current = (e.target as HTMLElement).closest('button'); };
    document.addEventListener('click', remember, true);
    return () => document.removeEventListener('click', remember, true);
  }, []);
  useEffect(() => {
    if (!loading) return;
    const button = lastButton.current;
    lastButton.current = null;
    const label = button?.textContent?.trim() || '';
    setBusyText(label === 'เข้าสู่ระบบ' ? 'กำลังเข้าสู่ระบบ...' : label === 'แก้ไข' ? 'กำลังบันทึกการแก้ไข...' : /^(บันทึก|ลบ)/.test(label) ? `กำลัง${label}...` : 'กำลังโหลดข้อมูล...');
    button?.classList.add('is-busy');
    button?.setAttribute('aria-busy', 'true');
    return () => {
      button?.classList.remove('is-busy');
      button?.removeAttribute('aria-busy');
      setBusyText('');
    };
  }, [loading]);

  const loader = loading && (
    <>
      <div className="busy-bar"><span></span></div>
      <div className="busy-pill" role="status">{busyText || 'กำลังโหลดข้อมูล...'}</div>
    </>
  );

  const snackbar = toast.show && (
    <div className={`snackbar ${toast.type === 'success' ? 'i-check' : 'snackbar-error i-error'}`} role="status">{toast.message}</div>
  );

  const appBar = (subtitle: string, action: React.ReactNode) => (
    <header className="appbar">
      <img src="/logo.png" alt="" className="logo" onError={(e) => e.currentTarget.style.display = 'none'} />
      <div className="appbar-title">
        <h1>Krusave Score Hub</h1>
        <p>{subtitle}</p>
      </div>
      <span className="net">{networkStatus}</span>
      {themeButton}
      {action}
    </header>
  );

  if (appMode === 'student') {
    const groupedScores = getGroupedScores();
    const subjectNames = Object.keys(groupedScores);
    return (
      <>
        {loader}
        {appBar('ตรวจสอบคะแนนออนไลน์', <button type="button" onClick={() => setAppMode('login')} aria-label="สำหรับครู" className="btn btn-text i-teacher"><span className="label-md">สำหรับครู</span></button>)}
        <main className="page page-narrow">
          <section className="card">
            <h2>ดูคะแนนของฉัน</h2>
            <p className="muted">กรอกรหัสนักเรียนเพื่อดูคะแนนทุกวิชา</p>
            <form onSubmit={handleSearch} className="search-form">
              <Field label="รหัสนักเรียน">
                <input type="text" inputMode="numeric" autoComplete="off" placeholder="เช่น 68200000001" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} required />
              </Field>
              <button type="submit" disabled={loading} className="btn i-search">ดูคะแนน</button>
            </form>
          </section>

          {searchedStudent && (
            <>
              <section className="note note-primary student">
                <strong>{searchedStudent.Name}</strong>
                <span>รหัส {searchedStudent.StudentID} · ชั้น {searchedStudent.ClassLevel}</span>
              </section>
              {subjectNames.length === 0 && <p className="card empty">ยังไม่มีคะแนนของรหัสนี้</p>}
              {subjectNames.map(subject => {
                const g = groupedScores[subject];
                return (
                  <section key={subject} className="card">
                    <div className="subject-head">
                      <div>
                        <h3>{subject}</h3>
                        <p className="muted">ครูผู้สอน {g.teacher}</p>
                      </div>
                      <dl className="totals">
                        <div><dt>คะแนนรวม</dt><dd>{Number(g.total.toFixed(2))}</dd></div>
                        <div><dt>เกรด</dt><dd>{getGrade(g.total)}</dd></div>
                      </dl>
                    </div>
                    <ul className="score-list">
                      {g.scores.map((row: any, idx: number) => (
                        <li key={idx}><span>{row.WorkName}<small>{sourceBadge(row)}</small></span><strong>{row.Score}</strong></li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </>
          )}
        </main>
        <Footer />
      </>
    );
  }

  if (appMode === 'login') {
    return (
      <>
        {loader}
        {appBar('สำหรับครูผู้สอน', <button type="button" onClick={() => setAppMode('student')} aria-label="หน้านักเรียน" className="btn btn-text i-back"><span className="label-md">หน้านักเรียน</span></button>)}
        <main className="page page-narrow">
          <section className="card login">
            <h2>เข้าสู่ระบบครูผู้สอน</h2>
            <p className="muted">เพื่อจัดการรายชื่อ วิชา งาน และคะแนน</p>
            {errorMsg && <p className="note note-error" role="alert">{errorMsg}</p>}
            <form onSubmit={handleLoginSubmit}>
              <Field label="ชื่อผู้ใช้"><input type="text" required autoComplete="username" autoCapitalize="none" value={loginData.username} onChange={(e) => setLoginData({...loginData, username: e.target.value})} /></Field>
              <Field label="รหัสผ่าน"><input type="password" required autoComplete="current-password" value={loginData.password} onChange={(e) => setLoginData({...loginData, password: e.target.value})} /></Field>
              <button type="submit" disabled={loading} className="btn btn-block">เข้าสู่ระบบ</button>
            </form>
          </section>
        </main>
        <Footer />
      </>
    );
  }

  const formTitle = activeTab === 'students' ? 'เพิ่มนักเรียนใหม่'
    : activeTab === 'subjects' ? 'เพิ่มรายวิชาใหม่'
    : activeTab === 'assignments' ? 'เพิ่มชิ้นงานใหม่'
    : activeTab === 'reports' ? 'พิมพ์รายงานสรุปผล'
    : scoreMode === 'individual' ? 'ให้คะแนนรายบุคคล' : 'ให้คะแนนกลุ่ม';

  const listTitle = activeTab === 'students' ? 'รายชื่อนักเรียนทั้งหมด (ส่วนกลาง)'
    : activeTab === 'subjects' ? 'วิชาของฉัน'
    : activeTab === 'assignments' ? (assignmentForm.subject ? `ชิ้นงานของวิชา: ${assignmentForm.subject}` : 'ชิ้นงานทั้งหมดของฉัน')
    : activeTab === 'reports' ? (reportForm.subject ? `ตัวอย่างคะแนนวิชา: ${reportForm.subject}` : 'ตัวอย่างข้อมูลคะแนน')
    : scoreMode === 'individual' && scoreForm.subject ? `คะแนนของวิชา: ${scoreForm.subject}`
    : scoreMode === 'group' && groupScoreForm.subject ? `คะแนนของวิชา: ${groupScoreForm.subject}` : 'คะแนนล่าสุดของฉัน';

  const rowCount = activeTab === 'students' ? tableStudents.length
    : activeTab === 'subjects' ? tableMySubjects.length
    : activeTab === 'assignments' ? filteredTableAssignments.length : filteredTableScores.length;

  const groupWork = groupWorks.find(w => w.WorkName === groupScoreForm.workName);

  return (
    <>
      {loader}
      {snackbar}
      {appBar(`ครูผู้สอน: ${teacherName}`, <button type="button" onClick={handleLogout} className="btn btn-text i-logout" aria-label="ออกจากระบบ"><span className="label-md">ออกจากระบบ</span></button>)}

      <nav className="tabs main-nav" aria-label="เมนูครู">
        {TABS.map(tab => (
          <button key={tab.id} type="button" aria-current={activeTab === tab.id ? 'page' : undefined} onClick={() => { setActiveTab(tab.id); if (tab.id === 'reports') fetchAllData(); }} className={`tab ${tab.icon} ${activeTab === tab.id ? 'active' : ''}`}>{tab.label}</button>
        ))}
      </nav>

      <main className="page split">
        <section className="card form-pane">
          {activeTab === 'scores' && (
            <div className="segmented" role="group" aria-label="วิธีให้คะแนน">
              <button type="button" aria-pressed={scoreMode === 'individual'} onClick={() => setScoreMode('individual')} className="i-person">รายบุคคล</button>
              <button type="button" aria-pressed={scoreMode === 'group'} onClick={() => setScoreMode('group')} className="i-groups">รายกลุ่ม</button>
            </div>
          )}
          <h2>{formTitle}</h2>

          {activeTab === 'students' && (
            <form onSubmit={(e) => { e.preventDefault(); submitData('addStudent', studentForm, () => setStudentForm({studentId:'', name:'', classLevel:''})); }}>
              <LevelSelect value={studentForm.classLevel} onChange={v => setStudentForm({...studentForm, classLevel: v})} />
              <Field label="รหัสนักเรียน"><input type="text" inputMode="numeric" value={studentForm.studentId} onChange={e => setStudentForm({...studentForm, studentId: e.target.value})} required /></Field>
              <Field label="ชื่อ-นามสกุล"><input type="text" value={studentForm.name} onChange={e => setStudentForm({...studentForm, name: e.target.value})} required /></Field>
              <button type="submit" disabled={loading} className="btn btn-block">บันทึกนักเรียน</button>
            </form>
          )}

          {activeTab === 'subjects' && (
            <form onSubmit={(e) => { e.preventDefault(); submitData('addSubject', subjectForm, () => setSubjectForm({classLevel:'', subject:''})); }}>
              <LevelSelect value={subjectForm.classLevel} onChange={v => setSubjectForm({...subjectForm, classLevel: v})} />
              <Field label="ชื่อรายวิชา"><input type="text" value={subjectForm.subject} onChange={e => setSubjectForm({...subjectForm, subject: e.target.value})} required /></Field>
              <button type="submit" disabled={loading} className="btn btn-block">บันทึกรายวิชา</button>
            </form>
          )}

          {activeTab === 'assignments' && (
            <form onSubmit={(e) => { e.preventDefault(); submitData('addAssignment', assignmentForm, () => setAssignmentForm({classLevel:'', subject:'', workName:'', maxScore:''})); }}>
              <LevelSelect value={assignmentForm.classLevel} onChange={v => setAssignmentForm({...assignmentForm, classLevel: v, subject: ''})} />
              <SubjectSelect value={assignmentForm.subject} disabled={!assignmentForm.classLevel} items={subjectsForAssignmentForm} onChange={v => setAssignmentForm({...assignmentForm, subject: v})} />
              <Field label="ชื่อชิ้นงาน"><input type="text" value={assignmentForm.workName} onChange={e => setAssignmentForm({...assignmentForm, workName: e.target.value})} required /></Field>
              <Field label="คะแนนเก็บ (คะแนนเต็ม)"><input type="number" placeholder="เช่น 10" value={assignmentForm.maxScore} onChange={e => setAssignmentForm({...assignmentForm, maxScore: e.target.value})} required /></Field>
              <button type="submit" disabled={loading} className="btn btn-block">บันทึกชิ้นงาน</button>
            </form>
          )}

          {activeTab === 'scores' && scoreMode === 'individual' && (
            <form onSubmit={submitMultipleScores}>
              <LevelSelect value={scoreForm.classLevel} onChange={v => setScoreForm({...scoreForm, classLevel: v, studentId: '', name: '', subject: ''})} />
              <SubjectSelect value={scoreForm.subject} disabled={!scoreForm.classLevel} items={subjectsForScoreForm} onChange={v => setScoreForm({...scoreForm, subject: v, studentId: '', name: ''})} />
              <Field label="นักเรียน">
                <select required value={scoreForm.studentId} disabled={!scoreForm.subject} onChange={e => {
                  const selectedId = e.target.value;
                  if (!selectedId) { setScoreForm({...scoreForm, studentId: '', name: ''}); }
                  else { const student = students.find(s => String(s.StudentID) === String(selectedId)); if (student) setScoreForm({...scoreForm, studentId: student.StudentID, name: student.Name}); }
                }}>
                  <option value="">{scoreForm.subject ? 'เลือกนักเรียน' : 'เลือกรายวิชาก่อน'}</option>
                  {filteredStudents.map((s: any, i: number) => <option key={i} value={s.StudentID}>{s.StudentID} - {s.Name}</option>)}
                </select>
              </Field>
              {scoreForm.studentId && scoreForm.subject && filteredWorks.length === 0 && <p className="note">ยังไม่มีชิ้นงานในรายวิชานี้ กรุณาเพิ่มชิ้นงานก่อน</p>}
              {scoreForm.studentId && scoreForm.subject && filteredWorks.map((w: any, i: number) => (
                <ScorePicker key={i} title={w.WorkName} maxScore={Number(w.MaxScore || 10)}
                  raw={multiScores[w.WorkName] || ''} rawMaxText={rawMaxScores[w.WorkName] || ''}
                  onRaw={v => setMultiScores({...multiScores, [w.WorkName]: v})}
                  onRawMax={v => setRawMaxScores({...rawMaxScores, [w.WorkName]: v})} />
              ))}
              <button type="submit" disabled={loading || filteredWorks.length === 0} className="btn btn-block sticky-action">บันทึกคะแนน</button>
            </form>
          )}

          {activeTab === 'scores' && scoreMode === 'group' && (
            <form onSubmit={submitGroupScores}>
              <LevelSelect value={groupScoreForm.classLevel} onChange={v => setGroupScoreForm({...groupScoreForm, classLevel: v, subject: '', workName: '', score: ''})} />
              <SubjectSelect value={groupScoreForm.subject} disabled={!groupScoreForm.classLevel} items={subjectsForGroupForm} onChange={v => setGroupScoreForm({...groupScoreForm, subject: v, workName: '', score: ''})} />
              <Field label="ชิ้นงาน">
                <select required value={groupScoreForm.workName} disabled={!groupScoreForm.subject} onChange={e => setGroupScoreForm({...groupScoreForm, workName: e.target.value, score: ''})}>
                  <option value="">{groupScoreForm.subject ? 'เลือกชิ้นงาน' : 'เลือกรายวิชาก่อน'}</option>
                  {groupWorks.map((w: any, i: number) => <option key={i} value={w.WorkName}>{w.WorkName}</option>)}
                </select>
              </Field>
              {groupScoreForm.workName && (
                <>
                  <div className="members">
                    <div className="members-head">
                      <strong>สมาชิกกลุ่ม {selectedStudents.length}/{filteredGroupStudents.length}</strong>
                      <button type="button" onClick={handleSelectAllStudents} className="btn btn-text btn-sm">
                        {selectedStudents.length === filteredGroupStudents.length ? 'ยกเลิกทั้งหมด' : 'เลือกทั้งหมด'}
                      </button>
                    </div>
                    <div className="members-list">
                      {filteredGroupStudents.map((s: any) => (
                        <label key={s.StudentID} className="check-row">
                          <input type="checkbox" checked={selectedStudents.some(sel => sel.StudentID === s.StudentID)} onChange={() => handleToggleStudent(s)} />
                          <span>{s.StudentID} - {s.Name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <ScorePicker title="คะแนนของกลุ่มนี้" maxScore={Number(groupWork?.MaxScore || 10)}
                    raw={groupScoreForm.score} rawMaxText={groupRawMaxScore}
                    onRaw={v => setGroupScoreForm({...groupScoreForm, score: v})} onRawMax={setGroupRawMaxScore} />
                </>
              )}
              <button type="submit" disabled={loading || selectedStudents.length === 0} className="btn btn-block sticky-action">บันทึกคะแนนกลุ่ม</button>
            </form>
          )}

          {activeTab === 'reports' && (
            <form onSubmit={e => e.preventDefault()}>
              <LevelSelect value={reportForm.classLevel} onChange={v => setReportForm({classLevel: v, subject: '', workName: ''})} />
              <SubjectSelect value={reportForm.subject} disabled={!reportForm.classLevel} items={subjectsForReportForm} onChange={v => setReportForm({...reportForm, subject: v, workName: ''})} />
              {reportForm.subject && (
                <Field label="ชิ้นงาน (ไม่บังคับ)">
                  <select value={reportForm.workName} onChange={e => setReportForm({...reportForm, workName: e.target.value})}>
                    <option value="">ทุกชิ้นงาน</option>
                    {reportWorks.map((w: any, i: number) => <option key={i} value={w.WorkName}>{w.WorkName}</option>)}
                  </select>
                </Field>
              )}
              <div className="actions">
                <button type="button" onClick={handlePrintReport} disabled={loading || !reportForm.subject} className="btn i-print">พิมพ์คะแนนและเกรด</button>
                <button type="button" onClick={handlePrintMissingWork} disabled={loading || !reportForm.subject} className="btn btn-tonal i-print">พิมพ์คนไม่ส่งงาน (ทุกชิ้น)</button>
                {reportForm.workName && (
                  <button type="button" onClick={handlePrintSpecificMissingWork} disabled={loading || !reportForm.workName} className="btn btn-tonal i-print">พิมพ์คนไม่ส่งงาน (เฉพาะชิ้นที่เลือก)</button>
                )}
              </div>
            </form>
          )}
        </section>

        <section className="card">
          <div className="list-head">
            <h2>{listTitle}</h2>
            <div className="list-tools">
              <span className="badge">{rowCount} รายการ</span>
              <button type="button" onClick={() => fetchAllData()} disabled={loading} className="btn btn-text btn-sm i-refresh">โหลดใหม่</button>
            </div>
          </div>
          {rowCount === 0 ? <p className="empty">ยังไม่มีข้อมูล</p> : (
            <div className="table-wrap">
              <table className="stack">
                {activeTab === 'students' && (
                  <>
                    <thead><tr><th>ระดับชั้น</th><th>รหัสนักเรียน</th><th>ชื่อ-นามสกุล</th><th>จัดการ</th></tr></thead>
                    <tbody>
                      {tableStudents.map((row: any, i: number) => (
                        <tr key={i}>
                          <td data-label="ระดับชั้น">{row.ClassLevel}</td><td data-label="รหัสนักเรียน">{row.StudentID}</td><td data-label="ชื่อ-นามสกุล">{row.Name}</td>
                          <td data-label="จัดการ"><button type="button" onClick={() => handleDeleteStudent(row.StudentID, row.Name)} className="btn btn-danger-text btn-sm i-delete">ลบ</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </>
                )}
                {activeTab === 'subjects' && (
                  <>
                    <thead><tr><th>ระดับชั้น</th><th>รายวิชา</th><th>จัดการ</th></tr></thead>
                    <tbody>
                      {tableMySubjects.map((row: any, i: number) => (
                        <tr key={i}>
                          <td data-label="ระดับชั้น">{row.ClassLevel}</td><td data-label="รายวิชา">{row.Subject}</td>
                          <td data-label="จัดการ"><button type="button" onClick={() => handleDeleteSubject(row.ClassLevel, row.Subject)} className="btn btn-danger-text btn-sm i-delete">ลบ</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </>
                )}
                {activeTab === 'assignments' && (
                  <>
                    <thead><tr><th>ระดับชั้น</th><th>รายวิชา</th><th>ชื่อชิ้นงาน</th><th className="num">คะแนนเก็บ</th><th>จัดการ</th></tr></thead>
                    <tbody>
                      {filteredTableAssignments.map((row: any, i: number) => (
                        <tr key={i}>
                          <td data-label="ระดับชั้น">{row.ClassLevel}</td><td data-label="รายวิชา">{row.Subject}</td><td data-label="ชื่อชิ้นงาน">{row.WorkName}</td>
                          <td data-label="คะแนนเก็บ" className="num">{row.MaxScore || 10}</td>
                          <td data-label="จัดการ">
                            <div className="row-actions">
                              <button type="button" onClick={() => handleEditAssignment(row.ClassLevel, row.Subject, row.WorkName, row.MaxScore)} className="btn btn-text btn-sm i-edit">แก้ไข</button>
                              <button type="button" onClick={() => handleDeleteAssignment(row.ClassLevel, row.Subject, row.WorkName)} className="btn btn-danger-text btn-sm i-delete">ลบ</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </>
                )}
                {(activeTab === 'scores' || activeTab === 'reports') && (
                  <>
                    <thead><tr><th>ชั้น</th><th>ชื่อ</th><th>วิชา / ชิ้นงาน</th><th className="num">คะแนน</th>{transferred && <th>ที่มา</th>}{activeTab === 'scores' && <th>จัดการ</th>}</tr></thead>
                    <tbody>
                      {filteredTableScores.map((row: any, i: number) => (
                        <tr key={i}>
                          <td data-label="ชั้น">{row.ClassLevel}</td>
                          <td data-label="ชื่อ">{row.Name}</td>
                          <td data-label="วิชา / ชิ้นงาน"><span><strong>{row.Subject}</strong><br />{row.WorkName}</span></td>
                          <td data-label="คะแนน" className="num">{row.Score}</td>
                          {transferred && <td data-label="ที่มา">{sourceBadge(row)}</td>}
                          {activeTab === 'scores' && <td data-label="จัดการ"><button type="button" onClick={() => handleDeleteScore(row.StudentID, row.Name, row.Subject, row.WorkName)} className="btn btn-danger-text btn-sm i-delete">ลบคะแนน</button></td>}
                        </tr>
                      ))}
                    </tbody>
                  </>
                )}
              </table>
            </div>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}