import { registerCommand } from './registry';

const JOB_PREP_URL = '/job-prep/';

registerCommand('job-prep', () => {
  // short pause so the message is visible before the page changes
  setTimeout(() => window.location.assign(JOB_PREP_URL), 500);
  return {
    output: [
      <span className="c-accent2">Opening interview prep...</span>,
      <span className="c-dimmed">A checklist for the Metaview product engineering loop: coding without AI, building with agents, system design.</span>,
      <span>
        Not redirected?{' '}
        <a href={JOB_PREP_URL} className="cmd-link">
          {JOB_PREP_URL}
        </a>
      </span>,
    ],
  };
});
