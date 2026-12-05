import React, { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { Header } from '../../components/layout/Header';
import { ApplicationTable } from '../../components/applications/ApplicationTable';
import { GENERAL_VOLUNTEER_FORM_PATH } from '../../lib/constants';
import { StorageService } from '../../lib/storage';

export const AdminApplicationsPage: React.FC = () => {
  const [, setRefreshTrigger] = useState(0);
  const [copyStatus, setCopyStatus] = useState('');
  const generalFormUrl = `${window.location.origin}${GENERAL_VOLUNTEER_FORM_PATH}`;

  const copyGeneralFormUrl = async () => {
    try {
      await navigator.clipboard.writeText(generalFormUrl);
      setCopyStatus('Copied');
    } catch {
      setCopyStatus('Select and copy the URL directly.');
    }
  };

  React.useEffect(() => {
    const handleSync = () => setRefreshTrigger((prev) => prev + 1);
    window.addEventListener('mj_data_synced', handleSync);
    return () => window.removeEventListener('mj_data_synced', handleSync);
  }, []);

  const applications = StorageService.getApplications();
  const teams = StorageService.getTeams();

  return (
    <div className="space-y-6">
      <Header
        title="All Volunteer Applications"
        subtitle="Review and export team and general volunteer applications"
      />

      <section className="flex flex-col items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-brand-navy">General volunteer form</h2>
          <a
            href={generalFormUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-flex items-center gap-1.5 break-all text-xs text-brand-navy underline"
          >
            {generalFormUrl}
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={copyGeneralFormUrl}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-navy px-3 py-2 text-xs font-semibold text-white hover:bg-brand-darkNavy cursor-pointer"
          >
            {copyStatus === 'Copied' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            Copy link
          </button>
          <span role="status" className="text-xs text-brand-mutedGray">{copyStatus}</span>
        </div>
      </section>

      <ApplicationTable
        applications={applications}
        teams={teams}
        showTeamColumn={true}
        onRefresh={() => setRefreshTrigger((prev) => prev + 1)}
      />
    </div>
  );
};

