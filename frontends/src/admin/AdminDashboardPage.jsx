import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  BriefcaseBusiness,
  ExternalLink,
  HeartHandshake,
  IdCard,
  LogOut,
  UsersRound,
} from 'lucide-react';

import AdminNavigation from './AdminNavigation';
import ProgramsAdminPage from './pages/ProgramsAdminPage';
import ProjectsAdminPage from './pages/ProjectsAdminPage';
import ImpactAdminPage from './pages/ImpactAdminPage';
import TeamAdminPage from './pages/TeamAdminPage';
import CertificatesAdminPage from './pages/CertificatesAdminPage';
import DigitalMemberIdsAdminPage from './pages/DigitalMemberIdsAdminPage';
import FundraisingAdminPage from './pages/FundraisingAdminPage';
import PayoutAdminPage from './pages/PayoutAdminPage';
import { hasFileSelection, toMultipartFormData } from '../utils/multipartFormData';
import {
  createCertificate,
  createDigitalMemberId,
  createImpact,
  createProgram,
  createProject,
  createTeamMember,
  deleteCertificate,
  deleteDigitalMemberId,
  deleteImpact,
  deleteProgram,
  deleteProject,
  deleteTeamMember,
  getAdminProfile,
  getCertificates,
  getDigitalMemberIds,
  getImpacts,
  getPrograms,
  getProjects,
  getTeamMembers,
  updateCertificate,
  updateDigitalMemberId,
  updateImpact,
  updateProgram,
  updateProject,
  updateTeamMember,
} from '../services/backendApi';

const AdminContentChart = lazy(() => import('./AdminContentChart'));

const emptyProgram = {
  programName: '',
  description: '',
  communityLocation: '',
  startDate: '',
  status: 'active',
  photos: [],
  video: '',
  file: '',
};

const emptyProject = {
  projectName: '',
  description: '',
  locationCommunity: '',
  startDate: '',
  endDate: '',
  status: 'active',
  photos: [],
  video: '',
  file: '',
};

const emptyImpact = {
  storyTitle: '',
  beneficiaryOrCommunity: '',
  description: '',
  relatedProgramOrProject: '',
  media: '',
  resultsAchievements: '',
  date: '',
};

const emptyTeamMember = {
  name: '',
  country: '',
  city: '',
  phone: '',
  field: '',
  years: 0,
  photo: '',
};

const emptyCertificate = {
  organizationName: '',
  registrationNumber: '',
  issuingGovernmentAuthority: '',
  registrationDate: '',
  legalStatus: '',
  certificateLicenseNumber: '',
  certificateIssueDate: '',
  certificateExpiryDate: '',
  officialAddress: '',
  photos: [],
  files: [],
};

