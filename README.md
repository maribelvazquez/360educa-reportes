# 360EDUCA - Sistema de Reportes de Capacitación

Sistema para generar reportes de avance y calificaciones de alumnos en programas de capacitación.

## 🚀 Cómo subir a Vercel (paso a paso)

### Opción A: Desde GitHub (Recomendada)

1. **Crea una cuenta en GitHub** (si no tienes): https://github.com
2. **Crea un nuevo repositorio**:
   - Clic en "New repository"
   - Nombre: `360educa-reportes`
   - Déjalo público
   - Clic en "Create repository"

3. **Sube los archivos**:
   - En tu nuevo repositorio, clic en "uploading an existing file"
   - Arrastra TODOS los archivos de esta carpeta
   - Clic en "Commit changes"

4. **Conecta con Vercel**:
   - Ve a https://vercel.com
   - Clic en "Sign up" → "Continue with GitHub"
   - Clic en "Add New..." → "Project"
   - Selecciona tu repositorio `360educa-reportes`
   - Clic en "Deploy"
   - ¡Listo! En 2 minutos tendrás tu URL

### Opción B: Subir directamente a Vercel

1. Ve a https://vercel.com
2. Crea una cuenta (puedes usar tu email)
3. Clic en "Add New..." → "Project"
4. Clic en "Upload" (en la parte inferior)
5. Arrastra la carpeta completa `360educa-vercel`
6. Clic en "Deploy"

## 📁 Estructura de archivos

```
360educa-vercel/
├── public/
│   └── favicon.svg
├── src/
│   ├── App.jsx          ← Aplicación principal
│   ├── main.jsx
│   └── index.css
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
└── README.md
```

## 🎨 Colores de marca

- Púrpura: #a663cc
- Verde: #87d895
- Coral: #ff8361
- Gris oscuro: #393e41

## 📋 Columnas esperadas en los archivos

### Base de Información (tu Excel)
- CURSO
- EMPRESA
- NOMBRE
- APELLIDO
- EMAIL
- PUESTO
- TELÉFONO
- FECHA DE CARGA
- CORREO JEFE

### Base de Progreso (Thinkific)
- CURSO
- EMAIL
- % COMPLETED
- STARTED AT
- LAST SIGN IN

### Base de Calificaciones (Thinkific)
- CURSO
- EMAIL ADDRESS
- FINAL SCORE

## ❓ Soporte

Si tienes problemas, contacta a tu desarrollador o abre un issue en GitHub.
