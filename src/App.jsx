import React, { useState, useMemo, useEffect, useRef } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ComposedChart, Line, PieChart, Pie, Cell } from 'recharts';
import { Upload, FileSpreadsheet, Building2, Users, Award, Download, Filter, X, CheckCircle2, Clock, AlertCircle, Trash2, RefreshCw, FileText, Table, Database, AlertTriangle } from 'lucide-react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';

// Colores de marca 360educa
const BRAND = {
  purple: '#a663cc',
  coral: '#ff8361',
  gray: '#4d4d4d',
  darkGray: '#393e41',
  green: '#87d895'
};

const generateCodigo = (curso, email) => {
  if (!curso || !email) return null;
  return `${curso.toUpperCase().trim()}${email.toLowerCase().trim()}`;
};

const normalizeColumn = (name) => {
  if (!name) return '';
  return name.toString().toUpperCase().trim()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Z0-9\s%]/g, '')
    .replace(/\s+/g, ' ');
};

const StatusBadge = ({ status }) => {
  const config = {
    completado: { bg: '#d1fae5', text: '#059669', label: 'Completado', Icon: CheckCircle2 },
    enProgreso: { bg: '#fef3c7', text: '#d97706', label: 'En Progreso', Icon: Clock },
    sinIniciar: { bg: '#f3f4f6', text: '#6b7280', label: 'Sin Iniciar', Icon: AlertCircle }
  };
  const c = config[status] || config.sinIniciar;
  return (
    <span style={{ backgroundColor: c.bg, color: c.text }} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium">
      <c.Icon size={12} />{c.label}
    </span>
  );
};