const emptyDigitalId = {
  memberId: '',
  title: '',
  department: '',
  membershipType: '',
  organizationName: '',
  issueDate: '',
  expiryDate: '',
  status: 'active',
};

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState('programs');
  const [menuOpen, setMenuOpen] = useState(false);
  const [token] = useState(localStorage.getItem('adminToken') || '');
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [programs, setPrograms] = useState([]);
  const [projects, setProjects] = useState([]);
  const [impacts, setImpacts] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [digitalIds, setDigitalIds] = useState([]);

  const [programForm, setProgramForm] = useState(emptyProgram);
  const [projectForm, setProjectForm] = useState(emptyProject);
  const [impactForm, setImpactForm] = useState(emptyImpact);
  const [teamMemberForm, setTeamMemberForm] = useState(emptyTeamMember);
  const [certificateForm, setCertificateForm] = useState(emptyCertificate);
  const [digitalIdForm, setDigitalIdForm] = useState(emptyDigitalId);

  const dashboardStats = useMemo(
    () => [
      { title: 'Programs', count: programs.length, Icon: BriefcaseBusiness, color: 'teal' },
      { title: 'Projects', count: projects.length, Icon: BriefcaseBusiness, color: 'blue' },
      { title: 'Impact stories', count: impacts.length, Icon: HeartHandshake, color: 'coral' },
      { title: 'Team members', count: teamMembers.length, Icon: UsersRound, color: 'violet' },
      { title: 'Certificates', count: certificates.length, Icon: BadgeCheck, color: 'amber' },
      { title: 'Digital IDs', count: digitalIds.length, Icon: IdCard, color: 'sky' },
    ],
    [certificates.length, digitalIds.length, impacts.length, programs.length, projects.length, teamMembers.length]
  );

  const sortByNewest = (items = []) => [...items].sort((a, b) => Number(b.id ?? 0) - Number(a.id ?? 0));
  const chartData = dashboardStats.map(({ title, count, color }) => ({ name: title, count, color }));

  const fetchDashboardData = async () => {
    try {
      const [programResponse, projectResponse, impactResponse, teamResponse, certificateResponse, digitalResponse] =
        await Promise.all([
          getPrograms(),
          getProjects(),
          getImpacts(),
          getTeamMembers(),
          getCertificates(),
          getDigitalMemberIds(token),
        ]);

      setPrograms(sortByNewest(programResponse.data || []));
      setProjects(sortByNewest(projectResponse.data || []));
      setImpacts(sortByNewest(impactResponse.data || []));
      setTeamMembers(sortByNewest(teamResponse.data || []));
      setCertificates(sortByNewest(certificateResponse.data || []));
      setDigitalIds(sortByNewest(digitalResponse.data || []));
    } catch (fetchError) {
      console.error(fetchError);
      setError('Unable to load dashboard data from the backend.');
    }
  };

  useEffect(() => {
    const bootstrap = async () => {
      if (!token) {
        navigate('/admin');
        return;
      }

      try {
        const profileResponse = await getAdminProfile(token);
        setAdmin(profileResponse.data);
        await fetchDashboardData();
      } catch {
        localStorage.removeItem('adminToken');
        navigate('/admin');
      } finally {
        setLoading(false);
      }
    };

    bootstrap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate, token]);

  useEffect(() => {
    const target = document.getElementById(`admin-section-${activeSection}`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [activeSection]);

  const handleSaveItem = async (saveFn, payload, label) => {
    if (!token) {
      navigate('/admin');
      return;
    }

    const itemId = payload?.id ?? null;
    const sanitizedPayload = { ...payload };
    delete sanitizedPayload.id;
    delete sanitizedPayload.member;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const requestPayload = hasFileSelection(sanitizedPayload)
        ? toMultipartFormData(sanitizedPayload)
        : sanitizedPayload;

      if (itemId) {
        await saveFn(itemId, requestPayload, token);
      } else {
        await saveFn(requestPayload, token);
      }

      setSuccess(`${label} saved successfully.`);
      await fetchDashboardData();
      setProgramForm(emptyProgram);
      setProjectForm(emptyProject);
      setImpactForm(emptyImpact);
      setTeamMemberForm(emptyTeamMember);
      setCertificateForm(emptyCertificate);
      setDigitalIdForm(emptyDigitalId);
    } catch (submitError) {
      const responseError = submitError.response?.data?.error;
      setError([
        submitError.response?.data?.message || `Failed to save ${label.toLowerCase()}.`,
        responseError,
      ].filter(Boolean).join(': '));
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    navigate('/admin', { replace: true });
  };

  const sections = {
    programs: (
      <ProgramsAdminPage
        items={programs}
        formData={programForm}
        setFormData={setProgramForm}
        onSave={() => handleSaveItem(programForm.id ? updateProgram : createProgram, programForm, 'Program')}
        onEdit={(program) => setProgramForm(program)}
        onDelete={(id) => deleteProgram(id, token).then(() => fetchDashboardData(token))}
        token={token}
        saving={saving}
      />
    ),
    projects: (
      <ProjectsAdminPage
        items={projects}
        formData={projectForm}
        setFormData={setProjectForm}
        onSave={() => handleSaveItem(projectForm.id ? updateProject : createProject, projectForm, 'Project')}
        onEdit={(project) => setProjectForm(project)}
        onDelete={(id) => deleteProject(id, token).then(() => fetchDashboardData(token))}
        token={token}
        saving={saving}
      />
    ),
    impacts: (
      <ImpactAdminPage
        items={impacts}
        formData={impactForm}
        setFormData={setImpactForm}
        onSave={() => handleSaveItem(impactForm.id ? updateImpact : createImpact, impactForm, 'Impact')}
        onEdit={(impact) => setImpactForm(impact)}
        onDelete={(id) => deleteImpact(id, token).then(() => fetchDashboardData(token))}
        token={token}
        saving={saving}
      />
    ),
    teamMembers: (
      <TeamAdminPage
        items={teamMembers}
        formData={teamMemberForm}
        setFormData={setTeamMemberForm}
        onSave={() => handleSaveItem(teamMemberForm.id ? updateTeamMember : createTeamMember, teamMemberForm, 'Team member')}
        onEdit={(member) => setTeamMemberForm(member)}
        onDelete={(id) => deleteTeamMember(id, token).then(() => fetchDashboardData(token))}
        token={token}
        saving={saving}
      />
    ),
    certificates: (
      <CertificatesAdminPage
        items={certificates}
        formData={certificateForm}
        setFormData={setCertificateForm}
        onSave={() => handleSaveItem(certificateForm.id ? updateCertificate : createCertificate, certificateForm, 'Certificate')}
        onEdit={(certificate) => setCertificateForm(certificate)}
        onDelete={(id) => deleteCertificate(id, token).then(() => fetchDashboardData(token))}
        token={token}
        saving={saving}
      />
    ),
    digitalIds: (
      <DigitalMemberIdsAdminPage
        items={digitalIds}
        teamMembers={teamMembers}
        formData={digitalIdForm}
        setFormData={setDigitalIdForm}
        onSave={() => handleSaveItem(digitalIdForm.id ? updateDigitalMemberId : createDigitalMemberId, digitalIdForm, 'Digital ID')}
        onEdit={(digitalId) => setDigitalIdForm(digitalId)}
        onDelete={(id) => deleteDigitalMemberId(id, token).then(() => fetchDashboardData(token))}
        token={token}
        saving={saving}
      />
    ),
    fundraising: <FundraisingAdminPage token={token} />,
    payouts: <PayoutAdminPage token={token} />,
  };

  if (loading) {
    return <section className="section-block admin-shell"><div className="panel-box">Loading admin dashboard...</div></section>;
  }

  return (
    <section className="section-block admin-shell admin-dashboard">
      <div className="admin-header">
        <div>
          <span className="kicker">Workspace overview</span>
          <h1>Admin Control Panel</h1>
          {admin && <p className="admin-welcome">Welcome back, {admin.name}</p>}
        </div>
        <div className="admin-header-actions">
          <Link to="/" className="admin-header-action admin-home-action">
            <ExternalLink size={17} aria-hidden="true" />
            <span>View website</span>
          </Link>
          <button type="button" className="admin-header-action admin-logout-action" onClick={handleLogout}>
            <LogOut size={17} aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </div>

      <div className="admin-menu-wrap">
        <AdminNavigation
          activeSection={activeSection}
          onChange={setActiveSection}
          menuOpen={menuOpen}
          onToggleMenu={() => setMenuOpen((current) => !current)}
        />
      </div>

      <div className="card-grid six-col">
        {dashboardStats.map((item) => (
          <div key={item.title} className={`admin-metric-card metric-${item.color}`}>
            <span className="admin-metric-icon"><item.Icon size={20} aria-hidden="true" /></span>
            <strong>{item.count}</strong>
            <span className="admin-metric-label">{item.title}</span>
          </div>
        ))}
      </div>

      <section className="admin-chart-card" aria-labelledby="admin-chart-title">
        <div className="admin-chart-heading">
          <div>
            <span className="admin-chart-eyebrow">Content at a glance</span>
            <h2 id="admin-chart-title">Posts by section</h2>
          </div>
          <span className="admin-chart-total">
            {dashboardStats.reduce((total, item) => total + item.count, 0)} total records
          </span>
        </div>
        <div className="admin-chart" role="img" aria-label="Bar chart showing the number of records in each admin section">
          <Suspense fallback={<div className="admin-chart-loading">Loading chart...</div>}>
            <AdminContentChart data={chartData} />
          </Suspense>
        </div>
      </section>

      {error && <div className="error-banner">{error}</div>}
      {success && <div className="success-banner">{success}</div>}

      <div id={`admin-section-${activeSection}`} className="admin-section-panel">
        {sections[activeSection]}
      </div>
    </section>
  );
}
