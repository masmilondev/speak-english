import { h } from '../ui/dom.js';
import { pageHeader } from '../components/page-header.js';
import { profileSettings } from '../components/tools/settings-profile.js';
import { voiceSettings } from '../components/tools/settings-voice.js';
import { installSettings } from '../components/tools/settings-install.js';
import { updateSettings } from '../components/tools/settings-update.js';
import { backupSettings } from '../components/tools/settings-backup.js';
import { eraseSettings } from '../components/tools/settings-erase.js';

export async function mount(root, ctx) {
  const sections = [
    profileSettings(ctx),
    voiceSettings(ctx),
    installSettings(),
    updateSettings(),
    backupSettings(ctx),
    eraseSettings(ctx),
  ];

  root.append(
    pageHeader({ title: 'সেটিংস', backTo: '#/tools', backLabel: 'আরও' }),
    h(
      'div',
      {},
      sections.map(({ element }) => element),
    ),
  );

  return () => {
    for (const section of sections) section.cleanup?.();
  };
}