const ScoreBar = ({ score }) => {
  const color = score >= 90 ? BRAND.green : score >= 70 ? BRAND.coral : '#ef4444';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2.5 bg-gray-200 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${score}%`, backgroundColor: color }} />
      </div>
      <span className="text-sm font-semibold w-10 text-right">{score}%</span>
    </div>
  );
};

const Card = ({ children, className = "" }) => (
  <div className={`bg-white rounded-2xl shadow-sm border border-gray-200 ${className}`}>{children}</div>
);

const Button = ({ children, variant = "primary", size = "md", onClick, disabled, className = "" }) => {
  const sizes = { sm: "px-3 py-1.5 text-sm", md: "px-4 py-2 text-sm", lg: "px-6 py-3" };
  const styles = {
    primary: { backgroundColor: BRAND.purple, color: 'white' },
    secondary: { backgroundColor: '#f3f4f6', color: '#374151' },
    outline: { backgroundColor: 'white', border: `2px solid ${BRAND.purple}`, color: BRAND.purple },
    danger: { backgroundColor: '#ef4444', color: 'white' },
    success: { backgroundColor: BRAND.green, color: 'white' }
  };
  return (
    <button onClick={onClick} disabled={disabled} style={styles[variant]} className={`inline-flex items-center justify-center gap-2 font-medium rounded-xl transition-opacity hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed ${sizes[size]} ${className}`}>
      {children}
    </button>
  );
};

const UploadModal = ({ isOpen, onClose, onUpload, dataType, existingCount }) => {
  const [dragActive, setDragActive] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const fileRef = useRef(null);

  const config = {
    info: { title: 'Base de Información', desc: 'CURSO, EMPRESA, NOMBRE, APELLIDO, EMAIL, CORREO JEFE', Icon: Users, color: BRAND.green },
    prog: { title: 'Base de Progreso (Thinkific)', desc: 'CURSO, EMAIL, % COMPLETED, STARTED AT', Icon: FileSpreadsheet, color: BRAND.purple },
    cal: { title: 'Base de Calificaciones (Thinkific)', desc: 'CURSO, EMAIL ADDRESS, FINAL SCORE', Icon: Award, color: BRAND.coral }
  };
  const c = config[dataType] || config.info;

  useEffect(() => {
    if (!isOpen) { setResult(null); setError(null); setProcessing(false); }
  }, [isOpen]);

  if (!isOpen) return null;

  const processFile = async (file) => {
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const fileName = file.name.toLowerCase();
      let rawData = [];

      if (fileName.endsWith('.csv')) {
        const text = await file.text();
        const parsed = Papa.parse(text, { header: true, skipEmptyLines: true });
        rawData = parsed.data;
      } else if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
        const buffer = await file.arrayBuffer();
        const workbook = XLSX.read(buffer, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        rawData = XLSX.utils.sheet_to_json(firstSheet);
      } else {
        throw new Error('Formato no soportado. Usa CSV o Excel (.xlsx)');
      }

      if (rawData.length === 0) throw new Error('Archivo vacío');

      const processed = rawData.map(row => {
        const normalized = {};
        Object.keys(row).forEach(k => { normalized[normalizeColumn(k)] = row[k]; });

        const email = normalized['EMAIL'] || normalized['EMAIL ADDRESS'] || normalized['CORREO'] || '';
        const curso = normalized['CURSO'] || normalized['COURSE'] || '';
        if (!email || !curso) return null;

        return {
          codigo: generateCodigo(curso, email),
          curso: curso.toUpperCase().trim(),
          email: email.toLowerCase().trim(),
          empresa: normalized['EMPRESA'] || normalized['COMPANY'] || '',
          nombre: normalized['NOMBRE'] || normalized['FIRST NAME'] || normalized['FIRSTNAME'] || '',
          apellido: normalized['APELLIDO'] || normalized['LAST NAME'] || normalized['LASTNAME'] || '',
          puesto: normalized['PUESTO'] || normalized['POSITION'] || '',
          telefono: normalized['TELEFONO'] || normalized['PHONE'] || '',
          correoJefe: normalized['CORREO JEFE'] || normalized['CORREO DEL JEFE'] || normalized['JEFE EMAIL'] || '',
          nombreCompleto: normalized['NOMBRE COMPLETO'] || '',
          completed: parseInt(normalized['COMPLETED'] || normalized['% COMPLETED'] || normalized['COMPLETADO'] || normalized['% VIEWED'] || 0) || 0,
          startedAt: normalized['STARTED AT'] || normalized['FECHA INICIO'] || normalized['ACTIVATED AT'] || '',
          lastSignIn: normalized['LAST SIGN IN'] || normalized['ULTIMO INGRESO'] || '',
          completedAt: normalized['COMPLETED AT'] || '',
          finalScore: parseInt(normalized['FINAL SCORE'] || normalized['CALIFICACION'] || normalized['SCORE'] || 0) || null
        };
      }).filter(r => r && r.codigo);

      if (processed.length === 0) throw new Error('No se encontraron registros con CURSO y EMAIL');
      setResult({ total: rawData.length, valid: processed.length, data: processed });
    } catch (err) {
      setError(err.message);
    }
    setProcessing(false);
  };

  const handleDrop = (e) => { e.preventDefault(); setDragActive(false); if (e.dataTransfer.files[0]) processFile(e.dataTransfer.files[0]); };
  const handleFile = (e) => { if (e.target.files[0]) processFile(e.target.files[0]); };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-lg w-full p-6" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${c.color}20` }}>
              <c.Icon size={20} style={{ color: c.color }} />
            </div>
            <h3 className="text-lg font-semibold">{c.title}</h3>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg"><X size={20} /></button>
        </div>

        <p className="text-sm text-gray-500 mb-4">Columnas: {c.desc}</p>

        {existingCount > 0 && (
          <div className="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2">
            <AlertTriangle size={16} className="text-amber-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-amber-800">Ya tienes <strong>{existingCount}</strong> registros. Los existentes se actualizarán.</p>
          </div>
        )}

        {!result && !error && (
          <div
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${dragActive ? 'border-purple-400 bg-purple-50' : 'border-gray-300 hover:border-gray-400'}`}
            onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => fileRef.current?.click()}
          >
            {processing ? (
              <><RefreshCw size={40} className="mx-auto mb-3 animate-spin" style={{ color: BRAND.purple }} /><p className="text-gray-600">Procesando...</p></>
            ) : (
              <><Upload size={40} className="mx-auto mb-3" style={{ color: BRAND.purple }} /><p className="text-sm text-gray-600 mb-2">Arrastra tu archivo o haz clic</p><p className="text-xs text-gray-400">CSV o Excel (.xlsx, .xls)</p></>
            )}
            <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={handleFile} />
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200">
            <div className="flex items-start gap-2">
              <AlertCircle size={20} className="text-red-500 flex-shrink-0" />
              <div>
                <p className="font-medium text-red-800">Error</p>
                <p className="text-sm text-red-600">{error}</p>
              </div>
            </div>
            <Button variant="secondary" size="sm" className="mt-3" onClick={() => setError(null)}>Reintentar</Button>
          </div>
        )}

        {result && (
          <div className="p-4 rounded-xl border-2" style={{ borderColor: BRAND.green, backgroundColor: `${BRAND.green}15` }}>
            <div className="flex items-center gap-3">
              <CheckCircle2 size={24} style={{ color: BRAND.green }} />
              <div>
                <p className="font-semibold">¡Archivo procesado!</p>
                <p className="text-sm text-gray-600">Válidos: <strong style={{ color: BRAND.green }}>{result.valid}</strong> de {result.total}</p>
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <Button variant="secondary" onClick={() => setResult(null)} className="flex-1">Otro archivo</Button>
              <Button variant="success" onClick={() => { onUpload(dataType, result.data); onClose(); }} className="flex-1"><CheckCircle2 size={16} />Guardar</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Exportar Excel
const exportToExcel = (data, empresa, stats, byCurso) => {
  const today = new Date().toLocaleDateString('es-MX');
  const wb = XLSX.utils.book_new();

  const resumen = [
    ['REPORTE DE AVANCE Y EVALUACIÓN - 360EDUCA'],
    [''],
    ['Empresa:', empresa || 'Todas las empresas'],
    ['Fecha:', today],
    [''],
    ['RESUMEN'],
    ['Total alumnos:', stats.total],
    ['Completados:', stats.completados],
    ['En progreso:', stats.enProgreso],
    ['Sin iniciar:', stats.sinIniciar],
    ['Avance promedio:', `${stats.avanceProm}%`],
    ['Calificación promedio:', stats.califProm || 'N/A'],
    [''],
    ['POR CURSO'],
    ['Curso', 'Alumnos', 'Avance Prom.', 'Calif. Prom.'],
    ...byCurso.map(c => [c.curso, c.numAlumnos, `${c.avancePromedio}%`, c.califPromedio || '-'])
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(resumen), 'Resumen');

  const detalle = data.map(d => ({
    'Nombre': d.nombreCompleto,
    'Email': d.email,
    'Curso': d.curso,
    'Empresa': d.empresa,
    'Puesto': d.puesto || '',
    'Avance %': d.avance,
    'Calificación': d.calificacion || '',
    'Estado': d.status === 'completado' ? 'Completado' : d.status === 'enProgreso' ? 'En Progreso' : 'Sin Iniciar',
    'Fecha Inicio': d.fechaInicio || '',
    'Correo Jefe': d.correoJefe || ''
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(detalle), 'Detalle');

  XLSX.writeFile(wb, `Reporte_360educa_${empresa ? empresa.substring(0, 20).replace(/[^a-zA-Z0-9]/g, '_') : 'General'}_${today.replace(/\//g, '-')}.xlsx`);
};

// Exportar PDF
const exportToPDF = (data, empresa, stats, byCurso) => {
  const today = new Date().toLocaleDateString('es-MX');
  const win = window.open('', '_blank');
  win.document.write(`<!DOCTYPE html><html><head><title>Reporte 360educa - ${empresa || 'General'}</title>
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{font-family:Arial,sans-serif;padding:40px;color:#393e41;font-size:12px}
  .header{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #a663cc;padding-bottom:20px;margin-bottom:20px}
  .logo{font-size:28px;font-weight:bold}.logo .g{color:#87d895}.logo .e{color:#393e41}
  .empresa{font-size:18px;font-weight:bold;color:#a663cc;margin-bottom:20px}
  .stats{display:grid;grid-template-columns:repeat(6,1fr);gap:10px;margin-bottom:25px}
  .stat{background:#f8f9fa;padding:12px;border-radius:8px;text-align:center}
  .stat-val{font-size:22px;font-weight:bold;color:#a663cc}
  .stat-val.green{color:#87d895}.stat-val.coral{color:#ff8361}.stat-val.gray{color:#9ca3af}
  .stat-label{font-size:10px;color:#666;margin-top:4px}
  h2{font-size:14px;border-bottom:2px solid #87d895;padding-bottom:6px;margin:20px 0 10px}
  table{width:100%;border-collapse:collapse;font-size:11px}
  th{background:#a663cc;color:white;padding:8px 6px;text-align:left}
  td{padding:6px;border-bottom:1px solid #eee}
  tr:nth-child(even){background:#f8f9fa}
  .footer{margin-top:30px;text-align:center;color:#999;font-size:10px;border-top:1px solid #eee;padding-top:15px}
  @media print{body{padding:20px}@page{margin:1cm}}
</style></head><body>
<div class="header"><div class="logo"><span class="g">360</span><span class="e">EDUCA</span></div><div>Reporte al: ${today}</div></div>
<div class="empresa">${empresa || 'Todas las empresas'}</div>
<div class="stats">
  <div class="stat"><div class="stat-val">${stats.total}</div><div class="stat-label">Total</div></div>
  <div class="stat"><div class="stat-val green">${stats.completados}</div><div class="stat-label">Completados</div></div>
  <div class="stat"><div class="stat-val coral">${stats.enProgreso}</div><div class="stat-label">En Progreso</div></div>
  <div class="stat"><div class="stat-val gray">${stats.sinIniciar}</div><div class="stat-label">Sin Iniciar</div></div>
  <div class="stat"><div class="stat-val">${stats.avanceProm}%</div><div class="stat-label">Avance Prom.</div></div>
  <div class="stat"><div class="stat-val green">${stats.califProm || '-'}</div><div class="stat-label">Calif. Prom.</div></div>
</div>
<h2>Resumen por Curso</h2>
<table><thead><tr><th>Curso</th><th>Alumnos</th><th>Avance Prom.</th><th>Calif. Prom.</th></tr></thead>
<tbody>${byCurso.map(c => `<tr><td><strong>${c.curso}</strong></td><td>${c.numAlumnos}</td><td>${c.avancePromedio}%</td><td>${c.califPromedio || '-'}</td></tr>`).join('')}</tbody></table>
<h2>Detalle de Alumnos (${data.length})</h2>
<table><thead><tr><th>Alumno</th><th>Curso</th><th>Avance</th><th>Calif.</th><th>Estado</th></tr></thead>
<tbody>${data.map(d => `<tr><td><strong>${d.nombreCompleto}</strong><br><small style="color:#666">${d.email}</small></td><td>${d.curso}</td><td>${d.avance}%</td><td>${d.calificacion || '-'}</td><td>${d.status === 'completado' ? '✅ Completado' : d.status === 'enProgreso' ? '🔄 En Progreso' : '⏳ Sin Iniciar'}</td></tr>`).join('')}</tbody></table>
<div class="footer">Generado por 360EDUCA - Sistema de Reportes de Capacitación | ${today}</div>
<script>window.onload=()=>window.print()</script>
</body></html>`);
  win.document.close();
};

export default function App() {
  const [data, setData] = useState(() => {
    try {
      const saved = localStorage.getItem('360educa_data');
      return saved ? JSON.parse(saved) : { baseInfo: [], baseProg: [], baseCal: [] };
    } catch { return { baseInfo: [], baseProg: [], baseCal: [] }; }
  });

  const [selectedEmpresa, setSelectedEmpresa] = useState('all');
  const [selectedCurso, setSelectedCurso] = useState('all');
  const [view, setView] = useState('dashboard');
  const [modal, setModal] = useState({ open: false, type: null });
  const [toast, setToast] = useState(null);

  useEffect(() => { 
    try { localStorage.setItem('360educa_data', JSON.stringify(data)); } catch {} 
  }, [data]);

  const notify = (msg) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  const handleUpload = (type, newData) => {
    const key = type === 'info' ? 'baseInfo' : type === 'prog' ? 'baseProg' : 'baseCal';
    setData(prev => {
      const merged = [...prev[key]];
      let added = 0, updated = 0;
      newData.forEach(row => {
        const idx = merged.findIndex(e => e.codigo === row.codigo);
        if (idx >= 0) { merged[idx] = { ...merged[idx], ...row }; updated++; }
        else { merged.push(row); added++; }
      });
      notify(`✅ ${added} nuevos, ${updated} actualizados`);
      return { ...prev, [key]: merged };
    });
  };

  const unified = useMemo(() => {
    return data.baseInfo.map(info => {
      const prog = data.baseProg.find(p => p.codigo === info.codigo) || {};
      const cal = data.baseCal.find(c => c.codigo === info.codigo) || {};
      const avance = prog.completed || 0;
      const calificacion = cal.finalScore || null;
      const status = avance === 100 ? 'completado' : avance > 0 ? 'enProgreso' : 'sinIniciar';
      return {
        ...info,
        nombreCompleto: info.nombreCompleto || `${info.nombre || ''} ${info.apellido || ''}`.trim() || info.email,
        fechaInicio: prog.startedAt || '-',
        ultimoIngreso: prog.lastSignIn || '-',
        avance,
        calificacion,
        status
      };
    });
  }, [data]);

  const empresas = [...new Set(unified.map(d => d.empresa).filter(Boolean))].sort();
  const cursos = [...new Set(unified.map(d => d.curso).filter(Boolean))].sort();

  const filtered = useMemo(() => {
    return unified.filter(d => {
      if (selectedEmpresa !== 'all' && d.empresa !== selectedEmpresa) return false;
      if (selectedCurso !== 'all' && d.curso !== selectedCurso) return false;
      return true;
    });
  }, [unified, selectedEmpresa, selectedCurso]);

  const byCurso = useMemo(() => {
    const g = {};
    filtered.forEach(d => {
      if (!g[d.curso]) g[d.curso] = { curso: d.curso, avances: [], califs: [] };
      g[d.curso].avances.push(d.avance);
      if (d.calificacion) g[d.curso].califs.push(d.calificacion);
    });
    return Object.values(g).map(x => ({
      curso: x.curso,
      numAlumnos: x.avances.length,
      avancePromedio: Math.round(x.avances.reduce((a, b) => a + b, 0) / x.avances.length) || 0,
      califPromedio: x.califs.length ? Math.round(x.califs.reduce((a, b) => a + b, 0) / x.califs.length) : 0
    }));
  }, [filtered]);

  const stats = useMemo(() => {
    const comp = filtered.filter(d => d.status === 'completado').length;
    const prog = filtered.filter(d => d.status === 'enProgreso').length;
    const sin = filtered.filter(d => d.status === 'sinIniciar').length;
    const avs = filtered.map(d => d.avance);
    const cals = filtered.filter(d => d.calificacion).map(d => d.calificacion);
    return {
      total: filtered.length,
      completados: comp,
      enProgreso: prog,
      sinIniciar: sin,
      avanceProm: avs.length ? Math.round(avs.reduce((a, b) => a + b, 0) / avs.length) : 0,
      califProm: cals.length ? Math.round(cals.reduce((a, b) => a + b, 0) / cals.length) : 0
    };
  }, [filtered]);

  const pieData = [
    { name: 'Completados', value: stats.completados, color: BRAND.green },
    { name: 'En Progreso', value: stats.enProgreso, color: BRAND.coral },
    { name: 'Sin Iniciar', value: stats.sinIniciar, color: '#d1d5db' }
  ].filter(d => d.value > 0);

  const today = new Date().toLocaleDateString('es-MX');
  const hasData = data.baseInfo.length > 0;

  const clearData = (type) => {
    if (!confirm(type === 'all' ? '¿Borrar TODOS los datos?' : '¿Borrar esta base?')) return;
    if (type === 'all') setData({ baseInfo: [], baseProg: [], baseCal: [] });
    else setData(p => ({ ...p, [type === 'info' ? 'baseInfo' : type === 'prog' ? 'baseProg' : 'baseCal']: [] }));
    notify('Datos eliminados');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {toast && (
        <div className="fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg bg-green-500 text-white flex items-center gap-2 animate-pulse">
          <CheckCircle2 size={18} />{toast}
        </div>
      )}

      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="text-2xl font-bold">
              <span style={{ color: BRAND.green }}>360</span>
              <span style={{ color: BRAND.darkGray }}>EDUCA</span>
            </div>
            <div className="hidden md:flex bg-gray-100 rounded-xl p-1">
              {['dashboard', 'detalle', 'datos'].map(v => (
                <button key={v} onClick={() => setView(v)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${view === v ? 'bg-white shadow-sm' : 'hover:bg-gray-200'}`} style={{ color: view === v ? BRAND.purple : BRAND.gray }}>
                  {v === 'datos' ? 'Gestión de Datos' : v.charAt(0).toUpperCase() + v.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500 hidden sm:block">Reporte: <strong style={{ color: BRAND.purple }}>{today}</strong></span>
            <Button variant="outline" size="sm" onClick={() => exportToExcel(filtered, selectedEmpresa !== 'all' ? selectedEmpresa : null, stats, byCurso)} disabled={!hasData}>
              <Table size={16} /><span className="hidden sm:inline">Excel</span>
            </Button>
            <Button size="sm" onClick={() => exportToPDF(filtered, selectedEmpresa !== 'all' ? selectedEmpresa : null, stats, byCurso)} disabled={!hasData}>
              <FileText size={16} /><span className="hidden sm:inline">PDF</span>
            </Button>
          </div>
        </div>
        {/* Mobile nav */}
        <div className="md:hidden flex bg-gray-100 mx-4 mb-3 rounded-xl p-1">
          {['dashboard', 'detalle', 'datos'].map(v => (
            <button key={v} onClick={() => setView(v)} className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium ${view === v ? 'bg-white shadow-sm' : ''}`} style={{ color: view === v ? BRAND.purple : BRAND.gray }}>
              {v === 'datos' ? 'Datos' : v.charAt(0).toUpperCase() + v.slice(1)}
            </button>
          ))}
        </div>
      </header>

      {/* Sin datos */}
      {!hasData && view !== 'datos' && (
        <div className="max-w-xl mx-auto px-4 py-20 text-center">
          <div className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center" style={{ backgroundColor: `${BRAND.purple}15` }}>
            <Database size={40} style={{ color: BRAND.purple }} />
          </div>
          <h2 className="text-2xl font-bold mb-3" style={{ color: BRAND.darkGray }}>¡Bienvenido a 360EDUCA!</h2>
          <p className="text-gray-500 mb-6">Para comenzar, carga tu Base de Información con los datos de tus alumnos.</p>
          <Button size="lg" onClick={() => setView('datos')}><Upload size={20} />Cargar mis datos</Button>
        </div>
      )}

      {/* Filtros */}
      {hasData && view !== 'datos' && (
        <div className="max-w-7xl mx-auto px-4 py-4">
          <Card className="p-4">
            <div className="flex flex-wrap items-center gap-4">
              <Filter size={18} style={{ color: BRAND.purple }} />
              <select value={selectedEmpresa} onChange={(e) => setSelectedEmpresa(e.target.value)} className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300">
                <option value="all">Todas las empresas ({empresas.length})</option>
                {empresas.map(e => <option key={e} value={e}>{e}</option>)}
              </select>
              <select value={selectedCurso} onChange={(e) => setSelectedCurso(e.target.value)} className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300">
                <option value="all">Todos los cursos ({cursos.length})</option>
                {cursos.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              {(selectedEmpresa !== 'all' || selectedCurso !== 'all') && (
                <button onClick={() => { setSelectedEmpresa('all'); setSelectedCurso('all'); }} className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1"><X size={14} />Limpiar</button>
              )}
            </div>
            {selectedEmpresa !== 'all' && (
              <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-2">
                <Building2 size={20} style={{ color: BRAND.purple }} />
                <span className="font-semibold" style={{ color: BRAND.darkGray }}>{selectedEmpresa}</span>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Dashboard */}
      {hasData && view === 'dashboard' && (
        <>
          <div className="max-w-7xl mx-auto px-4 py-2">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                { l: 'Total', v: stats.total, Icon: Users, c: BRAND.purple },
                { l: 'Completados', v: stats.completados, Icon: CheckCircle2, c: BRAND.green },
                { l: 'En Progreso', v: stats.enProgreso, Icon: Clock, c: BRAND.coral },
                { l: 'Sin Iniciar', v: stats.sinIniciar, Icon: AlertCircle, c: '#9ca3af' },
                { l: 'Avance Prom.', v: `${stats.avanceProm}%`, Icon: FileSpreadsheet, c: BRAND.purple },
                { l: 'Calif. Prom.', v: stats.califProm || '-', Icon: Award, c: BRAND.green }
              ].map((s, i) => (
                <Card key={i} className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${s.c}20` }}>
                      <s.Icon size={22} style={{ color: s.c }} />
                    </div>
                    <div>
                      <p className="text-2xl font-bold" style={{ color: s.c }}>{s.v}</p>
                      <p className="text-xs text-gray-500">{s.l}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          <div className="max-w-7xl mx-auto px-4 py-4 grid lg:grid-cols-5 gap-4">
            <Card className="lg:col-span-3 p-6">
              <h3 className="text-lg font-semibold mb-4" style={{ color: BRAND.darkGray }}>Avance y Calificación por Curso</h3>
              {byCurso.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <ComposedChart data={byCurso}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="curso" tick={{ fontSize: 10, fill: BRAND.gray }} />
                    <YAxis yAxisId="left" domain={[0, 100]} tick={{ fontSize: 10, fill: BRAND.gray }} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10, fill: BRAND.gray }} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }} />
                    <Legend />
                    <Bar yAxisId="left" dataKey="avancePromedio" name="Avance %" fill={BRAND.purple} radius={[4, 4, 0, 0]} />
                    <Bar yAxisId="left" dataKey="califPromedio" name="Calificación" fill={BRAND.green} radius={[4, 4, 0, 0]} />
                    <Line yAxisId="right" dataKey="numAlumnos" name="# Alumnos" stroke={BRAND.coral} strokeWidth={2} dot={{ fill: BRAND.coral }} />
                  </ComposedChart>
                </ResponsiveContainer>
              ) : <p className="text-center text-gray-400 py-24">Sin datos para mostrar</p>}
            </Card>
            <Card className="lg:col-span-2 p-6">
              <h3 className="text-lg font-semibold mb-4" style={{ color: BRAND.darkGray }}>Estado de Alumnos</h3>
              {pieData.length > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height={180}>
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={2} dataKey="value">
                        {pieData.map((e, i) => <Cell key={i} fill={e.color} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex justify-center gap-4 mt-2">
                    {pieData.map((e, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: e.color }} />
                        <span className="text-gray-600">{e.name}: <strong>{e.value}</strong></span>
                      </div>
                    ))}
                  </div>
                </>
              ) : <p className="text-center text-gray-400 py-20">Sin datos</p>}
            </Card>
          </div>

          {byCurso.length > 0 && (
            <div className="max-w-7xl mx-auto px-4 py-2 pb-8">
              <Card>
                <div className="px-6 py-4 border-b border-gray-100">
                  <h3 className="text-lg font-semibold" style={{ color: BRAND.darkGray }}>Resumen por Curso</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead style={{ backgroundColor: `${BRAND.purple}08` }}>
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold uppercase" style={{ color: BRAND.gray }}>Curso</th>
                        <th className="px-6 py-3 text-center text-xs font-semibold uppercase" style={{ color: BRAND.gray }}>Alumnos</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold uppercase" style={{ color: BRAND.gray }}>Avance Promedio</th>
                        <th className="px-6 py-3 text-center text-xs font-semibold uppercase" style={{ color: BRAND.gray }}>Calificación Promedio</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {byCurso.map(c => (
                        <tr key={c.curso} className="hover:bg-gray-50">
                          <td className="px-6 py-4 font-medium" style={{ color: BRAND.darkGray }}>{c.curso}</td>
                          <td className="px-6 py-4 text-center">
                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-semibold" style={{ backgroundColor: `${BRAND.purple}15`, color: BRAND.purple }}>
                              {c.numAlumnos}
                            </span>
                          </td>
                          <td className="px-6 py-4 w-48"><ScoreBar score={c.avancePromedio} /></td>
                          <td className="px-6 py-4 text-center">
                            <span className="px-3 py-1.5 rounded-lg text-sm font-semibold" style={{ backgroundColor: c.califPromedio >= 90 ? `${BRAND.green}20` : c.califPromedio >= 70 ? `${BRAND.coral}20` : '#f3f4f6', color: c.califPromedio >= 90 ? BRAND.green : c.califPromedio >= 70 ? BRAND.coral : BRAND.gray }}>
                              {c.califPromedio || '-'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          )}
        </>
      )}

      {/* Detalle */}
      {hasData && view === 'detalle' && (
        <div className="max-w-7xl mx-auto px-4 py-4 pb-8">
          <Card>
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-lg font-semibold" style={{ color: BRAND.darkGray }}>Detalle de Alumnos</h3>
              <span className="text-sm px-3 py-1 rounded-full" style={{ backgroundColor: `${BRAND.purple}15`, color: BRAND.purple }}>{filtered.length} registros</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead style={{ backgroundColor: `${BRAND.purple}08` }}>
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase" style={{ color: BRAND.gray }}>Alumno</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase" style={{ color: BRAND.gray }}>Curso</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase" style={{ color: BRAND.gray }}>Empresa</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase w-36" style={{ color: BRAND.gray }}>Avance</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold uppercase" style={{ color: BRAND.gray }}>Calif.</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase" style={{ color: BRAND.gray }}>Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filtered.map(d => (
                    <tr key={d.codigo} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <p className="font-medium" style={{ color: BRAND.darkGray }}>{d.nombreCompleto}</p>
                        <p className="text-xs text-gray-500">{d.email}</p>
                      </td>
                      <td className="px-4 py-3"><span className="px-2.5 py-1 rounded-lg text-xs font-medium" style={{ backgroundColor: `${BRAND.purple}15`, color: BRAND.purple }}>{d.curso}</span></td>
                      <td className="px-4 py-3 text-gray-600 max-w-[180px] truncate" title={d.empresa}>{d.empresa}</td>
                      <td className="px-4 py-3"><ScoreBar score={d.avance} /></td>
                      <td className="px-4 py-3 text-center">
                        {d.calificacion ? (
                          <span className="px-2.5 py-1 rounded-lg text-sm font-semibold" style={{ backgroundColor: d.calificacion >= 90 ? `${BRAND.green}20` : `${BRAND.coral}20`, color: d.calificacion >= 90 ? BRAND.green : BRAND.coral }}>
                            {d.calificacion}
                          </span>
                        ) : <span className="text-gray-400">-</span>}
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={d.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Gestión de Datos */}
      {view === 'datos' && (
        <div className="max-w-7xl mx-auto px-4 py-4 pb-8">
          <div className="grid md:grid-cols-3 gap-4 mb-6">
            {[
              { t: 'info', title: 'Base de Información', desc: 'Datos manuales: empresa, puesto, contacto', Icon: Users, color: BRAND.green, count: data.baseInfo.length },
              { t: 'prog', title: 'Base de Progreso', desc: 'De Thinkific: avance, fechas', Icon: FileSpreadsheet, color: BRAND.purple, count: data.baseProg.length },
              { t: 'cal', title: 'Base de Calificaciones', desc: 'De Thinkific: scores', Icon: Award, color: BRAND.coral, count: data.baseCal.length }
            ].map(b => (
              <Card key={b.t} className="p-6 hover:shadow-md transition-shadow">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${b.color}20` }}>
                    <b.Icon size={24} style={{ color: b.color }} />
                  </div>
                  <div>
                    <h4 className="font-semibold" style={{ color: BRAND.darkGray }}>{b.title}</h4>
                    <p className="text-sm" style={{ color: b.color }}>{b.count} registros</p>
                  </div>
                </div>
                <p className="text-xs text-gray-400 mb-4">{b.desc}</p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => setModal({ open: true, type: b.t })}>
                    <Upload size={14} />Cargar archivo
                  </Button>
                  {b.count > 0 && <Button variant="secondary" size="sm" onClick={() => clearData(b.t)}><Trash2 size={14} /></Button>}
                </div>
              </Card>
            ))}
          </div>

          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4" style={{ color: BRAND.darkGray }}>Instrucciones de Uso</h3>
            <div className="grid md:grid-cols-2 gap-6 text-sm text-gray-600">
              <div>
                <h4 className="font-medium mb-2 flex items-center gap-2" style={{ color: BRAND.purple }}><Upload size={16} />Carga de Datos</h4>
                <ol className="list-decimal list-inside space-y-1">
                  <li><strong>Primero:</strong> Carga la Base de Información (tu Excel)</li>
                  <li>Descarga los reportes de Thinkific</li>
                  <li>Sube Progreso y Calificaciones</li>
                  <li>El sistema actualiza automáticamente</li>
                </ol>
              </div>
              <div>
                <h4 className="font-medium mb-2 flex items-center gap-2" style={{ color: BRAND.purple }}><Download size={16} />Exportar Reportes</h4>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Filtra por empresa (opcional)</li>
                  <li>Clic en <strong>Excel</strong> o <strong>PDF</strong></li>
                  <li>Se descarga automáticamente</li>
                  <li>Envía el archivo a tu cliente</li>
                </ol>
              </div>
            </div>

            <div className="mt-6 p-4 rounded-xl" style={{ backgroundColor: `${BRAND.green}15` }}>
              <h4 className="font-medium mb-2" style={{ color: BRAND.green }}>💡 Lógica de Actualización</h4>
              <p className="text-sm text-gray-600">
                El <strong>código único = CURSO + EMAIL</strong>. Cuando subes un archivo nuevo:
              </p>
              <ul className="text-sm text-gray-600 mt-2 space-y-1 ml-4">
                <li>• Registro <strong>existente</strong> → Se <strong>actualiza</strong> (ej: 50% pasa a 100%)</li>
                <li>• Registro <strong>nuevo</strong> → Se <strong>agrega</strong></li>
                <li>• <strong>Nunca hay duplicados</strong></li>
              </ul>
            </div>

            {hasData && (
              <div className="mt-6 pt-6 border-t border-gray-100 flex justify-between items-center">
                <span className="text-sm text-gray-500">Total de registros unificados: <strong style={{ color: BRAND.purple }}>{unified.length}</strong></span>
                <Button variant="danger" size="sm" onClick={() => clearData('all')}><Trash2 size={16} />Borrar todos los datos</Button>
              </div>
            )}
          </Card>
        </div>
      )}

      <UploadModal
        isOpen={modal.open}
        onClose={() => setModal({ open: false, type: null })}
        onUpload={handleUpload}
        dataType={modal.type}
        existingCount={modal.type === 'info' ? data.baseInfo.length : modal.type === 'prog' ? data.baseProg.length : data.baseCal.length}
      />

      {/* Footer */}
      <footer className="border-t border-gray-200 bg-white mt-8">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="text-xl font-bold">
            <span style={{ color: BRAND.green }}>360</span>
            <span style={{ color: BRAND.darkGray }}>EDUCA</span>
          </div>
          <p className="text-xs text-gray-400">© 2026 360educa - Sistema de Reportes de Capacitación</p>
        </div>
      </footer>
    </div>
  );
}
