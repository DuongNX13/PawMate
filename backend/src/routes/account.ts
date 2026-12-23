import { type FastifyPluginAsync } from 'fastify';

import { type ActionQuotaGuard } from '../security/distributed-action-quota';
import { type AccountDeletionService } from '../services/account/account-deletion-service';

const emailField = { type: 'string', minLength: 1, maxLength: 320 } as const;

const codeSchema = {
  body: {
    type: 'object',
    required: ['email'],
    properties: { email: emailField },
  },
} as const;

const confirmSchema = {
  body: {
    type: 'object',
    required: ['email', 'token'],
    properties: {
      email: emailField,
      token: { type: 'string', minLength: 1, maxLength: 32 },
    },
  },
} as const;

type AccountRouteOptions = {
  accountDeletionService: AccountDeletionService;
  actionQuotaGuard: ActionQuotaGuard;
};

// No session needed: the web page serves people who no longer have the app,
// and the emailed code proves who is asking.
const accountRoute: FastifyPluginAsync<AccountRouteOptions> = async (
  app,
  { accountDeletionService, actionQuotaGuard },
) => {
  app.post<{ Body: { email: string } }>(
    '/account/deletion/code',
    { schema: codeSchema },
    async (request) => {
      const { email } = request.body;
      await actionQuotaGuard.enforce({
        action: 'account.delete-code',
        dimensions: { ip: request.ip, account: email },
      });
      return accountDeletionService.requestCode({ email });
    },
  );

  app.post<{ Body: { email: string; token: string } }>(
    '/account/deletion/confirm',
    { schema: confirmSchema },
    async (request) => {
      const { email, token } = request.body;
      await actionQuotaGuard.enforce({
        action: 'account.delete-confirm',
        dimensions: { ip: request.ip, account: email },
      });
      return accountDeletionService.confirm({ email, token });
    },
  );
};

export default accountRoute;
