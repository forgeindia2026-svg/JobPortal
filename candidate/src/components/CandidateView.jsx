import React, { useState, useEffect } from 'react';
import {
  MapPin, Briefcase, Building2, ChevronRight, Sparkles, ArrowLeft, Search,
  Code, TrendingUp, Headphones, Award, X, Wallet, User, Clock, Banknote, IndianRupee, ShieldCheck, CheckCircle2, Layers, Zap
} from 'lucide-react';
import JobDetailModal from './JobDetailModal';
import AboutBankGallery from './AboutBankGallery';
import FicTrainingCostDisplay from './FicTrainingCostDisplay';
import CandidateLandingGrid from './CandidateLandingGrid';
import ApplicationModal from './ApplicationModal';
import CandidateDashboard from './CandidateDashboard';
import fallbackJobsData from '../fallback_jobs.json';
import fallbackItProcessesData from '../fallback_it_processes.json';

const getCompanyColor = (name) => {
  const lowerName = (name || '').toLowerCase();
  if (lowerName.includes('idfc')) return '#991b1b';
  if (lowerName.includes('bandhan')) return '#0369a1';
  if (lowerName.includes('hdfc')) return '#1d4ed8';
  if (lowerName.includes('aditya birla')) return '#b91c1c';
  if (lowerName.includes('kotak')) return '#003366';
  if (lowerName.includes('mahindra finance')) return '#e11d48';
  if (lowerName.includes('axis')) return '#831843';
  if (lowerName.includes('icici')) return '#ea580c';
  if (lowerName.includes('yes bank')) return '#0284c7';
  if (lowerName.includes('tata aig')) return '#1e3a8a';
  if (lowerName.includes('suryoday')) return '#ea580c';
  if (lowerName.includes('hero')) return '#b91c1c';
  if (lowerName.includes('fic') || lowerName.includes('it training') || lowerName.includes('software')) return '#4f46e5';
  return '#ea580c';
};

const FALLBACK_CATEGORIES = [
  {
    id: 'cat_banking',
    name: 'Banking & Financial Services',
    description: 'Premier positions in retail banking, NBFCs, microfinance, wealth management, and insurance.',
    icon: 'Building2',
    status: 'Active'
  },
  {
    id: 'cat_it',
    name: 'IT & Software Development',
    description: 'Software engineering, cloud infrastructure, QA testing, UI/UX, and data analytics.',
    icon: 'Code',
    status: 'Active'
  },
  {
    id: 'cat_sales',
    name: 'Sales & Marketing',
    description: 'Business development, direct sales, field marketing, and digital marketing.',
    icon: 'TrendingUp',
    status: 'Active'
  },
  {
    id: 'cat_bpo',
    name: 'BPO & Customer Support',
    description: 'Inbound/outbound customer support, telesales, and technical desk operations.',
    icon: 'Headphones',
    status: 'Active'
  },
  {
    id: 'cat_nonit',
    name: 'Non-IT & Operations',
    description: 'Back-office administration, logistics, HR operations, and store management.',
    icon: 'Briefcase',
    status: 'Active'
  }
];

const FALLBACK_COMPANIES = [
  {
    id: 'comp_axis',
    categoryId: 'cat_banking',
    name: 'Axis Bank',
    logo: '/logos/axis_bank.svg',
    description: 'Leading private sector bank in India offering retail, corporate, and international banking services.',
    website: 'https://www.axisbank.com'
  },
  {
    id: 'comp_idfc',
    categoryId: 'cat_banking',
    name: 'IDFC First Bank',
    logo: '/logos/idfc_first_bank.svg',
    description: 'Tech-first Indian bank providing innovative banking products and customer-centric financial solutions.',
    website: 'https://www.idfcfirstbank.com'
  },
  {
    id: 'comp_kotak',
    categoryId: 'cat_banking',
    name: 'Kotak Mahindra Bank',
    logo: '/logos/kotak_bank.png',
    description: 'Full-service commercial bank delivering personal, corporate, and investment banking solutions.',
    website: 'https://www.kotak.com'
  },
  {
    id: 'comp_bandhan',
    categoryId: 'cat_banking',
    name: 'Bandhan Bank',
    logo: '/logos/bandhan_bank.png',
    description: 'Fast-growing universal bank focused on inclusive banking and microfinance across India.',
    website: 'https://www.bandhanbank.com'
  },
  {
    id: 'comp_birla',
    categoryId: 'cat_banking',
    name: 'Aditya Birla Capital',
    logo: '/logos/aditya_birla.jpg',
    description: 'Financial services umbrella brand for Aditya Birla Group businesses.',
    website: 'https://www.adityabirlacapital.com'
  },
  {
    id: 'comp_mahindra_fin',
    categoryId: 'cat_banking',
    name: 'Mahindra Finance',
    logo: '/logos/mahindra_finance.svg',
    description: 'Leading Non-Banking Financial Company (NBFC) in India specializing in rural and semi-urban financial services.',
    website: 'https://www.mahindrafinance.com'
  },
  {
    id: 'comp_suryoday',
    categoryId: 'cat_banking',
    name: 'Suryoday Small Finance Bank',
    logo: '/logos/suryoday.webp',
    description: 'Scheduled commercial bank providing inclusive retail and microfinance banking products across India.',
    website: 'https://www.suryodaybank.com'
  },
  {
    id: 'comp_techm',
    categoryId: 'cat_it',
    name: 'Tech Mahindra',
    logo: '/logos/tech_mahindra.svg',
    description: 'Global IT services provider offering digital transformation and consulting.',
    website: 'https://www.techmahindra.com'
  }
];

const FALLBACK_JOBS = Array.isArray(fallbackJobsData) && fallbackJobsData.length > 0 ? fallbackJobsData : [
  {
    id: 'job_axis_am',
    title: 'Assistance Manager',
    companyId: 'comp_axis',
    companyName: 'Axis Bank',
    companyLogo: '/logos/axis_bank.svg',
    categoryId: 'cat_banking',
    categoryName: 'Banking & Financial Services',
    location: 'Chennai / Coimbatore / Madurai',
    salary: '₹3.5 LPA - ₹5.0 LPA',
    jobType: 'Full Time',
    qualification: 'Any Graduate / Postgraduate',
    experience: '0 - 2 Years',
    ageLimit: '18 - 28 Years',
    trainingPeriod: 'Phase 1: 15 Days (Classroom Training) / Phase 2: 15 Days (On Job Training - OJT)',
    description: 'Responsible for driving retail banking operations, customer onboarding, and branch financial services.',
    status: 'Active'
  },
  {
    id: 'job_mahindra_so',
    title: 'Sales Officer - Rural Finance',
    companyId: 'comp_mahindra_fin',
    companyName: 'Mahindra Finance',
    companyLogo: '/logos/mahindra_finance.svg',
    categoryId: 'cat_banking',
    categoryName: 'Banking & Financial Services',
    location: 'Trichy / Salem / Vellore',
    salary: '₹3.0 LPA - ₹4.5 LPA',
    jobType: 'Full Time',
    qualification: 'Graduate in any discipline',
    experience: '0 - 3 Years',
    ageLimit: '20 - 29 Years',
    trainingPeriod: 'Phase 1: 10 Days Training / Phase 2: 10 Days Field Immersion',
    description: 'Handle vehicle financing, tractor loans, and rural customer relationship management.',
    status: 'Active'
  },
  {
    id: 'job_fic_hr_wfo',
    title: 'FIC HR Executive (Work From Office)',
    companyId: 'comp_fic_hr',
    companyName: 'FIC HR Hiring',
    companyLogo: '/logo.png',
    categoryId: 'cat_nonit',
    categoryName: 'Non-IT & Operations',
    location: 'Bangalore',
    salary: '₹30,000 - ₹35,000 / Month',
    salarySubtext: 'From 7th Month Onwards | Full Salary ₹30,000 - ₹35,000/month',
    jobType: 'Full Time',
    qualification: 'Any Graduate / Postgraduate',
    experience: 'Fresher & Experienced',
    trainingPeriod: '6 Months',
    trainingTitle: '6 Months Training',
    trainingSubtext: '6 Months Paid Training Period',
    stipendTitle: 'STIPEND ₹15,000',
    stipendSubtext: '₹15,000 per month during 6-month training',
    bondPeriod: '3 Years Agreement',
    originalsRequired: 'Original Documents + 2 Cheque Leaves Must Submit',
    description: 'FIC HR Hiring (Work From Office): 6 Months Training with ₹15,000/month stipend. From 7th month onwards full salary ₹30,000 - ₹35,000/month. 3 Years Agreement, Original Documents & 2 Cheque Leaves submission required.',
    status: 'Active'
  },
  {
    id: 'job_fic_hr_wfh',
    title: 'FIC HR Executive (Work From Home)',
    companyId: 'comp_fic_hr',
    companyName: 'FIC HR Hiring',
    companyLogo: '/logo.png',
    categoryId: 'cat_nonit',
    categoryName: 'Non-IT & Operations',
    location: 'Work From Home',
    salary: '₹12,000 / Month',
    salarySubtext: 'From 7th Month Onwards | Full Salary ₹12,000/month',
    jobType: 'Work From Home',
    qualification: 'Any Graduate / Postgraduate',
    experience: 'Fresher & Experienced',
    trainingPeriod: '6 Months',
    trainingTitle: '6 Months Training',
    trainingSubtext: '6 Months Paid Training Period',
    stipendTitle: 'STIPEND ₹8,000',
    stipendSubtext: '₹8,000 per month during 6-month training',
    description: 'FIC HR Hiring (Work From Home): 6 Months Training with ₹8,000/month stipend. From 7th month onwards full salary ₹12,000/month.',
    status: 'Active'
  }
];

