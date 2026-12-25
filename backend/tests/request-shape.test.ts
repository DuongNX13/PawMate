import { type FastifyInstance } from 'fastify';

import { buildApp } from '../src/app';
import { type AuthService } from '../src/services/auth/auth-service';
import {
  createReviewService,
  type ReviewService,
} from '../src/services/reviews/review-service';

const USER_ID = '59000000-0000-4000-8000-000000000001';
const OTHER_ID = '59000000-0000-4000-8000-000000000002';
const headers = { authorization: `Bearer ${USER_ID}` };
const PET = { name: 'Bông', species: 'dog', breed: 'Poodle', color: 'Trắng' };
const NOT_A_UUID = 'khong-phai-uuid';

const authService = {
  verifyAccessToken: async (userId: string) => ({ userId }),
} as unknown as AuthService;

type Send = {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  url: string;
  payload?: unknown;
};

describe('Requests with the wrong shape', () => {
  let app: FastifyInstance;
  let petId: string;

  const send = ({ method, url, payload }: Send) =>
    app.inject({
      method,
      url,
      ...(payload === undefined
        ? { headers }
        : {
            headers: { ...headers, 'content-type': 'application/json' },
            payload: JSON.stringify(payload),
          }),
    });

  beforeAll(async () => {
    app = buildApp({ logger: false }, {
      authService,
    });
    await app.ready();
    petId = (
      await send({ method: 'POST', url: '/pets', payload: PET })
    ).json<{ data: { id: string } }>().data.id;
  });

  afterAll(() => app.close());

  it.each([
    ['name', 5],
    ['dob', 5],
    ['microchip', 5],
    ['species', {}],
    ['breed', []],
    ['weight', '12'],
  ])('refuses a pet whose %s is %j', async (field, value) => {
    const response = await send({
      method: 'POST',
      url: '/pets',
      payload: { ...PET, [field]: value },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ error: { field } });
  });

  it.each([
    ['health-records', { type: 'note', date: '2026-01-02', title: 5 }],
    ['health-records', { type: 'note', date: 5 }],
    ['health-records', { type: 'note', date: '2026-01-02', vetId: 5 }],
    ['reminders', { title: 5, reminderAt: '2099-01-02T03:04:05Z' }],
    ['reminders', { title: 'x', reminderAt: 5 }],
    ['reminders', { title: 'x', reminderAt: '+275760-01-01T00:00:00.000Z' }],
    ['health-records', null],
    ['reminders', 'chữ'],
  ])('refuses %s with %j', async (list, payload) => {
    const response = await send({
      method: 'POST',
      url: `/pets/${petId}/${list}`,
      payload,
    });

    expect(response.statusCode).toBe(400);
  });

  it('clears optional health and reminder text sent as null', async () => {
    const record = await send({
      method: 'POST',
      url: `/pets/${petId}/health-records`,
      payload: { type: 'note', date: '2026-01-02', title: null, time: null },
    });
    const reminder = await send({
      method: 'POST',
      url: `/pets/${petId}/reminders`,
      payload: { title: 'x', reminderAt: '2099-01-02T03:04:05Z', note: null },
    });

    expect([record.statusCode, reminder.statusCode]).toEqual([201, 201]);
  });

  it.each([
    ['/auth/register', { email: 123, password: 'abcd1234' }],
    ['/auth/register', { email: 'a@b.co', password: 'abcd1234', phone: 9 }],
    ['/auth/login', { email: 'a@b.co' }],
    ['/auth/login', { email: 'a@b.co', password: 5 }],
    ['/auth/login', null],
    ['/auth/verify-email', { email: 'a@b.co', token: 5 }],
    ['/auth/resend-verification', { email: null }],
    ['/auth/refresh', { refreshToken: 5 }],
    ['/auth/logout', null],
    ['/auth/oauth', { provider: 'google', credential: 5 }],
  ])('refuses %s with %j', async (url, payload) => {
    const response = await buildApp({ logger: false }).inject({
      method: 'POST',
      url,
      headers: { 'content-type': 'application/json' },
      payload: JSON.stringify(payload),
    });

    expect(response.statusCode).toBe(400);
  });

  it.each<[string, Send]>([
    ['a health record', { method: 'PUT', url: 'health-records', payload: {} }],
    ['a health record', { method: 'DELETE', url: 'health-records' }],
    ['a reminder', { method: 'PATCH', url: 'reminders', payload: {} }],
    ['a reminder', { method: 'DELETE', url: 'reminders' }],
  ])('answers like a missing one for a malformed id of %s', async (_, call) => {
    const response = await send({
      ...call,
      url: `/pets/${petId}/${call.url}/${NOT_A_UUID}`,
    });

    expect(response.statusCode).toBe(404);
  });

  it.each([
    'health-records?cursor=x',
    'reminders?cursor=x',
    'reminders?from=%2B275760-01-01T00:00:00.000Z',
    'reminders?limit=1&limit=2',
  ])('refuses the list address %s', async (path) => {
    const response = await send({ method: 'GET', url: `/pets/${petId}/${path}` });

    expect(response.statusCode).toBe(400);
  });

  it('refuses a malformed notification cursor and hides a malformed id', async () => {
    const list = await send({ method: 'GET', url: '/notifications?cursor=x' });
    const read = await send({
      method: 'PATCH',
      url: `/notifications/${NOT_A_UUID}/read`,
    });

    expect([list.statusCode, read.statusCode]).toEqual([400, 404]);
  });

  it('refuses a birthday no living pet can have', async () => {
    const response = await send({
      method: 'POST',
      url: '/pets',
      payload: { ...PET, dob: '1850-01-01' },
    });

    expect(response.statusCode).toBe(400);
  });

  it('refuses a body nested thousands of levels deep', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/pets',
      headers: { 'content-type': 'application/json' },
      payload: '['.repeat(20_000) + ']'.repeat(20_000),
    });

    expect(response.statusCode).toBe(400);
  });

  it('explains a body that is too large in Vietnamese', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/pets',
      headers: { 'content-type': 'application/json' },
      payload: JSON.stringify({ name: 'x'.repeat(2_000_000) }),
    });

    expect(response.statusCode).toBe(413);
    expect(response.json().error.message).toBe('Dữ liệu gửi lên quá lớn.');
  });

  it('refuses text with a NUL character wherever it is', async () => {
    const inBody = await send({
      method: 'POST',
      url: '/pets',
      payload: { ...PET, name: 'a\u0000b' },
    });
    const nested = await send({
      method: 'POST',
      url: `/pets/${petId}/health-records`,
      payload: { type: 'note', date: '2026-01-02', attachments: ['\u0000'] },
    });
    const inQuery = await send({ method: 'GET', url: '/vets/search?q=%00' });

    expect(
      [inBody, nested, inQuery].map((response) => response.statusCode),
    ).toEqual([400, 400, 400]);
  });
});

