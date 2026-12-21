import { confirm } from '@ui-sdk/solid/alert-dialog';
import { createAgent, registerTools } from '@ui-sdk/solid/agent';
const agent = createAgent({
  allow: step => !step.confirm || confirm({
    title: 'Let the assistant do this?',
    description: step.confirm,
    confirmLabel: 'Allow',
    cancelLabel: 'Don’t allow'
  })
});
Object.assign(window, {
  agent
});
const unregister = registerTools(agent, {
  allow: () => true
});
if (import.meta.hot) import.meta.hot.dispose(unregister);
export { agent };