const findFicBankMatch = (list, bankParam) => {
  if (!bankParam || !Array.isArray(list)) return null;
  const raw = String(bankParam).trim();
  const low = raw.toLowerCase();
  const slug = low.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return (
    list.find(c => String(c.id || '').toLowerCase() === low) ||
    list.find(c => String(c.name || '').toLowerCase().trim() === low) ||
    list.find(c => String(c.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') === slug) ||
    list.find(c => String(c.name || '').toLowerCase().includes(low)) ||
    null
  );
};

export default function CandidateView({
  API_URL,
  currentUser,
  activeView = 'browse',
  onChangeView,
  initialTrackMobile = '',
  targetJobId,
  onClearTargetJob,
  targetCategory,
  onClearTargetCategory,
  targetFicBank,
  onClearTargetFicBank,
  isEnquiryMode = false
}) {
  const [activeTab, setActiveTab] = useState(activeView === 'track' ? 'my_apps' : 'browse'); // 'browse' or 'my_apps'

  useEffect(() => {
    setActiveTab(activeView === 'track' ? 'my_apps' : 'browse');
  }, [activeView]);
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [companies, setCompanies] = useState(FALLBACK_COMPANIES);
  const [jobs, setJobs] = useState(FALLBACK_JOBS);
  const [selectedCategory, setSelectedCategory] = useState(() => {
    if (!targetCategory) return null;
    const q = String(targetCategory).toLowerCase().trim();
    const found = FALLBACK_CATEGORIES.find(c =>
      c.id === q ||
      c.id === `cat_${q}` ||
      (c.name || '').toLowerCase().includes(q)
    );
    if (found) return found;
    if (q === 'banking' || q === 'cat_banking') {
      return { id: 'cat_banking', name: 'Banking & Financial Services' };
    }
    return null;
  });
  const [selectedCompany, setSelectedCompany] = useState(() => {
    const q = String(targetCategory || '').toLowerCase().trim();
    if (q === 'fic_hr' || q === 'fic_hr_hiring') {
      return {
        id: 'comp_fic_hr',
        categoryId: 'cat_nonit',
        name: 'FIC HR Hiring',
        logo: '/logo.png',
        description: 'Forge India Connect HR Recruitment — Work From Office & Work From Home opportunities with 6-month paid training.'
      };
    }
    return null;
  });
  const [loading, setLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [viewingJob, setViewingJob] = useState(null);
  const [applyingJob, setApplyingJob] = useState(null);
  const [userApplications, setUserApplications] = useState([]);
  const [enquiryVideos, setEnquiryVideos] = useState([]);
  const [videosLoading, setVideosLoading] = useState(false);

  const isPaidProcessTarget = ['fic_banking_training', 'fic_banking'].includes(String(targetCategory || '').toLowerCase().trim());

  // FIC Training dedicated view state ('bank_selection', 'fic_details', 'it_training', or null)
  const [ficView, setFicView] = useState(() => {
    const q = String(targetCategory || '').toLowerCase().trim();
    if (['fic_it', 'it_placement', 'internship', 'fic_it_internship', 'it_course', 'course', 'fic_it_course'].includes(q)) {
      return 'it_training';
    }
    if (targetFicBank && findFicBankMatch(FALLBACK_COMPANIES, targetFicBank)) {
      return null;
    }
    if (!targetJobId && (q === 'fic_banking_training' || q === 'fic_banking' || targetFicBank)) {
      return 'bank_selection';
    }
    const hash = window.location.hash.replace('#', '');
    return hash || null;
  });

  useEffect(() => {
    const currentHash = window.location.hash.replace('#', '');
    const newHash = ficView || '';
    if (currentHash !== newHash) {
      if (newHash) {
        window.history.pushState(window.history.state, '', `#${newHash}`);
      } else {
        window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
      }
    }
  }, [ficView]);

  useEffect(() => {
    const handlePopState = () => {
      const hash = window.location.hash.replace('#', '');
      const q = String(targetCategory || '').toLowerCase().trim();
      if (!hash && isEnquiryMode && ['fic_it', 'it_placement', 'internship', 'fic_it_internship', 'it_course', 'course', 'fic_it_course'].includes(q)) {
        return;
      }
      setFicView(hash || null);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isEnquiryMode, targetCategory]);
  const [selectedFicBank, setSelectedFicBank] = useState(() => {
    if (targetFicBank) {
      return findFicBankMatch(FALLBACK_COMPANIES, targetFicBank);
    }
    return null;
  });
  const [itProcesses, setItProcesses] = useState(Array.isArray(fallbackItProcessesData) && fallbackItProcessesData.length > 0 ? fallbackItProcessesData : []);
  const [selectedItProcessId, setSelectedItProcessId] = useState(null);
  const [selectedItCategory, setSelectedItCategory] = useState(() => {
    const q = String(targetCategory || '').toLowerCase().trim();
    if (q === 'internship' || q === 'fic_it_internship') return 'Internship';
    if (q === 'it_course' || q === 'course' || q === 'fic_it_course') return 'Course';
    return 'Placement';
  }); // 'Placement', 'Course', 'Internship'

  useEffect(() => {
    fetchInitialData();
    if (isEnquiryMode && String(targetCategory || '').toLowerCase().trim() === 'videos') {
      setVideosLoading(true);
      fetch(`${API_URL}/api/videos`)
        .then(r => r.ok ? r.json() : [])
        .then(data => { if (Array.isArray(data)) setEnquiryVideos(data); })
        .catch(() => { })
        .finally(() => setVideosLoading(false));
    }
  }, []);

  // Scroll to top when views change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [ficView, selectedCompany, viewingJob]);

  // Handle mobile hardware back button and page navigation
  useEffect(() => {
    const handlePopState = (e) => {
      const state = e.state;
      if (viewingJob) {
        if (!state || (state.page !== 'job_details' && !state.subView)) {
          setViewingJob(null);
        }
      } else if (ficView) {
        if (isEnquiryMode && targetCategory && ['fic_it', 'it_placement', 'internship', 'fic_it_internship', 'it_course', 'course', 'fic_it_course'].includes(String(targetCategory).toLowerCase())) {
          return;
        }
        if (!state || (state.page !== 'fic_banks' && state.page !== 'fic_details' && state.page !== 'it_training')) {
          setFicView(null);
        }
      } else if (selectedCompany) {
        if (isEnquiryMode && ['fic_hr', 'fic_hr_hiring'].includes(String(targetCategory || '').toLowerCase().trim())) {
          return;
        }
        if (!state || state.page !== 'company') {
          setSelectedCompany(null);
        }
      } else if (selectedCategory) {
        if (isEnquiryMode && targetCategory) {
          return;
        }
        if (!state || state.page !== 'category') {
          setSelectedCategory(null);
          if (onClearTargetCategory) onClearTargetCategory();
        }
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [viewingJob, selectedCompany, ficView, selectedCategory]);

  const handleOpenFicBankSelection = () => {
    window.history.pushState({ page: 'fic_banks' }, '');
    setFicView('bank_selection');
  };

  const handleOpenItTraining = (category = 'Placement') => {
    setSelectedItCategory(category);
    window.history.pushState({ page: 'it_training' }, '');
    setFicView('it_training');
    if (itProcesses.length > 0 && !selectedItProcessId) {
      setSelectedItProcessId(itProcesses[0].id);
    }
  };

  const handleOpenFicBankDetails = (comp) => {
    const bankCat = categories.find(c => c.id === 'cat_banking' || (c.name || '').toLowerCase().includes('banking')) || { id: 'cat_banking', name: 'Banking & Financial Services' };
    setSelectedCategory(bankCat);
    handleCompanyClick({ ...comp, isFicFlow: true, categoryId: bankCat.id });
    setFicView(null);
  };

  const handleCompanyClick = (comp) => {
    window.history.pushState({ page: 'company' }, '');
    setSelectedCompany(comp);
  };

  const handleViewJobDetails = (job) => {
    window.history.pushState({ page: 'job_details' }, '');
    const resolvedFicFlow = Boolean(
      job?.isFicFlow ||
      ficView ||
      selectedCompany?.isFicFlow ||
      isPaidProcessTarget
    );
    setViewingJob(resolvedFicFlow ? { ...job, isFicFlow: true } : job);
  };

  const handleBackFromJobDetails = () => {
    if (window.history.state && window.history.state.page === 'job_details') {
      window.history.back();
    } else {
      setViewingJob(null);
    }
  };

  const fetchInitialData = async () => {
    try {
      const fetchCategories = fetch(`${API_URL}/api/categories`)
        .then(res => res.ok ? res.json() : null)
        .then(cats => {
          if (Array.isArray(cats) && cats.length > 0) {
            setCategories(cats);
            // Retain landing page categories view by default
            if (targetCategory) {
              const q = String(targetCategory).toLowerCase().trim();
              const matchedCat = cats.find(c =>
                c.id === q ||
                c.id === `cat_${q}` ||
                (c.name || '').toLowerCase().includes(q)
              );
              if (matchedCat) {
                setSelectedCategory(matchedCat);
              }
            }
          }
        })
        .catch(err => console.error('Categories fetch error:', err));

      const fetchCompanies = fetch(`${API_URL}/api/companies`)
        .then(res => res.ok ? res.json() : null)
        .then(comps => {
          if (Array.isArray(comps) && comps.length > 0) {
            setCompanies(comps);
            if (targetFicBank) {
              const matchedBank = findFicBankMatch(comps, targetFicBank);
              if (matchedBank) {
                const bankCat = { id: 'cat_banking', name: 'Banking & Financial Services' };
                setSelectedCategory(bankCat);
                setSelectedCompany({ ...matchedBank, isFicFlow: true, categoryId: bankCat.id });
                setFicView(null);
              } else {
                setFicView('bank_selection');
              }
            } else if (!targetJobId && ['fic_banking_training', 'fic_banking'].includes(String(targetCategory || '').toLowerCase().trim())) {
              setFicView('bank_selection');
            }
          }
        })
        .catch(err => console.error('Companies fetch error:', err));

      const fetchJobs = fetch(`${API_URL}/api/jobs?scope=public`)
        .then(res => res.ok ? res.json() : null)
        .then(jbs => {
          if (Array.isArray(jbs) && jbs.length > 0) {
            setJobs(jbs);
          }
        })
        .catch(err => console.error('Jobs fetch error:', err));

      const fetchIt = fetch(`${API_URL}/api/it-training-processes`)
        .then(res => res.ok ? res.json() : null)
        .then(itData => {
          if (Array.isArray(itData)) {
            setItProcesses(itData);
            if (itData.length > 0) {
              setSelectedItProcessId(itData[0].id);
            }
            if (targetCategory) {
              const q = String(targetCategory).toLowerCase().trim();
              if (q === 'fic_it' || q === 'it_placement') {
                setSelectedItCategory('Placement');
                setFicView('it_training');
              } else if (q === 'internship' || q === 'fic_it_internship') {
                setSelectedItCategory('Internship');
                setFicView('it_training');
              } else if (q === 'it_course' || q === 'course' || q === 'fic_it_course') {
                setSelectedItCategory('Course');
                setFicView('it_training');
              }
            }
          }
        })
        .catch(err => console.error('IT processes fetch error:', err));

      let fetchTarget = Promise.resolve();
      if (targetJobId) {
        fetchTarget = fetch(`${API_URL}/api/jobs/${targetJobId}?scope=public`)
          .then(res => res.ok ? res.json() : null)
          .then(single => {
            if (single && single.id) {
              setJobs(prevJobs => {
                const exists = prevJobs.some(j => String(j.id).toLowerCase() === String(single.id).toLowerCase());
                return exists ? prevJobs.map(j => String(j.id).toLowerCase() === String(single.id).toLowerCase() ? single : j) : [single, ...prevJobs];
              });
            }
          })
          .catch(() => { });
      }

      await Promise.allSettled([fetchCategories, fetchCompanies, fetchJobs, fetchIt, fetchTarget]);
    } catch (err) {
      console.error('Error loading candidate data:', err);
    } finally {
      setIsInitialLoading(false);
    }
  };

  const convertItProcToJob = (proc, processList = null) => ({
    id: proc.id,
    title: (proc.itCategory === 'Course' || proc.itCategory === 'Internship') ? (proc.role || 'Software Engineer Trainee') : (proc.processName ? `${proc.role || 'Software Engineer Trainee'} (${proc.processName.toUpperCase()})` : (proc.role || 'Software Engineer Trainee')),
    rawRole: proc.role || 'Software Engineer Trainee',
    processName: proc.processName ? proc.processName.toUpperCase() : '',
    companyName: proc.itCategory === 'Course' ? 'FIC IT Courses' : proc.itCategory === 'Internship' ? 'FIC Free IT Internship' : proc.itCategory === 'Fast Track' ? 'FIC Fast Track IT Training' : 'FIC IT Training & Placement',
    companyLogo: '/logo.png',
    categoryName: 'IT & Software Development',
    categoryId: 'cat_it',
    itCategory: proc.itCategory || 'Placement', isFicFlow: (proc.itCategory || 'Placement') !== 'Internship',
    programName: `${proc.processName}: ${proc.programTitle || (proc.itCategory === 'Fast Track' ? 'FIC Fast Track IT Training & 100% Placement' : 'FIC IT Training & 100% Placement Programme')}`,
    salary: proc.salary || '4.0 LPA + Incentives',
    experience: 'Fresher & Experience',
    location: proc.location || 'PAN INDIA',
    trainingPeriod: proc.trainingPeriod || '6 Months',
    trainingTitle: proc.trainingPeriod || '6 Months',
    trainingSubtext: proc.trainingSubtext || '3 Months Classroom Training | 3 Months Real Project Training',
    stipend: `STIPEND ₹${proc.stipend || '12,000'}`,
    stipendTitle: `STIPEND ₹${proc.stipend || '12,000'}`,
    stipendSubtext: proc.stipendSubtext || `₹${proc.stipend || '12,000'} per month during training`,
    trainingFee: proc.trainingFee || '1.6 LPA',
    feeRefundType: '100% Placement Guarantee',
    feeRefundDetails: '100% money back guarantee upon successful training completion',
    bondPeriod: proc.bondPeriod || '1 Year Bond',
    originalsRequired: proc.originalsRequired || 'Originals Need to Submit',
    description: proc.description || (proc.itCategory === 'Course'
      ? `ROLE: ${proc.role || 'Software Engineer Trainee'} | Program: ${proc.programTitle || 'FIC IT Training Courses'} | Training Duration: ${proc.trainingPeriod || '3 Months'}.`
      : proc.itCategory === 'Internship'
        ? `ROLE: ${proc.role || 'Software Engineer Trainee'} | Program: ${proc.programTitle || 'FIC Free IT Internship'} | Training Duration: ${proc.trainingPeriod || '3 Months'} | Stipend: ₹${proc.stipend || '0'}.`
        : proc.itCategory === 'Fast Track'
          ? `ROLE: ${proc.role || 'Software Engineer Trainee'} | Program: ${proc.programTitle || 'FIC Fast Track IT Training'} | Training Duration: ${proc.trainingPeriod || '3 Months'} | Stipend: ₹${proc.stipend || '12,000'} | Bond: ${proc.bondPeriod || '1 Year Bond'} | Originals: ${proc.originalsRequired || 'Originals Need to Submit'}.`
          : `ROLE: ${proc.role || 'Software Engineer Trainee'} | Program: ${proc.programTitle || 'FIC IT Training'} | Training Duration: ${proc.trainingPeriod || '6 Months'} | Stipend: ₹${proc.stipend || '12,000'} | Bond: ${proc.bondPeriod || '1 Year Bond'} | Originals: ${proc.originalsRequired || 'Originals Need to Submit'}.`),
    responsibilities: [
      'Complete comprehensive software development and full stack curriculum.',
      'Work on live enterprise projects under guidance of senior technical leads.',
      'Participate in mock technical interviews, system design sessions, and client presentations.',
      'Clear evaluation rounds and get deployed to hiring partner tech firms.'
    ],
    requirements: (proc.itCategory === 'Course' || proc.itCategory === 'Internship') ? [
      'Any Degree (B.E, B.Tech, B.Sc, BCA, MCA, M.Tech) with interest in IT careers.',
      'Basic logical thinking, computer fundamentals, and readiness to learn.'
    ] : [
      'Any Degree (B.E, B.Tech, B.Sc, BCA, MCA, M.Tech) with interest in IT careers.',
      'Basic logical thinking, computer fundamentals, and readiness to learn.',
      `Agreement to program terms: ${proc.bondPeriod || '1 Year Bond'}.`,
      `${proc.originalsRequired || 'Originals Need to Submit'} for document verification.`
    ],
    documentsRequired: [
      '10th & 12th Marksheets',
      'Degree Certificate / Consolidated Marksheet',
      'Aadhar Card & PAN Card',
      'Recent Passport Size Photos'
    ],
    interviewSteps: (proc.selectionSteps && proc.selectionSteps.length > 0) ? proc.selectionSteps : [
      { stepNumber: 1, title: 'Screening & Registration', description: 'Application review and initial profile shortlisting' },
      { stepNumber: 2, title: 'Technical Assessment', description: 'Basic coding, problem solving and aptitude round' },
      { stepNumber: 3, title: 'Technical & HR Interview', description: 'Discussion with hiring manager & interview clearance' },
      { stepNumber: 4, title: 'Batch Onboarding', description: 'Offer letter issuance, document submission, and training commencement' }
    ],
    trainingPhases: (proc.trainingPhases && proc.trainingPhases.length > 0) ? proc.trainingPhases : (
      (proc.trainingSubtext && proc.trainingSubtext.includes('|')) ? [
        { title: 'Phase 1 Training', duration: proc.trainingSubtext.split('|')[0].trim(), mode: 'Classroom Training', stipend: `STIPEND ₹${proc.stipend || '12,000'}` },
        { title: 'Phase 2 Training', duration: proc.trainingSubtext.split('|')[1].trim(), mode: 'Real Project Training (OJT)', stipend: `STIPEND ₹${proc.stipend || '12,000'}` }
      ] : [
        { title: 'Phase 1 Training', duration: proc.trainingPeriod || '3 Months', mode: 'Classroom Training', stipend: `STIPEND ₹${proc.stipend || '12,000'}` },
        { title: 'Phase 2 Training', duration: '3 Months', mode: 'Real Project Training (OJT)', stipend: `STIPEND ₹${proc.stipend || '12,000'}` }
      ]
    ),
    itProcessList: (processList && processList.length > 0) ? processList : itProcesses
  });

  const getGroupedItRoles = () => {
    const groups = [];
    itProcesses
      .filter(proc => (proc.itCategory || 'Placement') === selectedItCategory)
      .forEach(proc => {
        const rawRole = (proc.role || 'Software Developer Trainee').trim();
        const normKey = rawRole.toLowerCase()
          .replace(/\btrainee\b/gi, '')
          .replace(/\bengineer\b/gi, 'developer')
          .replace(/[^a-z0-9]/g, '')
          .trim() || 'softwaredeveloper';

        let group = groups.find(g => g.normKey === normKey);
        if (!group) {
          group = {
            role: rawRole,
            normKey: normKey,
            processes: [],
            primaryProcess: proc
          };
          groups.push(group);
        }
        group.processes.push(proc);
      });

    // Ensure all processes in each group are sorted strictly by process number (PROCESS 1, PROCESS 2, PROCESS 3)
    groups.forEach(g => {
      g.processes.sort((a, b) => {
        const numA = (String(a.processName || '').match(/\d+/) || [999])[0];
        const numB = (String(b.processName || '').match(/\d+/) || [999])[0];
        return parseInt(numA, 10) - parseInt(numB, 10);
      });
      // Always guarantee primaryProcess is explicitly PROCESS 1 (fallback to index 0)
      g.primaryProcess = g.processes.find(p => (String(p.processName || '').match(/\d+/) || [''])[0] === '1') || g.processes[0];
    });

    return groups;
  };

  const renderItTickerBanner = () => {
    const rolesList = getGroupedItRoles();
    const tickerData = rolesList.length > 0 ? rolesList.map((g, idx) => ({
      name: g.role,
      tag: `${g.processes.length} Active Tracks`,
      color: ['#60a5fa', '#4ade80', '#f472b6', '#fef08a', '#a78bfa', '#38bdf8'][idx % 6]
    })) : [
      { name: 'Software Developer Trainee', tag: '🔥 3 Tracks Active', color: '#60a5fa' },
      { name: 'Full Stack Developer', tag: '⚡ High CTC 9 LPA', color: '#4ade80' },
      { name: 'Java Developer', tag: '🎯 Spring & Microservices', color: '#fbcfe8' },
      { name: 'Python Developer', tag: '🚀 AI & Data Pipelines', color: '#fef08a' },
      { name: 'MERN Stack Developer', tag: '✨ React & Node.js', color: '#a78bfa' }
    ];

    return (
      <div className="bank-ticker-banner-container" style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #1e3a8a 100%)',
        boxShadow: '0 8px 20px rgba(37, 99, 235, 0.2)',
        borderRadius: '14px',
        padding: '10px 1.25rem',
        marginTop: '1.5rem',
        marginBottom: '0.75rem',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        border: '1px solid rgba(59, 130, 246, 0.35)',
        width: '100% !important',
        marginLeft: '0 !important',
        marginRight: '0 !important'
      }}>
        <div style={{ overflow: 'hidden', width: '100%', position: 'relative' }}>
          <div className="bank-ticker-track" style={{
            display: 'flex',
            whiteSpace: 'nowrap',
            width: 'max-content',
            animation: 'bankTicker 14s linear infinite'
          }}>
            {[1, 2].map(group => (
              <div key={group} style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', paddingRight: '1.5rem' }}>
                {tickerData.map((item, i) => (
                  <div
                    key={i}
                    onClick={handleOpenItTraining}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      cursor: 'pointer',
                      fontSize: '0.85rem',
                      color: '#ffffff',
                      fontWeight: 700,
                      background: 'rgba(255, 255, 255, 0.08)',
                      padding: '5px 14px',
                      borderRadius: '8px',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      transition: 'background 0.2s ease'
                    }}
                  >
                    <Code size={15} color={item.color} />
                    <span>{item.name}</span>
                    <span style={{ fontSize: '0.725rem', color: item.color, background: 'rgba(0,0,0,0.35)', padding: '2px 8px', borderRadius: '12px' }}>
                      {item.tag}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const fetchUserApplications = async () => {
    try {
      const candId = currentUser?.candidateId || currentUser?.id;
      const url = candId ? `${API_URL}/api/applications?candidateId=${candId}` : `${API_URL}/api/applications`;
      const res = await fetch(url);
      const data = await res.json();
      if (Array.isArray(data)) {
        setUserApplications(data);
      }
    } catch (err) {
      console.error('Error fetching candidate apps:', err);
    }
  };

  useEffect(() => {
    fetchUserApplications();
  }, [currentUser]);

  const formatTrainingSummaryTag = (trainingPeriod) => {
    if (!trainingPeriod || typeof trainingPeriod !== 'string') return null;
    const parts = trainingPeriod.split('|').map(p => p.trim()).filter(Boolean);
    if (parts.length > 1) {
      const firstPhase = parts[0].replace(/^Phase\s*\d+\s*:\s*/i, '');
      const durationMatch = firstPhase.match(/([\d\-\s]+(?:month|mon|m|year|yr|w|week|day|d)s?)/i);
      if (durationMatch) {
        return `🎓 Training: ${durationMatch[1].trim()} (${parts.length} Phases)`;
      }
      return `🎓 Training: ${parts.length} Structured Phases`;
    }
    const clean = trainingPeriod.replace(/^Phase\s*\d+\s*:\s*/i, '');
    if (clean.length > 30) {
      return `🎓 Training Program Included`;
    }
    return `🎓 Training: ${clean}`;
  };

  const getLogoUrl = (compName, compLogo) => {
    const fallbackMap = {
      'Axis Bank': '/logos/axis_bank.svg',
      'IDFC First Bank': '/logos/idfc_first_bank.svg',
      'Kotak Mahindra Bank': '/logos/kotak_bank.png',
      'Bandhan Bank': '/logos/bandhan_bank.png',
      'Aditya Birla Capital': '/logos/aditya_birla.jpg',
      'Mahindra Finance': '/logos/mahindra_finance.svg',
      'Tech Mahindra': '/logos/tech_mahindra.svg',
      'HDFC Life': '/logos/Hdfc.jpg',
      'TATA AIG': '/logos/tata_aig.png',
      'YES Bank': '/logos/Yes_Bank_Logo.jpg',
      'Suryoday Small Finance Bank': '/logos/suryoday.webp',
      'Hero Housing Finance': '/logos/hero_housing_finance.webp',
      'FIC IT Training & Placement': '/logo.png',
      'FIC IT Training': '/logo.png',
      'FIC HR Hiring': '/logo.png',
      'FIc Hiring': '/logo.png',
      'FIC Hiring': '/logo.png',
      'FIC': '/logo.png'
    };

    const normalizedName = String(compName || '').trim().toLowerCase();
    const matchedFallback =
      fallbackMap[compName] ||
      Object.entries(fallbackMap).find(([k]) => k.toLowerCase() === normalizedName)?.[1] ||
      (/\bfic\b/i.test(normalizedName) ? '/logo.png' : '');
    if (matchedFallback) {
      return matchedFallback;
    }
    if (!compLogo) return '';
    if (typeof compLogo === 'string' && compLogo.includes('/logos/')) {
      const filename = compLogo.split('/').pop();
      return `/logos/${filename}`;
    }
    if (typeof compLogo === 'string' && compLogo.endsWith('/logo.png')) {
      return '/logo.png';
    }
    return compLogo;
  };

  const getCategoryStyle = (catId, catName) => {
    const nameLower = (catName || '').toLowerCase();
    const idLower = (catId || '').toLowerCase();

    if (idLower.includes('banking') || nameLower.includes('banking')) {
      return {
        shadow: '0 12px 28px -4px rgba(16, 185, 129, 0.45)',
        badgeBg: 'rgba(255, 255, 255, 0.25)',
        badgeText: '#ffffff',
        borderAccent: '#059669',
        cardBg: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
        textColor: '#ffffff',
        mutedText: 'rgba(255, 255, 255, 0.9)',
        btnBg: '#ffffff',
        btnColor: '#047857',
        icon: <Building2 size={28} color="#047857" />,
        iconBg: '#ffffff'
      };
    }
    if (idLower.includes('it') || nameLower.includes('it') || nameLower.includes('software')) {
      return {
        shadow: '0 12px 28px -4px rgba(139, 92, 246, 0.45)',
        badgeBg: 'rgba(255, 255, 255, 0.25)',
        badgeText: '#ffffff',
        borderAccent: '#7c3aed',
        cardBg: 'linear-gradient(135deg, #6d28d9 0%, #8b5cf6 100%)',
        textColor: '#ffffff',
        mutedText: 'rgba(255, 255, 255, 0.9)',
        btnBg: '#ffffff',
        btnColor: '#6d28d9',
        icon: <Code size={28} color="#6d28d9" />,
        iconBg: '#ffffff'
      };
    }
    if (idLower.includes('sales') || nameLower.includes('sales') || nameLower.includes('marketing')) {
      return {
        shadow: '0 12px 28px -4px rgba(249, 115, 22, 0.45)',
        badgeBg: 'rgba(255, 255, 255, 0.25)',
        badgeText: '#ffffff',
        borderAccent: '#ea580c',
        cardBg: 'linear-gradient(135deg, #c2410c 0%, #f97316 100%)',
        textColor: '#ffffff',
        mutedText: 'rgba(255, 255, 255, 0.9)',
        btnBg: '#ffffff',
        btnColor: '#c2410c',
        icon: <TrendingUp size={28} color="#c2410c" />,
        iconBg: '#ffffff'
      };
    }
    if (idLower.includes('bpo') || nameLower.includes('bpo') || nameLower.includes('customer')) {
      return {
        shadow: '0 12px 28px -4px rgba(236, 72, 153, 0.45)',
        badgeBg: 'rgba(255, 255, 255, 0.25)',
        badgeText: '#ffffff',
        borderAccent: '#db2777',
        cardBg: 'linear-gradient(135deg, #be185d 0%, #ec4899 100%)',
        textColor: '#ffffff',
        mutedText: 'rgba(255, 255, 255, 0.9)',
        btnBg: '#ffffff',
        btnColor: '#be185d',
        icon: <Headphones size={28} color="#be185d" />,
        iconBg: '#ffffff'
      };
    }
    if (idLower.includes('nonit') || nameLower.includes('non-it') || nameLower.includes('operation')) {
      return {
        shadow: '0 12px 28px -4px rgba(245, 158, 11, 0.45)',
        badgeBg: 'rgba(255, 255, 255, 0.25)',
        badgeText: '#ffffff',
        borderAccent: '#d97706',
        cardBg: 'linear-gradient(135deg, #b45309 0%, #f59e0b 100%)',
        textColor: '#ffffff',
        mutedText: 'rgba(255, 255, 255, 0.9)',
        btnBg: '#ffffff',
        btnColor: '#b45309',
        icon: <Briefcase size={28} color="#b45309" />,
        iconBg: '#ffffff'
      };
    }

    return {
      shadow: '0 12px 28px -4px rgba(6, 182, 212, 0.45)',
      badgeBg: 'rgba(255, 255, 255, 0.25)',
      badgeText: '#ffffff',
      borderAccent: '#0284c7',
      cardBg: 'linear-gradient(135deg, #0369a1 0%, #06b6d4 100%)',
      textColor: '#ffffff',
      mutedText: 'rgba(255, 255, 255, 0.9)',
      btnBg: '#ffffff',
      btnColor: '#0369a1',
      icon: <Award size={28} color="#0369a1" />,
      iconBg: '#ffffff'
    };
  };

  const companyPriorityMap = {
    'YES Bank': 0,
    'IDFC First Bank': 1,
    'Bandhan Bank': 2,
    'HDFC Life': 3,
    'Aditya Birla Capital': 4,
    'Kotak Mahindra Bank': 5,
    'Mahindra Finance': 6,
    'Axis Bank': 7,
    'TATA AIG': 8,
    'Suryoday Small Finance Bank': 9
  };

  const rawCompanies = selectedCategory
    ? companies.filter(c => c.categoryId === selectedCategory.id)
    : companies;

  const filteredCompanies = [...rawCompanies].sort((a, b) => {
    const orderA = a.displayOrder !== undefined && a.displayOrder !== null && a.displayOrder !== ''
      ? Number(a.displayOrder)
      : (companyPriorityMap[a.name] !== undefined ? companyPriorityMap[a.name] : 99);
    const orderB = b.displayOrder !== undefined && b.displayOrder !== null && b.displayOrder !== ''
      ? Number(b.displayOrder)
      : (companyPriorityMap[b.name] !== undefined ? companyPriorityMap[b.name] : 99);
    if (orderA !== orderB) return orderA - orderB;
    return (a.name || '').localeCompare(b.name || '');
  });

  const filteredJobs = jobs.filter(job => {
    if (job.status && !['active', 'hold on'].includes(job.status.toLowerCase())) return false;
    if (selectedCategory && job.categoryId !== selectedCategory.id) return false;
    if (selectedCompany && job.companyId !== selectedCompany.id) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = job.title?.toLowerCase().includes(q);
      const matchLoc = job.location?.toLowerCase().includes(q);
      const matchComp = job.companyName?.toLowerCase().includes(q);
      return matchTitle || matchLoc || matchComp;
    }
    return true;
  }).sort((a, b) => {
    const compA = a.companyName || (selectedCompany ? selectedCompany.name : '');
    const compB = b.companyName || (selectedCompany ? selectedCompany.name : '');

    // Axis Bank specific order: 1. Assistant Manager, 2. Relationship Executive / Senior Relationship Executive gold loan officer, 3. CASA process
    const isAxisA = compA.toLowerCase().includes('axis');
    const isAxisB = compB.toLowerCase().includes('axis');
    if (isAxisA && isAxisB) {
      const getAxisPriority = (title) => {
        const t = (title || '').toLowerCase();
        if (t.includes('assist')) return 1;
        if (t.includes('gold loan') || t.includes('relationship executive')) return 2;
        if (t.includes('casa')) return 3;
        return 99;
      };
      const diff = getAxisPriority(a.title) - getAxisPriority(b.title);
      if (diff !== 0) return diff;
    }

    // By explicit order field if defined
    if (a.order !== undefined && b.order !== undefined && a.order !== b.order) {
      return Number(a.order) - Number(b.order);
    }

    const isAdityaA = compA.toLowerCase().includes('aditya birla');
    const isAdityaB = compB.toLowerCase().includes('aditya birla');

    if (isAdityaA && isAdityaB) {
      const getPriority = (title) => {
        const t = (title || '').toLowerCase();
        if (t.includes('direct')) return 1;
        if (t.includes('agency')) return 2;
        if (t.includes('banca')) return 3;
        return 99;
      };
      return getPriority(a.title) - getPriority(b.title);
    }
    return 0;
  });

  const handleApplyClick = (job) => {
    if (job?.status && job.status.toLowerCase() === 'hold on') {
      alert('This job is currently hold on. Applications are temporarily paused.');
      return;
    }
    setViewingJob(null);
    setApplyingJob({ ...job, isFicFlow: Boolean(job?.isFicFlow || ficView || selectedCompany?.isFicFlow || isPaidProcessTarget || job?.categoryId === 'cat_it' || (job?.itCategory && job.itCategory !== 'Internship') || /fic it|it training|fast track it|fic courses/i.test(String(job?.companyName || ''))) });
  };

  const isAlreadyApplied = (jobId) => {
    return userApplications.some(a => a.jobId === jobId && a.status !== 'Payment Pending');
  };


  const handleLandingCardSelect = (cardKey) => {
    if (cardKey === 'banking') {
      const bankCat = categories.find(c => c.id === 'cat_banking' || (c.name || '').toLowerCase().includes('banking')) || { id: 'cat_banking', name: 'Banking & Financial Services' };
      window.history.pushState({ page: 'category', categoryId: bankCat.id }, '');
      setSelectedCategory(bankCat);
    } else if (cardKey === 'fic_banking_training') {
      handleOpenFicBankSelection();
    } else if (cardKey === 'fic_it_placement') {
      handleOpenItTraining('Placement');
    } else if (cardKey === 'mnc_it') {
      const mncCat = { id: 'cat_mnc_it', name: 'MNC IT Jobs', isMnc: true };
      window.history.pushState({ page: 'category', categoryId: mncCat.id }, '');
      setSelectedCategory(mncCat);
    } else if (cardKey === 'fic_it_course') {
      handleOpenItTraining('Course');
    } else if (cardKey === 'fic_it_internship') {
      handleOpenItTraining('Internship');
    } else if (cardKey === 'fic_hr_hiring') {
      const hrComp = companies.find(c => c.id === 'comp_fic_hr') || {
        id: 'comp_fic_hr',
        categoryId: 'cat_nonit',
        name: 'FIC HR Hiring',
        logo: '/logo.png',
        description: 'Forge India Connect HR Recruitment — Work From Office & Work From Home opportunities with 6-month paid training.'
      };
      window.history.pushState({ page: 'company', companyId: hrComp.id }, '');
      setSelectedCompany(hrComp);
    }
  };

  const goToCategoriesPage = () => {
    setSelectedCategory(null);
    setSelectedCompany(null);
    if (onClearTargetCategory) onClearTargetCategory();
  };

  const goToCompaniesPage = () => {
    if (selectedCompany?.isFicFlow) {
      setSelectedFicBank(null);
      setSelectedCompany(null);
      setSelectedCategory(null);
      setFicView('bank_selection');
      return;
    }
    if (window.history.state && window.history.state.page === 'company') {
      window.history.back();
    } else {
      setSelectedCompany(null);
    }
  };

  return (
    <div className="candidate-portal-wrapper">
      {/* Navigation Sub-Header Removed per user request */}

      {activeTab === 'my_apps' ? (
        <CandidateDashboard
          candidate={currentUser}
          API_URL={API_URL}
          initialMobile={initialTrackMobile}
          onBrowseJobs={() => {
            setActiveTab('browse');
            if (onChangeView) onChangeView('browse');
          }}
        />
      ) : (isEnquiryMode && String(targetCategory || '').toLowerCase().trim() === 'videos') ? (
        <div className="section-container animate-fade" style={{ paddingBottom: '3rem' }}>
          <div className="section-header" style={{ marginBottom: '1.5rem' }}>
            <div>
              <h2 className="section-title">FIC Informational Videos</h2>
              <p className="section-subtitle">Watch the videos below to learn more about our programs and career opportunities.</p>
            </div>
          </div>

          {videosLoading ? (
            <div className="portal-loading-card">
              <div className="spinner"></div>
              <span>Loading videos...</span>
            </div>
          ) : enquiryVideos.length === 0 ? (
            <div className="empty-state-card">
              <h4>No Videos Available</h4>
              <p>Please check back shortly or contact your HR representative.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
              {enquiryVideos.map((v) => {
                const ytMatch = String(v.videoUrl || '').match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
                return (
                  <div key={v.id} style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 4px 16px rgba(15, 23, 42, 0.06)', display: 'flex', flexDirection: 'column' }}>
                    {ytMatch ? (
                      <iframe
                        src={`https://www.youtube.com/embed/${ytMatch[1]}`}
                        title={v.title}
                        style={{ width: '100%', height: '220px', border: 'none' }}
                        allowFullScreen
                      />
                    ) : (
                      <video src={v.videoUrl} controls style={{ width: '100%', height: '220px', background: '#000' }} />
                    )}
                    <div style={{ padding: '1.1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
                      <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, color: '#0f172a' }}>{v.title}</h3>
                      {v.description && (
                        <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569', lineHeight: 1.5 }}>{v.description}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : viewingJob ? (
        <div className="section-container animate-fade" style={{ paddingBottom: '3rem' }}>
          <JobDetailModal
            job={viewingJob}
            onClose={handleBackFromJobDetails}
            onApplyClick={handleApplyClick}
            isAlreadyApplied={isAlreadyApplied(viewingJob.id)}
            isFullPage={true}
            itProcesses={(viewingJob.categoryId === 'cat_it' || viewingJob.itCategory || (viewingJob.companyName && (viewingJob.companyName.includes('FIC IT') || viewingJob.companyName.includes('IT Training')))) ? (viewingJob.itProcessList || []) : []}
            onSelectItProcess={(proc) => handleViewJobDetails(convertItProcToJob(proc, viewingJob.itProcessList && viewingJob.itProcessList.length > 0 ? viewingJob.itProcessList : []))}
            isDirectJobLink={Boolean(targetJobId)}
            onExploreAll={onClearTargetJob}
            isEnquiryMode={isEnquiryMode}
          />
        </div>
      ) : targetJobId ? (
        <div className="section-container animate-fade" style={{ paddingBottom: '3rem', maxWidth: '820px', margin: '0 auto' }}>
          {(() => {
            const singleJob = jobs.find(j => String(j.id).toLowerCase() === String(targetJobId).toLowerCase()) ||
              (itProcesses.length > 0 ? (() => {
                const p = itProcesses.find(it => String(it.id).toLowerCase() === String(targetJobId).toLowerCase());
                return p ? convertItProcToJob(p, itProcesses) : null;
              })() : null);

            if (!singleJob) {
              if (isInitialLoading) {
                return (
                  <div style={{ background: '#ffffff', borderRadius: '16px', padding: '3.5rem 1.5rem', textAlign: 'center', border: '1.5px solid #e2e8f0', boxShadow: '0 4px 20px rgba(0,0,0,0.04)' }}>
                    <div style={{ width: '40px', height: '40px', border: '3.5px solid #f1f5f9', borderTopColor: '#0284c7', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 1.25rem' }} />
                    <h3 style={{ fontSize: '1.25rem', color: '#0f172a', fontWeight: 800, marginBottom: '0.5rem' }}>
                      Loading Job Opening...
                    </h3>
                    <p style={{ color: '#64748b', fontSize: '0.9rem', margin: 0 }}>
                      Fetching verified job details, please wait a moment.
                    </p>
                  </div>
                );
              }

              return (
                <div style={{ background: '#ffffff', borderRadius: '16px', padding: '2.5rem 1.5rem', textAlign: 'center', border: '1.5px solid #e2e8f0', boxShadow: '0 4px 20px rgba(0,0,0,0.04)' }}>
                  <Briefcase size={48} color="#94a3b8" style={{ margin: '0 auto 1rem' }} />
                  <h3 style={{ fontSize: '1.25rem', color: '#0f172a', fontWeight: 800, marginBottom: '0.5rem' }}>
                    Job Opening Not Found
                  </h3>
                  <p style={{ color: '#64748b', fontSize: '0.9rem', maxWidth: '450px', margin: '0 auto 1.5rem' }}>
                    This specific job link may have expired or is currently not active. You can explore all our current openings.
                  </p>
                  <button
                    className="btn-primary"
                    onClick={onClearTargetJob}
                    style={{ padding: '10px 20px', borderRadius: '10px', fontSize: '0.9rem' }}
                  >
                    Explore All Openings
                  </button>
                </div>
              );
            }

            const compColor = getCompanyColor(singleJob.companyName);
            const applied = isAlreadyApplied(singleJob.id);
            const matchedComp = companies.find(c => c.id === singleJob.companyId || (c.name || '').toLowerCase() === (singleJob.companyName || '').toLowerCase());
            const effectiveSingleJob = isPaidProcessTarget ? { ...singleJob, isFicFlow: true } : singleJob;

            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {/* HIGHLIGHTED JOB CARD */}
                <div
                  className="job-card-vibrant animate-fade"
                  style={{
                    background: `linear-gradient(135deg, ${compColor} 0%, ${compColor}dd 100%)`,
                    border: '1.5px solid rgba(255,255,255,0.2)',
                    borderRadius: '16px',
                    padding: '1.75rem',
                    color: '#ffffff',
                    boxShadow: `0 12px 36px ${compColor}66`,
                    cursor: 'pointer'
                  }}
                  onClick={() => handleViewJobDetails(effectiveSingleJob)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                      {getLogoUrl(singleJob.companyName, singleJob.companyLogo) ? (
                        <img
                          src={getLogoUrl(singleJob.companyName, singleJob.companyLogo)}
                          alt={singleJob.companyName}
                          style={{ width: '56px', height: '56px', objectFit: 'contain', background: '#fff', borderRadius: '12px', padding: '6px', border: '2px solid rgba(255,255,255,0.6)' }}
                        />
                      ) : (
                        <div style={{ width: '56px', height: '56px', borderRadius: '12px', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Building2 size={28} />
                        </div>
                      )}
                      <div>
                        <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: '#ffffff' }}>
                          {singleJob.title}
                        </h2>
                        <div style={{ fontSize: '0.95rem', color: 'rgba(255,255,255,0.9)', fontWeight: 600, marginTop: '2px' }}>
                          {singleJob.companyName}{!isPaidProcessTarget && <> • <span style={{ color: '#fed7aa', fontWeight: 700 }}>{singleJob.categoryName}</span></>}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {isPaidProcessTarget && (singleJob.title || '').toLowerCase().includes('hdfc') && (
                        <img
                          src="/logos/Hdfc.jpg"
                          alt="HDFC Bank"
                          style={{ width: '48px', height: '48px', objectFit: 'contain', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.5)', background: '#fff', flexShrink: 0 }}
                        />
                      )}
                      {!isPaidProcessTarget && (
                        <span style={{ background: 'rgba(255,255,255,0.22)', border: '1px solid rgba(255,255,255,0.3)', padding: '6px 14px', borderRadius: '24px', fontSize: '0.85rem', fontWeight: 700 }}>
                          {singleJob.jobType || 'Full Time'}
                        </span>
                      )}
                    </div>
                  </div>

                  {isPaidProcessTarget ? (
                    <>
                      <div className="job-tags-container" style={{ marginBottom: '0.85rem' }}>
                        {singleJob.status && singleJob.status.toLowerCase() === 'hold on' && (
                          <span style={{
                            background: '#fef3c7',
                            color: '#92400e',
                            border: '1.5px solid #f59e0b',
                            padding: '3px 10px',
                            borderRadius: '20px',
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            boxShadow: '0 2px 6px rgba(0,0,0,0.12)'
                          }}>
                            ⏸️ Hold On
                          </span>
                        )}
                        <span className="tag-pill tag-exp" style={{ background: 'rgba(255,255,255,0.15)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.3)' }}>
                          <Briefcase size={13} /> {singleJob.experience || 'Fresher & Experienced'}
                        </span>
                        <span className="tag-pill tag-salary-vibrant" style={{ background: 'rgba(167, 243, 208, 0.2)', color: '#a7f3d0', border: '1px solid rgba(167, 243, 208, 0.3)' }}>
                          {singleJob.salary}
                        </span>
                        {singleJob.trainingPeriod && (
                          <span className="tag-pill tag-training" title={singleJob.trainingPeriod} style={{ background: 'rgba(253, 230, 138, 0.2)', color: '#fde047', border: '1px solid rgba(253, 230, 138, 0.3)' }}>
                            {formatTrainingSummaryTag(singleJob.trainingPeriod)}
                          </span>
                        )}
                      </div>

                      <div
                        style={{
                          marginBottom: '1.25rem',
                          background: 'rgba(255, 255, 255, 0.96)',
                          color: '#0f172a',
                          borderRadius: '12px',
                          padding: '1rem',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.75rem',
                          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.14)',
                          cursor: 'pointer'
                        }}
                      >
                        {singleJob.programName && (
                          <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f172a', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
                            {singleJob.programName}
                          </div>
                        )}

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '8px' }}>
                          {!isEnquiryMode && (
                            <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px', padding: '8px 12px' }}>
                              <span style={{ fontSize: '0.68rem', color: '#1e40af', fontWeight: 800, textTransform: 'uppercase', display: 'block' }}>
                                💰 FIC TRAINING COST
                              </span>
                              <FicTrainingCostDisplay
                                job={singleJob}
                                fallbackCost={matchedComp?.trainingFee || '2,20,000'}
                                valueStyle={{ fontSize: '1.05rem', fontWeight: 800, color: '#1d4ed8', display: 'block', marginTop: '2px' }}
                              />
                            </div>
                          )}
                          <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '8px', padding: '8px 12px' }}>
                            <span style={{ fontSize: '0.68rem', color: '#047857', fontWeight: 800, textTransform: 'uppercase', display: 'block' }}>
                              ⏱️ FIC TRAINING PERIOD
                            </span>
                            <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#047857', display: 'block', marginTop: '2px' }}>
                              {singleJob.ficTrainingPeriod || matchedComp?.trainingPeriod || '120 days'}
                            </span>
                          </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                          <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                            🗺️ 4-STEP PAYMENT ROADMAP
                          </span>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '6px' }}>
                            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '6px 8px' }}>
                              <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#2563eb' }}>Step 1: 50% Advance Payment</div>
                              <div style={{ fontSize: '0.7rem', color: '#475569', marginTop: '1px' }}>Starting the process 50% payment advance</div>
                            </div>
                            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '6px 8px' }}>
                              <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#2563eb' }}>Step 2: Document Submission</div>
                              <div style={{ fontSize: '0.7rem', color: '#475569', marginTop: '1px' }}>Document submission for verification</div>
                            </div>
                            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '6px 8px' }}>
                              <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#2563eb' }}>Step 3: Training Program</div>
                              <div style={{ fontSize: '0.7rem', color: '#475569', marginTop: '1px' }}>Training & preparation sessions</div>
                            </div>
                            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '6px 8px' }}>
                              <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#2563eb' }}>Step 4: Balance Payment</div>
                              <div style={{ fontSize: '0.7rem', color: '#475569', marginTop: '1px' }}>After selected 50% payment</div>
                            </div>
                          </div>
                        </div>

                        <div style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #eff6ff 100%)', border: '1px solid #86efac', borderRadius: '8px', padding: '7px 10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Award size={16} color="#16a34a" style={{ flexShrink: 0 }} />
                          <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#14532d' }}>
                            100% Placement Guarantee or Full Refund
                          </span>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      {(() => {
                        const showProgramCostHere =
                          (singleJob.id === 'job_fic_hr_wfo' || singleJob.id === 'job_1797957069908') &&
                          Boolean(singleJob.trainingFee || singleJob.interviewCrackFee);
                        const programCostText = String(singleJob.trainingFee || singleJob.interviewCrackFee || '').trim();
                        const formattedProgramCost = programCostText.startsWith('₹') ? programCostText : `₹${programCostText}`;

                        return (
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '1.5rem', background: 'rgba(0,0,0,0.15)', padding: '1rem', borderRadius: '12px' }}>
                            {showProgramCostHere ? (
                              <div style={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '12px', alignItems: 'start' }}>
                                <div>
                                  <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', fontWeight: 700 }}>Salary Package</div>
                                  <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#fef08a', marginTop: '2px' }}>{singleJob.salary}</div>
                                </div>
                                <div>
                                  <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', fontWeight: 700 }}>Program Cost</div>
                                  <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#a7f3d0', marginTop: '2px' }}>{formattedProgramCost}</div>
                                  {singleJob.feeRefundType && (
                                    <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.85)', fontWeight: 600, marginTop: '2px' }}>
                                      ({singleJob.feeRefundType})
                                    </div>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <div>
                                <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', fontWeight: 700 }}>Salary Package</div>
                                <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#fef08a', marginTop: '2px' }}>{singleJob.salary}</div>
                              </div>
                            )}
                            <div>
                              <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', fontWeight: 700 }}>Location</div>
                              <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#ffffff', marginTop: '2px' }}>{singleJob.location}</div>
                            </div>
                            <div>
                              <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', fontWeight: 700 }}>Experience</div>
                              <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#ffffff', marginTop: '2px' }}>{singleJob.experience || 'Fresher & Experienced'}</div>
                            </div>
                            <div>
                              <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', fontWeight: 700 }}>Qualification</div>
                              <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#ffffff', marginTop: '2px' }}>{singleJob.qualification || 'Any Degree'}</div>
                            </div>
                          </div>
                        );
                      })()}

                      {singleJob.trainingPeriod && (
                        <div style={{ background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.25)', padding: '10px 14px', borderRadius: '10px', fontSize: '0.85rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Award size={18} color="#fef08a" />
                          <span><strong>Training:</strong> {singleJob.trainingPeriod}</span>
                        </div>
                      )}
                    </>
                  )}

                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewJobDetails(effectiveSingleJob);
                      }}
                      style={{
                        flex: 1,
                        background: '#ffffff',
                        color: compColor,
                        border: 'none',
                        padding: '12px 20px',
                        borderRadius: '10px',
                        fontWeight: 800,
                        fontSize: '0.95rem',
                        cursor: 'pointer',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px'
                      }}
                    >
                      View Full Details & Roadmap →
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!applied) handleApplyClick(effectiveSingleJob);
                      }}
                      disabled={applied}
                      style={{
                        background: applied ? '#64748b' : '#22c55e',
                        color: '#ffffff',
                        border: 'none',
                        padding: '12px 24px',
                        borderRadius: '10px',
                        fontWeight: 800,
                        fontSize: '0.95rem',
                        cursor: applied ? 'default' : 'pointer',
                        boxShadow: applied ? 'none' : '0 4px 14px rgba(34, 197, 94, 0.4)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px'
                      }}
                    >
                      {applied ? (isEnquiryMode ? 'Already Enquired' : 'Already Applied') : (isEnquiryMode ? 'Enquiry Now' : 'Apply Now')}
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      ) : ficView === 'bank_selection' ? (
        /* DEDICATED FULL PAGE 1: FIC TRAINING BANK SELECTION */
        <div className="section-container animate-fade" style={{ paddingBottom: '3rem' }}>
          <div style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 4px 20px rgba(15, 23, 42, 0.05)', maxWidth: '640px', margin: '0 auto' }}>

            {/* HEADER MATCHING USER REFERENCE */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1.5px solid #e2e8f0', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: 'linear-gradient(135deg, #1e40af, #3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(30, 64, 175, 0.25)' }}>
                  <Award size={24} color="#ffffff" />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: 0, lineHeight: 1.2 }}>
                    FIC Training 100% Placement or Refund
                  </h3>
                  <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '4px 0 0 0' }}>
                    Select a bank below to view program roadmap & details
                  </p>
                </div>
              </div>
              <button className="btn-close" onClick={() => { setFicView(null); if (onClearTargetCategory) onClearTargetCategory(); }} style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <X size={18} color="#64748b" />
              </button>
            </div>

            {/* BANK LIST CARDS */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {[...(companies && companies.length > 0 ? companies : [
                { id: 'b1', name: 'Axis Bank', description: 'Major Indian banking institution.' },
                { id: 'b2', name: 'IDFC First Bank', description: 'Leading Indian private sector bank offering personal and business banking.' },
                { id: 'b3', name: 'Kotak Mahindra Bank', description: 'Top Indian banking and financial services firm.' },
                { id: 'b4', name: 'Bandhan Bank', description: 'Premier private bank with nationwide commercial network.' },
                { id: 'b5', name: 'Aditya Birla Capital', description: 'Leading financial services provider across insurance, wealth and loans.' }
              ])].sort((a, b) => {
                const orderA = a.displayOrder !== undefined && a.displayOrder !== null && a.displayOrder !== ''
                  ? Number(a.displayOrder)
                  : (companyPriorityMap[a.name] !== undefined ? companyPriorityMap[a.name] : 99);
                const orderB = b.displayOrder !== undefined && b.displayOrder !== null && b.displayOrder !== ''
                  ? Number(b.displayOrder)
                  : (companyPriorityMap[b.name] !== undefined ? companyPriorityMap[b.name] : 99);
                if (orderA !== orderB) return orderA - orderB;
                return (a.name || '').localeCompare(b.name || '');
              }).map(comp => {
                const cn = comp.name.toLowerCase();
                const matchKey = cn.includes('mahindra finance') ? 'mahindra finance' : cn.includes('kotak') ? 'kotak' : cn.includes('aditya') ? 'aditya' : cn.includes('idfc') ? 'idfc' : cn.split(' ')[0];
                const bankJobsCount = jobs.filter(j => j.companyId === comp.id || (j.companyName || '').toLowerCase().includes(matchKey)).length;
                return (
                  <div
                    key={comp.id}
                    onClick={() => handleOpenFicBankDetails(comp)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '1.1rem 1.25rem',
                      borderRadius: '14px',
                      border: `1.5px solid rgba(255,255,255,0.18)`,
                      background: `linear-gradient(135deg, ${getCompanyColor(comp.name)} 0%, ${getCompanyColor(comp.name)}dd 100%)`,
                      color: '#ffffff',
                      cursor: 'pointer',
                      transition: 'all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)',
                      boxShadow: `0 8px 32px ${getCompanyColor(comp.name)}66, 0 2px 8px ${getCompanyColor(comp.name)}4d, inset 0 1px 0 rgba(255,255,255,0.18)`,
                      position: 'relative',
                      overflow: 'hidden'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-3px) scale(1.015)';
                      e.currentTarget.style.boxShadow = `0 14px 25px ${getCompanyColor(comp.name)}80, 0 4px 10px ${getCompanyColor(comp.name)}66, inset 0 1px 0 rgba(255,255,255,0.22)`;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0) scale(1)';
                      e.currentTarget.style.boxShadow = `0 8px 32px ${getCompanyColor(comp.name)}66, 0 2px 8px ${getCompanyColor(comp.name)}4d, inset 0 1px 0 rgba(255,255,255,0.18)`;
                    }}
                  >
                    <div style={{ position: 'absolute', top: '-20px', right: '-20px', width: '80px', height: '80px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.12) 0%, transparent 70%)', pointerEvents: 'none' }} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', zIndex: 1 }}>
                      {getLogoUrl(comp.name, comp.logo) ? (
                        <div style={{
                          width: '58px',
                          height: '46px',
                          borderRadius: '10px',
                          background: '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '3px 5px',
                          border: '2px solid rgba(255,255,255,0.7)',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
                          flexShrink: 0,
                          overflow: 'hidden'
                        }}>
                          <img
                            src={getLogoUrl(comp.name, comp.logo)}
                            alt={comp.name}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'contain',
                              transform: (comp.name || '').toLowerCase().includes('suryoday') ? 'scale(1.22)' : 'scale(1.05)'
                            }}
                          />
                        </div>
                      ) : (
                        <div style={{ width: '58px', height: '46px', borderRadius: '10px', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', backdropFilter: 'blur(4px)', border: '2px solid rgba(255,255,255,0.5)' }}>
                          <Building2 size={24} />
                        </div>
                      )}
                      <div>
                        <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#ffffff', margin: 0 }}>
                          {comp.name}
                        </h4>
                        <span style={{ fontSize: '0.825rem', color: 'rgba(255,255,255,0.9)', fontWeight: 700, display: 'block', marginTop: '2px' }}>
                          🔥 {bankJobsCount === 1 ? '1 Open Position' : `${bankJobsCount} Open Positions`}
                        </span>
                      </div>
                    </div>

                    <button
                      style={{
                        background: 'rgba(255,255,255,0.2)',
                        backdropFilter: 'blur(4px)',
                        color: '#ffffff',
                        border: '1px solid rgba(255,255,255,0.4)',
                        borderRadius: '10px',
                        padding: '10px 18px',
                        fontSize: '0.9rem',
                        fontWeight: 800,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        cursor: 'pointer',
                        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
                        zIndex: 1
                      }}
                    >
                      Click Now <ChevronRight size={16} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : ficView === 'fic_details' && selectedFicBank ? (
        /* DEDICATED FULL PAGE 2: FIC TRAINING ROADMAP DETAILS FOR SELECTED BANK */
        <div className="section-container animate-fade" style={{ paddingBottom: '3rem' }}>
          <div style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 4px 20px rgba(15, 23, 42, 0.05)', maxWidth: '640px', margin: '0 auto' }}>

            {/* TOP BLUE BUTTON MATCHING REFERENCE */}
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.25rem' }}>
              <button
                style={{
                  background: 'linear-gradient(135deg, #1e40af 0%, #3b82f6 100%)',
                  color: '#ffffff',
                  padding: '12px 20px',
                  borderRadius: '10px',
                  fontWeight: 800,
                  fontSize: '0.95rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 14px rgba(30, 64, 175, 0.22)',
                  border: 'none',
                  width: '100%',
                  justifyContent: 'center',
                  textAlign: 'center'
                }}
              >
                <Award size={18} color="#ffffff" /> FIC Training 100% placement or Refund ▲
              </button>
            </div>

            {/* BANK TITLE HEADER */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1.5px solid #e2e8f0', paddingBottom: '0.85rem', marginBottom: '1.25rem' }}>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  {selectedFicBank.name}
                </h3>
                <span style={{ fontSize: '0.825rem', color: '#64748b' }}>
                  FIC Placement & Training Guarantee Program
                </span>
              </div>
              <button className="btn-close" onClick={() => {
                if (onClearTargetFicBank) onClearTargetFicBank();
                if (window.history.state && window.history.state.page === 'fic_details') {
                  window.history.back();
                } else {
                  setFicView('bank_selection');
                }
              }} style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <X size={18} color="#64748b" />
              </button>
            </div>

            {/* DETAILS BODY */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

              {/* SUMMARY CARDS: COST & PERIOD (PER ROLE) */}
              {(() => {
                const cn = selectedFicBank.name.toLowerCase();
                const matchKey = cn.includes('mahindra finance') ? 'mahindra finance' : cn.includes('kotak') ? 'kotak' : cn.includes('aditya') ? 'aditya' : cn.includes('idfc') ? 'idfc' : cn.split(' ')[0];
                const bankJobs = jobs.filter(j => j.companyId === selectedFicBank.id || (j.companyName || '').toLowerCase().includes(matchKey));
                if (bankJobs.length > 0) {
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {bankJobs.map(job => (
                        <div key={job.id} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                          {job.programName && (
                            <div style={{ borderBottom: '1px solid #cbd5e1', paddingBottom: '0.75rem' }}>
                              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>{job.programName}</h3>
                            </div>
                          )}
                          <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#334155', margin: 0 }}>Role: {job.title}</h4>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
                            {!isEnquiryMode && (
                              <div style={{ background: '#eff6ff', border: '1.5px solid #bfdbfe', borderRadius: '10px', padding: '0.85rem 1rem' }}>
                                <span style={{ fontSize: '0.7rem', color: '#1e40af', textTransform: 'uppercase', fontWeight: 800, display: 'block' }}>
                                  💰 FIC TRAINING COST
                                </span>
                                <FicTrainingCostDisplay
                                  job={job}
                                  fallbackCost={selectedFicBank.trainingFee || '2,20,000'}
                                  valueStyle={{ fontSize: '1.3rem', fontWeight: 800, color: '#1d4ed8', display: 'block', marginTop: '4px' }}
                                />
                              </div>
                            )}
                            <div style={{ background: '#ecfdf5', border: '1.5px solid #a7f3d0', borderRadius: '10px', padding: '0.85rem 1rem' }}>
                              <span style={{ fontSize: '0.7rem', color: '#047857', textTransform: 'uppercase', fontWeight: 800, display: 'block' }}>
                                ⏱️ FIC TRAINING PERIOD
                              </span>
                              <span style={{ fontSize: '1.3rem', fontWeight: 800, color: '#047857', display: 'block', marginTop: '4px' }}>
                                {job.ficTrainingPeriod || selectedFicBank.trainingPeriod || '120 days'}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                }

                // Fallback if no specific jobs found
                return (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                    {!isEnquiryMode && (
                      <div style={{ background: '#eff6ff', border: '1.5px solid #bfdbfe', borderRadius: '12px', padding: '1.1rem 1.25rem' }}>
                        <span style={{ fontSize: '0.75rem', color: '#1e40af', textTransform: 'uppercase', fontWeight: 800, display: 'block' }}>
                          💰 FIC TRAINING COST
                        </span>
                        <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1d4ed8', display: 'block', marginTop: '4px' }}>
                          {selectedFicBank.trainingFee || selectedFicBank.interviewCrackFee || '2,20,000'}
                        </span>
                      </div>
                    )}

                    <div style={{ background: '#ecfdf5', border: '1.5px solid #a7f3d0', borderRadius: '12px', padding: '1.1rem 1.25rem' }}>
                      <span style={{ fontSize: '0.75rem', color: '#047857', textTransform: 'uppercase', fontWeight: 800, display: 'block' }}>
                        ⏱️ FIC TRAINING PERIOD
                      </span>
                      <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#047857', display: 'block', marginTop: '4px' }}>
                        {selectedFicBank.trainingPeriod || '120days'}
                      </span>
                    </div>
                  </div>
                );
              })()}

              {/* 4-STEP PAYMENT ROADMAP */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  🗺️ 4-STEP PAYMENT ROADMAP
                </span>

                <div style={{ background: '#ffffff', border: '1.5px solid #cbd5e1', borderRadius: '12px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 14px' }}>
                    <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#2563eb', display: 'block' }}>
                      Step 1: 50% Advance Payment
                    </span>
                    <p style={{ fontSize: '0.85rem', color: '#475569', margin: '4px 0 0 0' }}>
                      Starting the process 50% payment advance
                    </p>
                  </div>

                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 14px' }}>
                    <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#2563eb', display: 'block' }}>
                      Step 2: Document Submission
                    </span>
                    <p style={{ fontSize: '0.85rem', color: '#475569', margin: '4px 0 0 0' }}>
                      Document submission for verification
                    </p>
                  </div>

                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 14px' }}>
                    <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#2563eb', display: 'block' }}>
                      Step 3: Training Program
                    </span>
                    <p style={{ fontSize: '0.85rem', color: '#475569', margin: '4px 0 0 0' }}>
                      Training & preparation sessions
                    </p>
                  </div>

                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 14px' }}>
                    <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#2563eb', display: 'block' }}>
                      Step 4: Balance Payment
                    </span>
                    <p style={{ fontSize: '0.85rem', color: '#475569', margin: '4px 0 0 0' }}>
                      After selected 50% payment
                    </p>
                  </div>
                </div>
              </div>

              {/* GUARANTEE BADGE */}
              <div style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #eff6ff 100%)', border: '1.5px solid #86efac', borderRadius: '12px', padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Award size={24} color="#16a34a" />
                <div>
                  <h5 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#14532d', margin: 0 }}>
                    100% Placement Guarantee or Full Refund
                  </h5>
                  <p style={{ fontSize: '0.8rem', color: '#15803d', margin: '2px 0 0 0' }}>
                    Complete job guarantee upon successful training completion or 100% money back.
                  </p>
                </div>
              </div>

              {/* FOOTER ACTION BUTTON */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '0.5rem' }}>
                <button
                  onClick={() => {
                    const bankCat = categories.find(c => c.id === 'cat_banking' || (c.name || '').toLowerCase().includes('banking')) || { id: 'cat_banking', name: 'Banking & Financial Services' };
                    setSelectedCategory(bankCat);
                    handleCompanyClick({ ...selectedFicBank, isFicFlow: true, categoryId: bankCat.id });
                    setFicView(null);
                  }}
                  style={{
                    background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                    color: '#ffffff',
                    padding: '12px 24px',
                    borderRadius: '10px',
                    fontWeight: 800,
                    fontSize: '0.9rem',
                    border: 'none',
                    cursor: 'pointer',
                    width: '100%',
                    textAlign: 'center'
                  }}
                >
                  View {selectedFicBank.name} Jobs & Apply →
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : ficView === 'it_training' ? (
        /* DEDICATED VIEW: IT TRAINING PROGRAM OPENINGS (EXACT SAME AS BANK OPENINGS PAGE IN IMAGE 3) */
        <div className="section-container animate-fade">
          <div style={{ marginBottom: '1.25rem' }}>
            {!(isEnquiryMode && targetCategory) && (
              <button
                className="btn-secondary"
                onClick={() => {
                  if (window.history.state && window.history.state.page === 'it_training') {
                    window.history.back();
                  } else {
                    setFicView(null);
                  }
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer' }}
              >
                <ArrowLeft size={16} /> Back to Categories
              </button>
            )}
          </div>

          {/* RUNNING IT ADVERTISEMENT MARQUEE BANNER INSIDE IT OPENINGS */}
          {renderItTickerBanner()}

          <div className="section-header">
            <div>
              <h2 className="section-title">
                {selectedItCategory === 'Placement' ? 'Openings at FIC IT Training & Placement' :
                  selectedItCategory === 'Fast Track' ? 'Openings at FIC Fast Track IT Training' :
                    selectedItCategory === 'Course' ? 'FIC IT Training Courses' : 'FIC Free IT Internship'}
              </h2>
              <p className="section-subtitle">
                Showing {getGroupedItRoles().length} career training role{getGroupedItRoles().length > 1 ? 's' : ''}
                {selectedItCategory === 'Placement' ? ' with 100% placement guarantee' : selectedItCategory === 'Fast Track' ? ' with 3-month fast track placement guarantee' : ''}
              </p>
              {isEnquiryMode && selectedItCategory === 'Course' && (
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginTop: '8px',
                  padding: '8px 14px',
                  borderRadius: '10px',
                  background: '#ecfdf5',
                  border: '1.5px solid #86efac',
                  color: '#166534',
                  fontWeight: 800,
                  fontSize: '0.92rem'
                }}>
                  🎁 1 Week Basic Training Free
                </div>
              )}
            </div>
          </div>

          <div className="job-grid" style={{ marginBottom: '2.5rem' }}>
            {getGroupedItRoles().map(group => {
              const primaryProc = group.primaryProcess || group.processes[0];
              const jobObj = convertItProcToJob(primaryProc, group.processes);
              const applied = isAlreadyApplied(jobObj.id);

              const processNames = group.processes.map(p => p.processName).join(', ');
              // Deduplicate bond text case-insensitively (avoid "2 Year Bond / 2 Years Bond")
              const bondText = (() => {
                const seen = new Set();
                const unique = group.processes.map(p => p.bondPeriod).filter(Boolean).filter(v => {
                  const key = v.toLowerCase().replace(/\s+/g, '');
                  if (seen.has(key)) return false;
                  seen.add(key);
                  return true;
                });
                return unique.length > 0 ? unique[0] : (primaryProc.bondPeriod || '');
              })();
              const feeText = group.processes.map(p => p.trainingFee).filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(' - ') || primaryProc.trainingFee;

              return (
                <div
                  key={group.normKey}
                  className="job-card-vibrant"
                  style={{ cursor: 'pointer' }}
                  onClick={() => handleViewJobDetails(jobObj)}
                >
                  <div>
                    <div className="job-card-header" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '10px', overflow: 'hidden', border: '1.5px solid #e2e8f0', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                          <img src="/logo.png" alt="FIC Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                        <div>
                          <h4 className="job-card-title">{group.role || 'Software Developer Trainee'}</h4>
                          <div className="job-comp-name">
                            {selectedItCategory === 'Course' ? 'FIC IT Courses' : selectedItCategory === 'Internship' ? 'FIC Free IT Internship' : selectedItCategory === 'Fast Track' ? 'FIC Fast Track IT Training' : 'FIC IT Training & Placement'}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="job-tags-container">
                      <span className="tag-pill tag-exp">
                        <Briefcase size={13} /> Fresher & Experience
                      </span>
                      {selectedItCategory !== 'Course' && selectedItCategory !== 'Internship' && (
                        <span className="tag-pill tag-salary">
                          {primaryProc.salary || '3.5 - 6.0 LPA'}
                        </span>
                      )}
                      <span className="tag-pill tag-training">
                        🎓 Training: {primaryProc.trainingPeriod || '6 Months'}
                      </span>
                      {bondText && selectedItCategory !== 'Course' && selectedItCategory !== 'Internship' && (
                        <span className="tag-pill" style={{ background: '#fef3c7', color: '#b45309', border: '1px solid #fde68a' }}>
                          📜 {bondText}
                        </span>
                      )}
                      {primaryProc.location && selectedItCategory !== 'Course' && selectedItCategory !== 'Internship' && (
                        <span className="tag-pill tag-location">
                          <MapPin size={13} /> {primaryProc.location}
                        </span>
                      )}
                    </div>

                    {/* PROCESS SELECTOR BUTTONS (PROCESS 1, PROCESS 2, PROCESS 3) - hidden in Enquiry Mode */}
                    {!isEnquiryMode && group.processes && group.processes.length > 1 && (
                      <div style={{ display: 'flex', gap: '8px', margin: '12px 0 6px 0', flexWrap: 'wrap' }} onClick={(e) => e.stopPropagation()}>
                        {group.processes.map(proc => {
                          const pNum = (String(proc.processName || '').match(/\d+/) || [''])[0];
                          const isProc1 = pNum === '1';
                          return (
                            <button
                              key={proc.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const specificJob = convertItProcToJob(proc, group.processes);
                                handleViewJobDetails(specificJob);
                              }}
                              style={{
                                padding: '6px 14px',
                                borderRadius: '8px',
                                fontSize: '0.82rem',
                                fontWeight: 800,
                                cursor: 'pointer',
                                border: isProc1 ? '1.5px solid #2563eb' : '1.5px solid #cbd5e1',
                                background: isProc1 ? 'linear-gradient(135deg, #1e40af 0%, #2563eb 100%)' : '#f8fafc',
                                color: isProc1 ? '#ffffff' : '#1e293b',
                                boxShadow: isProc1 ? '0 2px 8px rgba(37,99,235,0.25)' : 'none',
                                transition: 'all 0.15s ease'
                              }}
                            >
                              {proc.processName ? proc.processName.toUpperCase() : `PROCESS ${pNum}`}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <p className="job-snippet">
                      ROLE: {group.role} | Location: {primaryProc.location || 'PAN INDIA'} | Stipend: ₹{primaryProc.stipend || '12,000'}{(!isEnquiryMode || selectedItCategory === 'Course') ? ` | ${selectedItCategory === 'Course' ? 'Course Fees' : 'Program Fees'}: ${feeText}` : ''} | {primaryProc.originalsRequired || 'Originals Need to Submit'}.
                    </p>
                  </div>

                  <div className="job-card-footer">
                    <button
                      className="btn-secondary"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewJobDetails(jobObj);
                      }}
                    >
                      View Details
                    </button>
                    {applied ? (
                      <button
                        className="btn-primary-gradient"
                        style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleApplyClick(jobObj);
                        }}
                      >
                        ✓ Applied (Apply Again)
                      </button>
                    ) : (
                      <button
                        className="btn-primary-gradient"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleApplyClick(jobObj);
                        }}
                      >
                        {isEnquiryMode ? 'Enquiry Now' : 'Apply Now'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="section-container animate-fade">
          {/* PAGE 1: CATEGORIES VIEW */}
          {!selectedCategory && !selectedCompany && (
            <div>
              {/* SECTION HEADER */}
              <div className="section-header">
                <div>
                  <h2 className="section-title">
                    {searchQuery ? `Search Results for "${searchQuery}"` : 'Explore Career Opportunities'}
                  </h2>
                  <p className="section-subtitle">
                    {searchQuery
                      ? `Found ${filteredJobs.length} matching job openings`
                      : 'Choose a program or job category below to explore openings and begin your application'}
                  </p>
                </div>
              </div>

              {searchQuery ? (
                <div className="job-grid" style={{ marginBottom: '2.5rem' }}>
                  {filteredJobs.length === 0 ? (
                    <div className="empty-state-card" style={{ gridColumn: '1 / -1' }}>
                      <Briefcase size={44} color="#94a3b8" />
                      <h4>No Matching Jobs Found</h4>
                      <p>Try searching with a different job title, location, or company name.</p>
                      <button className="btn-secondary" onClick={() => setSearchQuery('')} style={{ marginTop: '1rem' }}>
                        Clear Search Filter
                      </button>
                    </div>
                  ) : (
                    filteredJobs.map(job => {
                      const applied = isAlreadyApplied(job.id);
                      return (
                        <div key={job.id} className="job-card-vibrant" style={{ cursor: 'pointer' }} onClick={() => handleViewJobDetails(job)}>
                          <div>
                            <div className="job-card-header" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                {getLogoUrl(job.companyName, job.companyLogo) ? (
                                  <img src={getLogoUrl(job.companyName, job.companyLogo)} alt={job.companyName} className="job-comp-logo-vibrant" />
                                ) : (
                                  <div className="job-comp-logo-vibrant logo-placeholder">
                                    <Building2 size={24} color="var(--primary)" />
                                  </div>
                                )}
                                <div>
                                  <h4 className="job-card-title">{job.title}</h4>
                                  <div className="job-comp-name">{job.companyName}</div>
                                </div>
                              </div>
                              {(job.title || '').toLowerCase().includes('hdfc') && (
                                <img
                                  src="/logos/Hdfc.jpg"
                                  alt="HDFC Bank"
                                  style={{ width: '48px', height: '48px', objectFit: 'contain', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#fff', flexShrink: 0 }}
                                />
                              )}
                            </div>

                            <div className="job-tags-container">
                              <span className="tag-pill tag-exp">
                                <Briefcase size={13} /> {job.experience}
                              </span>
                              <span className="tag-pill tag-salary-vibrant">
                                {job.salary}
                              </span>
                              {job.trainingPeriod && (
                                <span className="tag-pill tag-training" title={job.trainingPeriod}>
                                  {formatTrainingSummaryTag(job.trainingPeriod)}
                                </span>
                              )}
                            </div>

                            {job.description && (
                              <p className="job-snippet">{job.description}</p>
                            )}
                          </div>

                          <div className="job-card-footer">
                            <button className="btn-secondary" onClick={(e) => { e.stopPropagation(); handleViewJobDetails(job); }}>
                              View Details
                            </button>
                            {applied ? (
                              <button
                                className="btn-primary-gradient"
                                style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                                onClick={(e) => { e.stopPropagation(); handleApplyClick(job); }}
                              >
                                ✓ Applied (Apply Again)
                              </button>
                            ) : (
                              <button className="btn-primary-gradient" onClick={(e) => { e.stopPropagation(); handleApplyClick(job); }}>
                                {isEnquiryMode ? 'Enquiry Now' : 'Apply Now'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              ) : loading ? (
                <div className="portal-loading-card">
                  <div className="spinner"></div>
                  <span>Loading job categories...</span>
                </div>
              ) : (
                <CandidateLandingGrid
                  onSelectCard={handleLandingCardSelect}
                  jobsCount={jobs.length}
                  companiesCount={companies.length}
                />
              )}
            </div>
          )}


          {/* PAGE 2: COMPANIES VIEW (e.g., Banking Companies) */}
          {selectedCategory && !selectedCompany && (
            <div>



              {/* RUNNING ADVERTISEMENT MARQUEE BANNER (CATEGORY AWARE) */}
              {selectedCategory.id === 'cat_it' ? (
                renderItTickerBanner()
              ) : selectedCategory.id === 'cat_banking' ? (
                <div className="bank-ticker-banner-container">
                  <div style={{ overflow: 'hidden', width: '100%', position: 'relative' }}>
                    <div className="bank-ticker-track" style={{
                      display: 'flex',
                      whiteSpace: 'nowrap',
                      width: 'max-content',
                      animation: 'bankTicker 14s linear infinite'
                    }}>
                      {[1, 2].map(group => (
                        <div key={group} style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', paddingRight: '1.5rem' }}>
                          {[
                            { name: 'IDFC First Bank', tag: '🔥 2 Openings', color: '#fda4af' },
                            { name: 'Bandhan Bank', tag: '⚡ Urgent Hiring', color: '#fef08a' },
                            { name: 'Aditya Birla Capital', tag: '✨ 3 Openings', color: '#93c5fd' },
                            { name: 'Kotak Mahindra Bank', tag: '🎯 Direct Placement', color: '#86efac' },
                            { name: 'Axis Bank', tag: '💼 Active Drive', color: '#f472b6' },
                            { name: 'Suryoday Small Finance Bank', tag: '🌟 1 Opening', color: '#fdba74' }
                          ].map((bank, i) => (
                            <div
                              key={i}
                              onClick={() => {
                                const foundComp = filteredCompanies.find(c => c.name.toLowerCase().includes(bank.name.toLowerCase().split(' ')[0]));
                                if (foundComp) handleCompanyClick({ ...foundComp, isFicFlow: true });
                              }}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '8px',
                                cursor: 'pointer',
                                fontSize: '0.85rem',
                                color: '#ffffff',
                                fontWeight: 700,
                                background: 'rgba(255, 255, 255, 0.08)',
                                padding: '5px 14px',
                                borderRadius: '8px',
                                border: '1px solid rgba(255, 255, 255, 0.15)',
                                transition: 'background 0.2s ease'
                              }}
                            >
                              <Building2 size={15} color={bank.color} />
                              <span>{bank.name}</span>
                              <span style={{ fontSize: '0.725rem', color: bank.color, background: 'rgba(0,0,0,0.35)', padding: '2px 8px', borderRadius: '12px' }}>
                                {bank.tag}
                              </span>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}

              <div className="section-header">
                <div>
                  <div style={{ marginBottom: '1.25rem' }}>
                    {!(isEnquiryMode && targetCategory) && (
                      <button
                        className="btn-secondary"
                        onClick={goToCategoriesPage}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '8px 18px',
                          borderRadius: '24px',
                          fontWeight: 700,
                          fontSize: '0.9rem',
                          background: '#f8fafc',
                          border: '1.5px solid #cbd5e1',
                          color: '#1e293b',
                          cursor: 'pointer',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.06)'
                        }}
                      >
                        <ArrowLeft size={16} /> ← Back to Categories
                      </button>
                    )}
                  </div>
                  <h2 className="section-title">{selectedCategory.name} Companies</h2>
                  <p className="section-subtitle">Select a bank or hiring company below to view active job roles</p>
                </div>
              </div>

              <div className="company-card-grid" style={{ marginBottom: '3rem' }}>
                {filteredCompanies.length === 0 ? (
                  <div className="empty-state-card">
                    <Building2 size={44} color="#94a3b8" />
                    <h4>No Hiring Companies Found</h4>
                    <p>No companies currently listed under {selectedCategory.name}.</p>
                  </div>
                ) : (
                  filteredCompanies.map(comp => {
                    const compJobs = jobs.filter(j => j.companyId === comp.id);

                    return (
                      <div
                        key={comp.id}
                        className="company-visual-card-vibrant"
                        onClick={() => handleCompanyClick(comp)}
                        style={{
                          background: `linear-gradient(135deg, ${getCompanyColor(comp.name)} 0%, ${getCompanyColor(comp.name)}dd 100%)`,
                          border: `1.5px solid rgba(255,255,255,0.18)`,
                          borderRadius: '20px',
                          boxShadow: `0 8px 32px ${getCompanyColor(comp.name)}66, 0 2px 8px ${getCompanyColor(comp.name)}4d, inset 0 1px 0 rgba(255,255,255,0.18)`,
                          transform: 'translateY(0) scale(1)',
                          transition: 'all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)',
                          position: 'relative'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'translateY(-4px) scale(1.015)';
                          e.currentTarget.style.boxShadow = `0 20px 48px ${getCompanyColor(comp.name)}80, 0 8px 20px ${getCompanyColor(comp.name)}66, inset 0 1px 0 rgba(255,255,255,0.22)`;
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'translateY(0) scale(1)';
                          e.currentTarget.style.boxShadow = `0 8px 32px ${getCompanyColor(comp.name)}66, 0 2px 8px ${getCompanyColor(comp.name)}4d, inset 0 1px 0 rgba(255,255,255,0.18)`;
                        }}
                      >
                        <div style={{ position: 'absolute', top: '-30px', right: '-30px', width: '120px', height: '120px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.12) 0%, transparent 70%)', pointerEvents: 'none' }} />
                        <div style={{ position: 'absolute', bottom: '-20px', left: '30px', width: '80px', height: '80px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%)', pointerEvents: 'none' }} />
                        <div className="comp-card-top">
                          {getLogoUrl(comp.name, comp.logo) ? (
                            <div style={{
                              width: '84px',
                              height: '56px',
                              borderRadius: '12px',
                              background: '#ffffff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: '4px 6px',
                              border: '2px solid rgba(255,255,255,0.8)',
                              boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
                              flexShrink: 0,
                              overflow: 'hidden'
                            }}>
                              <img
                                src={getLogoUrl(comp.name, comp.logo)}
                                alt={comp.name}
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  objectFit: 'contain',
                                  transform: (comp.name || '').toLowerCase().includes('suryoday') ? 'scale(1.25)' : 'scale(1.05)',
                                  transition: 'transform 0.2s ease'
                                }}
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                }}
                              />
                            </div>
                          ) : (
                            <div className="company-logo-vibrant logo-placeholder" style={{ width: '84px', height: '56px' }}>
                              <Building2 size={28} color="var(--primary)" />
                            </div>
                          )}
                          <div className="comp-info">
                            <h4 className="comp-title" style={{ color: '#ffffff' }}>{comp.name}</h4>
                            <span className="comp-count-tag" style={{ color: 'rgba(255,255,255,0.9)' }}>{compJobs.length === 1 ? '1 Open Position' : `${compJobs.length} Open Positions`}</span>
                          </div>
                        </div>

                        {comp.description && (
                          <p className="comp-desc" style={{ color: 'rgba(255,255,255,0.85)' }}>{comp.description}</p>
                        )}

                        <div className="comp-card-bottom" style={{ borderTop: '1px solid rgba(255,255,255,0.2)', color: '#ffffff' }}>
                          <span>View {comp.name} Jobs</span>
                          <ChevronRight size={18} color="#ffffff" />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

            </div>
          )}

          {/* PAGE 3: JOB OPENINGS VIEW (e.g. Axis Bank Jobs) */}
          {selectedCompany && (
            <div>

              <div className="section-header">
                <div>
                  {!(isEnquiryMode && ['fic_hr', 'fic_hr_hiring'].includes(String(targetCategory || '').toLowerCase().trim())) && (
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
                      <button
                        className="btn-secondary"
                        onClick={goToCompaniesPage}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '8px 16px',
                          borderRadius: '24px',
                          fontWeight: 700,
                          fontSize: '0.85rem',
                          background: '#f8fafc',
                          border: '1.5px solid #cbd5e1',
                          color: '#1e293b',
                          cursor: 'pointer'
                        }}
                      >
                        <ArrowLeft size={15} /> Back to {selectedCompany?.isFicFlow ? 'Select Bank' : (selectedCategory ? selectedCategory.name : 'Companies')}
                      </button>
                      <button
                        className="btn-secondary"
                        onClick={goToCategoriesPage}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '8px 16px',
                          borderRadius: '24px',
                          fontWeight: 700,
                          fontSize: '0.85rem',
                          background: '#f8fafc',
                          border: '1.5px solid #cbd5e1',
                          color: '#64748b',
                          cursor: 'pointer'
                        }}
                      >
                        Categories Home
                      </button>
                    </div>
                  )}
                  <h2 className="section-title">Openings at {selectedCompany.name}</h2>
                  <p className="section-subtitle">Showing {filteredJobs.length} available openings</p>
                </div>
              </div>

              {filteredJobs.length === 0 ? (
                isInitialLoading ? (
                  <div className="portal-loading-card">
                    <div className="spinner"></div>
                    <span>Loading openings...</span>
                  </div>
                ) : (
                  <div className="empty-state-card">
                    <Briefcase size={44} color="#94a3b8" />
                    <h4>No Active Jobs Found</h4>
                    <p>There are no open job roles listed for {selectedCompany.name} right now.</p>
                    {!(isEnquiryMode && targetCategory) && (
                      <button className="btn-secondary" onClick={goToCompaniesPage} style={{ marginTop: '1rem' }}>
                        Choose Another Company
                      </button>
                    )}
                  </div>
                )
              ) : (
                <div className="job-grid">
                  {filteredJobs.map(job => {
                    const applied = isAlreadyApplied(job.id);
                    const compName = job.companyName || selectedCompany.name;
                    const compColor = getCompanyColor(compName);

                    return (
                      <div key={job.id} className="job-card-vibrant" style={{
                        cursor: 'pointer',
                        background: `linear-gradient(135deg, ${compColor} 0%, ${compColor}dd 100%)`,
                        border: `1.5px solid rgba(255,255,255,0.18)`,
                        color: '#ffffff',
                        boxShadow: `0 8px 32px ${compColor}66, 0 2px 8px ${compColor}4d, inset 0 1px 0 rgba(255,255,255,0.18)`,
                        position: 'relative',
                        overflow: 'hidden'
                      }} onClick={() => handleViewJobDetails(job)}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'translateY(-4px) scale(1.015)';
                          e.currentTarget.style.boxShadow = `0 14px 25px ${compColor}80, 0 4px 10px ${compColor}66, inset 0 1px 0 rgba(255,255,255,0.22)`;
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'translateY(0) scale(1)';
                          e.currentTarget.style.boxShadow = `0 8px 32px ${compColor}66, 0 2px 8px ${compColor}4d, inset 0 1px 0 rgba(255,255,255,0.18)`;
                        }}
                      >
                        <div style={{ position: 'absolute', top: '-30px', right: '-30px', width: '120px', height: '120px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.12) 0%, transparent 70%)', pointerEvents: 'none' }} />
                        <div style={{ position: 'relative', zIndex: 1 }}>
                          <div className="job-card-header" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              {getLogoUrl(compName, job.companyLogo) ? (
                                <img src={getLogoUrl(compName, job.companyLogo)} alt={compName} className="job-comp-logo-vibrant" style={{ border: '2px solid rgba(255,255,255,0.5)', background: '#fff' }} />
                              ) : (
                                <div className="job-comp-logo-vibrant logo-placeholder" style={{ border: '2px solid rgba(255,255,255,0.5)', background: 'rgba(255,255,255,0.2)', color: '#fff', backdropFilter: 'blur(4px)' }}>
                                  <Building2 size={24} />
                                </div>
                              )}
                              <div>
                                <h4 className="job-card-title" style={{ color: '#ffffff', textShadow: '0 1px 2px rgba(0,0,0,0.2)' }}>{job.title}</h4>
                                <div className="job-comp-name" style={{ color: 'rgba(255,255,255,0.9)' }}>{compName}</div>
                              </div>
                            </div>
                            {(job.title || '').toLowerCase().includes('hdfc') && (
                              <img
                                src="/logos/Hdfc.jpg"
                                alt="HDFC Bank"
                                style={{ width: '48px', height: '48px', objectFit: 'contain', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.5)', background: '#fff', flexShrink: 0 }}
                              />
                            )}
                          </div>

                          <div className="job-tags-container">
                            {job.status && job.status.toLowerCase() === 'hold on' && (
                              <span style={{
                                background: '#fef3c7',
                                color: '#92400e',
                                border: '1.5px solid #f59e0b',
                                padding: '3px 10px',
                                borderRadius: '20px',
                                fontSize: '0.75rem',
                                fontWeight: 800,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                boxShadow: '0 2px 6px rgba(0,0,0,0.12)'
                              }}>
                                ⏸️ Hold On
                              </span>
                            )}
                            <span className="tag-pill tag-exp" style={{ background: 'rgba(255,255,255,0.15)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.3)' }}>
                              <Briefcase size={13} /> {job.experience}
                            </span>
                            <span className="tag-pill tag-salary-vibrant" style={{ background: 'rgba(167, 243, 208, 0.2)', color: '#a7f3d0', border: '1px solid rgba(167, 243, 208, 0.3)' }}>
                              {job.salary}
                            </span>
                            {job.trainingPeriod && (
                              <span className="tag-pill tag-training" title={job.trainingPeriod} style={{ background: 'rgba(253, 230, 138, 0.2)', color: '#fde047', border: '1px solid rgba(253, 230, 138, 0.3)' }}>
                                {formatTrainingSummaryTag(job.trainingPeriod)}
                              </span>
                            )}
                          </div>

                          {selectedCompany?.isFicFlow ? (
                            <div
                              style={{
                                marginTop: '0.85rem',
                                background: 'rgba(255, 255, 255, 0.96)',
                                color: '#0f172a',
                                borderRadius: '12px',
                                padding: '0.9rem',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.65rem',
                                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.14)',
                                cursor: 'pointer'
                              }}
                            >
                              {job.programName && (
                                <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0f172a', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
                                  {job.programName}
                                </div>
                              )}

                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '8px' }}>
                                {!isEnquiryMode && (
                                  <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px', padding: '6px 10px' }}>
                                    <span style={{ fontSize: '0.64rem', color: '#1e40af', fontWeight: 800, textTransform: 'uppercase', display: 'block' }}>
                                      💰 FIC TRAINING COST
                                    </span>
                                    <FicTrainingCostDisplay
                                      job={job}
                                      fallbackCost={selectedCompany?.trainingFee || '2,20,000'}
                                      valueStyle={{ fontSize: '0.95rem', fontWeight: 800, color: '#1d4ed8', display: 'block', marginTop: '2px' }}
                                    />
                                  </div>
                                )}
                                <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '8px', padding: '6px 10px' }}>
                                  <span style={{ fontSize: '0.64rem', color: '#047857', fontWeight: 800, textTransform: 'uppercase', display: 'block' }}>
                                    ⏱️ FIC TRAINING PERIOD
                                  </span>
                                  <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#047857', display: 'block', marginTop: '2px' }}>
                                    {job.ficTrainingPeriod || selectedCompany?.trainingPeriod || '120 days'}
                                  </span>
                                </div>
                              </div>

                              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                  🗺️ 4-STEP PAYMENT ROADMAP
                                </span>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '6px' }}>
                                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '6px 8px' }}>
                                    <div style={{ fontSize: '0.73rem', fontWeight: 800, color: '#2563eb' }}>Step 1: 50% Advance Payment</div>
                                    <div style={{ fontSize: '0.69rem', color: '#475569', marginTop: '1px' }}>Starting the process 50% payment advance</div>
                                  </div>
                                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '6px 8px' }}>
                                    <div style={{ fontSize: '0.73rem', fontWeight: 800, color: '#2563eb' }}>Step 2: Document Submission</div>
                                    <div style={{ fontSize: '0.69rem', color: '#475569', marginTop: '1px' }}>Document submission for verification</div>
                                  </div>
                                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '6px 8px' }}>
                                    <div style={{ fontSize: '0.73rem', fontWeight: 800, color: '#2563eb' }}>Step 3: Training Program</div>
                                    <div style={{ fontSize: '0.69rem', color: '#475569', marginTop: '1px' }}>Training & preparation sessions</div>
                                  </div>
                                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '6px 8px' }}>
                                    <div style={{ fontSize: '0.73rem', fontWeight: 800, color: '#2563eb' }}>Step 4: Balance Payment</div>
                                    <div style={{ fontSize: '0.69rem', color: '#475569', marginTop: '1px' }}>After selected 50% payment</div>
                                  </div>
                                </div>
                              </div>

                              <div style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #eff6ff 100%)', border: '1px solid #86efac', borderRadius: '8px', padding: '6px 10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Award size={16} color="#16a34a" style={{ flexShrink: 0 }} />
                                <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#14532d' }}>
                                  100% Placement Guarantee or Full Refund
                                </span>
                              </div>
                            </div>
                          ) : (
                            job.description && (
                              <p className="job-snippet" style={{ color: 'rgba(255,255,255,0.85)' }}>
                                {((job.description.includes('(') && job.description.split('\n').length > 5) || job.description.toLowerCase().startsWith('tamil nadu('))
                                  ? `Position: ${job.title} | Company: ${compName} | Employment: Full-Time | Location: As per business requirement`
                                  : job.description}
                              </p>
                            )
                          )}
                        </div>

                        <div className="job-card-footer" style={{ borderTop: '1px solid rgba(255,255,255,0.2)', position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                          <button className="btn-secondary" style={{ background: 'rgba(255,255,255,0.15)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.3)', backdropFilter: 'blur(4px)' }} onClick={(e) => { e.stopPropagation(); handleViewJobDetails(job); }}>
                            View Details
                          </button>
                          {job.status && job.status.toLowerCase() === 'hold on' ? (
                            <span style={{
                              background: '#fef3c7',
                              color: '#92400e',
                              border: '1.5px solid #f59e0b',
                              padding: '8px 14px',
                              borderRadius: '8px',
                              fontWeight: 800,
                              fontSize: '0.825rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              boxShadow: '0 2px 6px rgba(0,0,0,0.15)'
                            }}>
                              ⏸️ Hold On
                            </span>
                          ) : applied ? (
                            <button
                              className="btn-primary-gradient"
                              style={{ background: '#ffffff', color: compColor, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', fontSize: '0.85rem', padding: '8px 14px' }}
                              onClick={(e) => { e.stopPropagation(); handleApplyClick(job); }}
                            >
                              ✓ Applied (Apply Again)
                            </button>
                          ) : (
                            <button className="btn-primary-gradient" style={{ background: '#ffffff', color: compColor, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }} onClick={(e) => { e.stopPropagation(); handleApplyClick(job); }}>
                              {isEnquiryMode ? 'Enquiry Now' : 'Apply Now'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {selectedCompany && (selectedCompany.description || (Array.isArray(selectedCompany.galleryPhotos) && selectedCompany.galleryPhotos.length > 0)) && (
                <div style={{ marginTop: '1.75rem' }}>
                  <AboutBankGallery
                    companyName={selectedCompany.name}
                    description={selectedCompany.description}
                    galleryPhotos={selectedCompany.galleryPhotos}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Application Form Modal */}

      <ApplicationModal
        job={applyingJob}
        candidate={currentUser}
        isOpen={!!applyingJob}
        onClose={() => setApplyingJob(null)}
        onSubmitSuccess={() => {
          fetchUserApplications();
        }}
        API_URL={API_URL}
        isEnquiryMode={isEnquiryMode}
      />
    </div>
  );
}