describe('Reviews with the wrong shape', () => {
  const service = (): ReviewService =>
    createReviewService({
      vetReader: { get: jest.fn().mockResolvedValue({}) },
      isOwnPhoto: () => true,
    });

  it.each([
    { body: 5 },
    { title: 5 },
    { body: 'a'.repeat(501) },
  ])('refuses %j', async (input) => {
    await expect(
      service().create('vet', USER_ID, { rating: 5, ...input } as never),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('accepts one character and 500 characters', async () => {
    await Promise.all(
      ['a', 'a'.repeat(500)].map((body) =>
        expect(
          service().create('vet', USER_ID, { rating: 5, body }),
        ).resolves.toMatchObject({ body }),
      ),
    );
  });

  it('answers like a missing review for a malformed id', async () => {
    const reviews = service();

    await expect(
      reviews.toggleHelpful(NOT_A_UUID, USER_ID),
    ).rejects.toMatchObject({ statusCode: 404 });
    await expect(
      reviews.report(NOT_A_UUID, USER_ID, { reason: 'spam' }),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('does not let the author vote for or report their own review', async () => {
    const reviews = service();
    const own = await reviews.create('vet', USER_ID, { rating: 5 });

    await expect(
      reviews.toggleHelpful(own.id, USER_ID),
    ).rejects.toMatchObject({ statusCode: 409 });
    await expect(
      reviews.report(own.id, USER_ID, { reason: 'spam' }),
    ).rejects.toMatchObject({ statusCode: 409 });
    await expect(
      reviews.toggleHelpful(own.id, OTHER_ID),
    ).resolves.toMatchObject({ helpfulCount: 1 });
  });

  it('never publishes the account id of a reviewer', async () => {
    const reviews = service();
    await reviews.create('vet', USER_ID, { rating: 5 });

    expect(JSON.stringify(await reviews.list('vet'))).not.toContain(USER_ID);
  });
});
