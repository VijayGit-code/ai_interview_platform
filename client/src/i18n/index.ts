import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

const en = {
  nav: { dashboard: 'Dashboard', resume: 'Resume Analyzer', roadmap: 'Career Roadmap', interview: 'Mock Interview', jobs: 'Jobs', applications: 'Applications', analytics: 'Analytics', profile: 'Profile', postJob: 'Post a Job', myJobs: 'My Jobs', search: 'AI Candidate Search', users: 'Users', allJobs: 'All Jobs', logout: 'Log out' },
  common: { loading: 'Loading…', save: 'Save', cancel: 'Cancel', apply: 'Apply', search: 'Search', noData: 'Nothing here yet' },
  auth: { welcome: 'Welcome back', login: 'Log in', signup: 'Create account', email: 'Email', password: 'Password', forgot: 'Forgot password?', name: 'Full name', company: 'Company name' },
  dash: { complete: 'Complete', jobsApplied: 'Jobs Applied', interviews: 'Interviews Completed', ats: 'ATS Score', skill: 'Skill Rating', activity: 'Recent Activity', profile: 'Profile Completion' },
  landing: { title: 'Land your next role with AI', subtitle: 'ATS-ready resumes, AI mock interviews, personalised roadmaps and smart hiring — in one platform.', cta: 'Get started free' },
};
const hi = {
  nav: { dashboard: 'डैशबोर्ड', resume: 'रिज़्यूमे विश्लेषक', roadmap: 'करियर रोडमैप', interview: 'मॉक इंटरव्यू', jobs: 'नौकरियाँ', applications: 'आवेदन', analytics: 'विश्लेषण', profile: 'प्रोफ़ाइल', postJob: 'नौकरी पोस्ट करें', myJobs: 'मेरी नौकरियाँ', search: 'AI उम्मीदवार खोज', users: 'उपयोगकर्ता', allJobs: 'सभी नौकरियाँ', logout: 'लॉग आउट' },
  common: { loading: 'लोड हो रहा है…', save: 'सहेजें', cancel: 'रद्द करें', apply: 'आवेदन करें', search: 'खोजें', noData: 'अभी कुछ नहीं है' },
  auth: { welcome: 'वापसी पर स्वागत है', login: 'लॉग इन', signup: 'खाता बनाएँ', email: 'ईमेल', password: 'पासवर्ड', forgot: 'पासवर्ड भूल गए?', name: 'पूरा नाम', company: 'कंपनी का नाम' },
  dash: { complete: 'पूर्ण', jobsApplied: 'आवेदन की गई नौकरियाँ', interviews: 'पूर्ण इंटरव्यू', ats: 'ATS स्कोर', skill: 'कौशल रेटिंग', activity: 'हाल की गतिविधि', profile: 'प्रोफ़ाइल पूर्णता' },
  landing: { title: 'AI के साथ अपनी अगली नौकरी पाएँ', subtitle: 'ATS-तैयार रिज़्यूमे, AI मॉक इंटरव्यू, व्यक्तिगत रोडमैप और स्मार्ट हायरिंग — एक ही प्लेटफ़ॉर्म पर।', cta: 'मुफ़्त शुरू करें' },
};
const es = {
  nav: { dashboard: 'Panel', resume: 'Analizador de CV', roadmap: 'Hoja de ruta', interview: 'Entrevista simulada', jobs: 'Empleos', applications: 'Solicitudes', analytics: 'Analíticas', profile: 'Perfil', postJob: 'Publicar empleo', myJobs: 'Mis empleos', search: 'Búsqueda IA', users: 'Usuarios', allJobs: 'Todos los empleos', logout: 'Salir' },
  common: { loading: 'Cargando…', save: 'Guardar', cancel: 'Cancelar', apply: 'Postular', search: 'Buscar', noData: 'Aún no hay nada' },
  auth: { welcome: 'Bienvenido de nuevo', login: 'Iniciar sesión', signup: 'Crear cuenta', email: 'Correo', password: 'Contraseña', forgot: '¿Olvidaste tu contraseña?', name: 'Nombre completo', company: 'Empresa' },
  dash: { complete: 'Completo', jobsApplied: 'Empleos solicitados', interviews: 'Entrevistas completadas', ats: 'Puntaje ATS', skill: 'Nivel de habilidad', activity: 'Actividad reciente', profile: 'Perfil completado' },
  landing: { title: 'Consigue tu próximo empleo con IA', subtitle: 'CV compatibles con ATS, entrevistas simuladas, hojas de ruta y contratación inteligente en una plataforma.', cta: 'Empieza gratis' },
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: { en: { translation: en }, hi: { translation: hi }, es: { translation: es } },
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
    detection: { order: ['localStorage', 'navigator'], caches: ['localStorage'] },
  });

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'es', label: 'Español' },
];
export default i18n;
