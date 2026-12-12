import {
  BadgeCheck,
  BarChart3,
  BriefcaseBusiness,
  HeartHandshake,
  IdCard,
  Menu,
  Send,
  UsersRound,
  X,
} from 'lucide-react';

const adminNavItems = [
  { key: 'programs', label: 'Programs', Icon: BriefcaseBusiness },
  { key: 'projects', label: 'Projects', Icon: BarChart3 },
  { key: 'impacts', label: 'Impact', Icon: HeartHandshake },
  { key: 'teamMembers', label: 'Team', Icon: UsersRound },
  { key: 'certificates', label: 'Certificates', Icon: BadgeCheck },
  { key: 'digitalIds', label: 'Digital IDs', Icon: IdCard },
  { key: 'fundraising', label: 'Fundraisers', Icon: HeartHandshake },
  { key: 'payouts', label: 'Payouts', Icon: Send },
];

export default function AdminNavigation({ activeSection, onChange, menuOpen = false, onToggleMenu }) {
  return (
    <>
      <button
        type="button"
        className="nav-toggle admin-toggle"
        aria-label={menuOpen ? 'Close admin menu' : 'Open admin menu'}
        aria-expanded={menuOpen}
        aria-controls="admin-navigation"
        onClick={onToggleMenu}
      >
        {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
      </button>

      <nav
        id="admin-navigation"
        className={menuOpen ? 'admin-top-nav open' : 'admin-top-nav'}
        aria-label="Admin navigation"
      >
        {adminNavItems.map((item) => (
          <button
            key={item.key}
            type="button"
            className={activeSection === item.key ? 'admin-nav-item active' : 'admin-nav-item'}
            aria-current={activeSection === item.key ? 'page' : undefined}
            onClick={() => {
              onChange(item.key);
              if (menuOpen && onToggleMenu) onToggleMenu();
              const target = document.getElementById(`admin-section-${item.key}`);
              if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            }}
          >
            <item.Icon className="admin-nav-icon" size={18} aria-hidden="true" />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
