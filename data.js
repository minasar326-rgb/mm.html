// Data models and helpers
let students = [];
let attendance = [];

function loadData() {
  const studentsData = localStorage.getItem('attendance_students');
  const attendanceData = localStorage.getItem('attendance_records');
  if (studentsData) students = JSON.parse(studentsData);
  if (attendanceData) attendance = JSON.parse(attendanceData);
}

function saveData() {
  localStorage.setItem('attendance_students', JSON.stringify(students));
  localStorage.setItem('attendance_records', JSON.stringify(attendance));
}

// Get current week number (ISO week)
function getWeekNumber(date = new Date()) {
  date = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil((((date - yearStart) / 86400000) + 1) / 7);
}

// Get Arabic day name and check if allowed
function getCurrentDay() {
  const date = new Date();
  const formatter = new Intl.DateTimeFormat('ar-SA', { weekday: 'long' });
  const dayName = formatter.format(date);
  
  let dayNum;
  if (dayName.includes('الخميس')) dayNum = 1;
  else if (dayName.includes('الجمعة')) dayNum = 2;
  else dayNum = 0;
  
  return { dayName, dayNum, allowed: dayNum >= 1 };
}

// Generate unique ID
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Calculate student stats
function getStudentStats(studentId) {
  const records = attendance.filter(r => r.studentId === studentId);
  const totalDays = new Set(records.map(r => `${r.weekNum}-${r.day}-${r.part}`)).size;
  const present = records.filter(r => r.status === 'present').length;
  const absent = totalDays - present;
  const percentage = totalDays > 0 ? Math.round((present / totalDays) * 100) : 0;
  return { totalDays, present, absent, percentage };
}

// Get today's stats
function getTodayStats() {
  const today = getCurrentDay();
  if (!today.allowed) return { present: 0, absent: 0 };
  
  const todayKey = `${getWeekNumber()}-${today.dayNum}`;
  const todayAttendance = attendance.filter(r => 
    `${r.weekNum}-${r.day}-${r.part}`.startsWith(todayKey)
  );
  
  const presentStudents = new Set(todayAttendance.filter(r => r.status === 'present').map(r => r.studentId));
  const totalStudents = students.length;
  const present = presentStudents.size;
  const absent = totalStudents - present;
  return { present, absent };
}

// Top absentee
function getTopAbsentee() {
  const stats = students.map(s => ({...getStudentStats(s.id), ...s}));
  return stats.sort((a, b) => b.absent - a.absent)[0] || {name: '--'};
}

