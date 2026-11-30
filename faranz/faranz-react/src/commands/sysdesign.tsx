import { registerCommand } from './registry';

const SYSTEM_DESIGN_URL = '/system-design/';

registerCommand('system-design', () => {
  // short pause so the message is visible before the page changes
  setTimeout(() => window.location.assign(SYSTEM_DESIGN_URL), 500);
  return {
    output: [
      <span className="c-accent2">Opening the system design trainer...</span>,
      <span className="c-dimmed">
        Interviewer prompts for product, infrastructure, ML, AI engineering and quant systems, with hidden hints and Excalidraw boards.
      </span>,
      <span>
        Not redirected?{' '}
        <a href={SYSTEM_DESIGN_URL} className="cmd-link">
          {SYSTEM_DESIGN_URL}
        </a>
      </span>,
    ],
  };
});
