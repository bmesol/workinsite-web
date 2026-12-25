interface SupervisorOption {
  label: string;
  value: string;
  phone?: string;
  role?: { id: number; name: string };
  isActive?: boolean;
}

interface SelectedSupervisorCardProps {
  supervisorId: string;
  supervisorDetails: SupervisorOption[];
}

const SelectedSupervisorCard = ({
  supervisorId,
  supervisorDetails,
}: SelectedSupervisorCardProps) => {
  const selected = supervisorDetails.find(s => s.value === supervisorId);
  if (!selected) return null;

  const isInactive = selected.isActive === false;

  const handlePhoneCall = (phone?: string) => {
    if (!phone) return;
    window.location.href = `tel:${phone}`;
  };

  return (
    <div
      className="flex items-center bg-white p-3 rounded-xl border border-[#E2E8F0] mt-2 mx-1"
      style={{ opacity: isInactive ? 0.6 : 1 }}
    >
      <div
        className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
        style={{ backgroundColor: 'var(--primary)' }}
      >
        <span className="text-xs font-bold">
          {selected.label?.substring(0, 2).toUpperCase()}
        </span>
      </div>
      <div className="flex-1 ml-2.5">
        <span className="text-sm font-semibold">
          {selected.label}
          {selected.role?.name && (
            <span className="text-sm font-normal text-muted-foreground">
              {' '}({selected.role.name})
            </span>
          )}
          {isInactive && (
            <span className="text-xs font-semibold" style={{ color: 'var(--danger-color)' }}>
              {' · Inactive'}
            </span>
          )}
        </span>
      </div>
      {selected.phone && (
        <button
          type="button"
          disabled={isInactive}
          onClick={() => handlePhoneCall(selected.phone)}
          className="p-1.5 rounded-md hover:bg-black/5 transition-colors"
          style={{ opacity: isInactive ? 0.4 : 1, cursor: isInactive ? 'not-allowed' : 'pointer' }}
        >
          <svg className="w-5 h-5" style={{ color: 'var(--secondary)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
          </svg>
        </button>
      )}
    </div>
  );
};

export default SelectedSupervisorCard;
